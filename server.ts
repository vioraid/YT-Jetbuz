import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { YouTubeService } from "./src/server/youtube-service.js";
import { FirestoreDb } from "./src/server/firebase-db.js";
import { ConnectionStatus } from "./src/types.js";

// Load local environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Helper to construct GCP Redirect URI consistently
function getRedirectUri(req: express.Request): string {
  // Always favor the APP_URL if injected, or fall back to requesting headers
  let baseUrl = process.env.APP_URL;
  if (!baseUrl) {
    const host = req.get("host");
    baseUrl = `${req.protocol}://${host}`;
  }
  // Trim trailing slash if present
  if (baseUrl.endsWith("/")) {
    baseUrl = baseUrl.slice(0, -1);
  }
  return `${baseUrl}/auth/callback`;
}

// ============================================================================
// API ROUTES
// ============================================================================

/**
 * Checks whether Google OAuth secrets are configured in env.
 */
app.get("/api/auth/status", (req, res) => {
  const hId = process.env.GOOGLE_CLIENT_ID;
  const hSecret = process.env.GOOGLE_CLIENT_SECRET;
  res.json({
    configured: !!(hId && hSecret),
    clientId: hId ? `${hId.substring(0, 12)}...` : undefined
  });
});

/**
 * Endpoint to fetch the dynamic Google authorization URL
 */
app.get("/api/auth/url", (req, res) => {
  try {
    const redirectUri = getRedirectUri(req);
    const authUrl = YouTubeService.getAuthUrl(redirectUri);
    res.json({ url: authUrl });
  } catch (err: any) {
    if (err.message === "MISSING_GOOGLE_KEYS") {
      res.status(400).json({ error: "MISSING_GOOGLE_KEYS" });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

/**
 * Google OAuth redirect URI handler
 * EXTREMELY IMPORTANT: It performs token exchange, fetches initial profile stats, 
 * saves metadata in Firestore, and sends a simple script to close the popup.
 */
app.get(["/auth/callback", "/auth/callback/"], async (req, res) => {
  const { code, error } = req.query;

  if (error) {
    console.error("Google OAuth redirect reported an error:", error);
    return res.send(`
      <html>
        <body style="font-family: sans-serif; display: flex; align-items:center; justify-content:center; height: 100vh; margin:0; background: #fafafa; color: #e53e3e;">
          <div style="text-align: center; max-width: 450px; padding: 20px; background: white; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
            <h2 style="margin-top: 0;">Koneksi Gagal</h2>
            <p>${error}</p>
            <button onclick="window.close()" style="background: #e53e3e; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-weight: bold;">Tutup Jendela</button>
          </div>
        </body>
      </html>
    `);
  }

  if (!code || typeof code !== "string") {
    return res.status(400).send("Authorization code is missing");
  }

  try {
    const redirectUri = getRedirectUri(req);
    
    // 1. Exchange OAuth code for access and refresh tokens
    const tokens = await YouTubeService.exchangeCode(code, redirectUri);
    
    // 2. Fetch Google account info to discover Channel ID
    // We get the primary channel of the authenticated user
    const exploreRes = await fetch(
      "https://www.googleapis.com/youtube/v3/channels?part=id,snippet,statistics&mine=true",
      {
        headers: { Authorization: `Bearer ${tokens.access_token}` }
      }
    );

    if (!exploreRes.ok) {
      const txt = await exploreRes.text();
      throw new Error(`Failed to find primary channel: ${txt}`);
    }

    const channelJson = await exploreRes.json();
    if (!channelJson.items || channelJson.items.length === 0) {
      throw new Error("No YouTube channels found on this Google account. Harap buat channel terlebih dahulu.");
    }

    const channelItem = channelJson.items[0];
    const channelId = channelItem.id;
    const channelName = channelItem.snippet.title;
    const profilePic = channelItem.snippet.thumbnails?.medium?.url || channelItem.snippet.thumbnails?.default?.url || "";

    // 3. Save initial metadata in standard collection
    const expiresAt = Date.now() + (tokens.expires_in || 3600) * 1000;
    const channelDataPayload = {
      channel_id: channelId,
      google_account_id: channelId, // fallback as channel id or similar
      channel_name: channelName,
      profile_picture: profilePic,
      subscriber_count: parseInt(channelItem.statistics?.subscriberCount || "0", 10),
      video_count: parseInt(channelItem.statistics?.videoCount || "0", 10),
      view_count: parseInt(channelItem.statistics?.viewCount || "0", 10),
      watch_time: 0,
      status: ConnectionStatus.CONNECTED,
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    await FirestoreDb.saveChannelMetadata(channelId, channelDataPayload);

    // 4. Save credentials securely under secrets nested document
    await FirestoreDb.saveChannelSecrets(channelId, {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token
    });

    // 5. Instantly trigger background stats & analytics synchronization to get detailed video and chart data
    YouTubeService.fetchChannelStatsAndSync(channelId).catch((syncErr) => {
      console.error(`Post-OAuth background sync failed for ${channelId}:`, syncErr);
    });

    // Send visual success page that fires a postMessage event to trigger live dashboard updates and closes itself
    res.send(`
      <html>
        <body style="font-family: sans-serif; display: flex; align-items:center; justify-content:center; height: 100vh; margin:0; background: #f0fdf4; color: #15803d;">
          <div style="text-align: center; max-width: 450px; padding: 32px 24px; background: white; border-radius: 12px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05), 0 4px 6px -2px rgba(0,0,0,0.05); border: 1px solid #dcfce7;">
            <svg style="width: 64px; height: 64px; color: #22c55e; margin: 0 auto 16px;" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <h2 style="margin: 0 0 8px 0; color: #166534;">Koneksi Berhasil!</h2>
            <p style="margin: 0 0 24px 0; color: #15803d; font-size: 14px; line-height: 1.5;">Channel <strong>${channelName}</strong> telah berhasil terhubung ke YouTube Multi Channel Manager.</p>
            <div style="font-size: 12px; color: #86efac; margin-bottom: 24px;">Halaman ini akan ditutup secara otomatis...</div>
            <script>
              setTimeout(() => {
                if (window.opener) {
                  window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', channelId: "${channelId}" }, '*');
                  window.close();
                } else {
                  window.location.href = '/';
                }
              }, 1500);
            </script>
          </div>
        </body>
      </html>
    `);
  } catch (err: any) {
    console.error("Critical error in OAuth callback:", err);
    res.status(500).send(`
      <html>
        <body style="font-family: sans-serif; display: flex; align-items:center; justify-content:center; height: 100vh; margin:0; background: #fff5f5; color: #c53030;">
          <div style="text-align: center; max-width: 450px; padding: 24px; background: white; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid #fed7d7;">
            <h2 style="margin-top: 0;">Terjadi Kesalahan</h2>
            <p style="font-size: 14px; line-height: 1.5;">${err.message}</p>
            <button onclick="window.close()" style="background: #e53e3e; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-weight: bold; margin-top: 8px;">Tutup</button>
          </div>
        </body>
      </html>
    `);
  }
});

/**
 * Returns all connected channels metadata
 */
app.get("/api/channels", async (req, res) => {
  try {
    const list = await FirestoreDb.getAllChannels();
    res.json(list);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

/**
 * Returns single channel detail cached metrics (with security checks)
 */
app.get("/api/channels/:id", async (req, res) => {
  try {
    const channelId = req.params.id;
    const md = await FirestoreDb.getChannelMetadata(channelId);
    if (!md) {
      return res.status(404).json({ error: "Channel not found" });
    }
    res.json(md);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

/**
 * Forces manual refetch for a single channel
 */
app.post("/api/channels/:id/refresh", async (req, res) => {
  try {
    const channelId = req.params.id;
    console.log(`Manual refresh triggered for channel: ${channelId}`);
    const updated = await YouTubeService.fetchChannelStatsAndSync(channelId);
    res.json(updated);
  } catch (e: any) {
    console.error(`Manual refresh failed for channel ${req.params.id}:`, e);
    res.status(500).json({ error: e.message });
  }
});

/**
 * Sync All connected channels at once
 */
app.post("/api/channels/sync-all", async (req, res) => {
  try {
    console.log("Manual Sync All triggered");
    const list = await FirestoreDb.getAllChannels();
    const results = [];
    
    for (const ch of list) {
      try {
        if (ch.status === ConnectionStatus.CONNECTED) {
          const synced = await YouTubeService.fetchChannelStatsAndSync(ch.channel_id);
          results.push({ channelId: ch.channel_id, success: true });
        } else {
          results.push({ channelId: ch.channel_id, success: false, status: ch.status });
        }
      } catch (err: any) {
        console.error(`Sync all failed on individual channel ${ch.channel_id}:`, err);
        results.push({ channelId: ch.channel_id, success: false, error: err.message });
      }
    }
    
    // Return latest lists
    const updatedList = await FirestoreDb.getAllChannels();
    res.json({ results, channels: updatedList });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

/**
 * Disconnects a channel
 */
app.delete("/api/channels/:id", async (req, res) => {
  try {
    const channelId = req.params.id;
    await FirestoreDb.deleteChannel(channelId);
    res.json({ success: true, message: `Channel ${channelId} disconnected.` });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ============================================================================
// AUTOMATED SYNC SCHEDULER (Every 30 Minutes)
// ============================================================================
setInterval(async () => {
  console.log("Background scheduler: starting 30-minute auto-synchronization...");
  try {
    const list = await FirestoreDb.getAllChannels();
    for (const channel of list) {
      if (channel.status === ConnectionStatus.CONNECTED) {
        console.log(`Scheduler: Syncing ${channel.channel_name} (${channel.channel_id})`);
        await YouTubeService.fetchChannelStatsAndSync(channel.channel_id).catch((syncErr) => {
          console.error(`Scheduler: Individual sync failed for ${channel.channel_id}:`, syncErr);
        });
      }
    }
    console.log("Background scheduler: synchronization finished.");
  } catch (err) {
    console.error("Background scheduler error during auto sync interval:", err);
  }
}, 30 * 60 * 1000); // 30 minutes in milliseconds

// ============================================================================
// VITE OR STATIC SERVING MIDDLEWARE COORD
// ============================================================================
async function initServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Vite dev middleware mode launching...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Static serve mode (production) launching...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`YouTube Multi Channel Manager running on http://localhost:${PORT}`);
  });
}

initServer().catch((err) => {
  console.error("Critical server startup failure:", err);
});
