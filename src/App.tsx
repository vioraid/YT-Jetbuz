import React, { useState, useEffect, useMemo } from "react";
import { 
  Plus, 
  RefreshCw, 
  Database, 
  Moon, 
  Sun, 
  Tv, 
  Users, 
  Eye, 
  Clock, 
  Youtube, 
  HelpCircle,
  AlertTriangle,
  Github,
  CheckCircle2,
  XCircle,
  X,
  Radio,
  FileSpreadsheet
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ChannelData, ConnectionStatus } from "./types.js";
import MetricCard from "./components/MetricCard.js";
import ChannelTable from "./components/ChannelTable.js";
import ChannelDetail from "./components/ChannelDetail.js";
import ConfigGuide from "./components/ConfigGuide.js";

interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info" | "warning";
}

export default function App() {
  const [channels, setChannels] = useState<ChannelData[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [checkingConfig, setCheckingConfig] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<ChannelData | null>(null);
  
  // Sychronization states
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingChannelId, setSyncingChannelId] = useState<string | null>(null);

  // Custom Toast state
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Dark mode flags lock
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      const persisted = localStorage.getItem("yt-manager-theme");
      return persisted === "dark" || (!persisted && window.matchMedia("(prefers-color-scheme: dark)").matches);
    }
    return false;
  });

  const showToast = (message: string, type: Toast["type"] = "success") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Sync and theme hook on startup
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("yt-manager-theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("yt-manager-theme", "light");
    }
  }, [darkMode]);

  // Check backend configuration & load initial channels
  const checkConfigAndLoadChannels = async (showFeedback = false) => {
    if (showFeedback) setCheckingConfig(true);
    try {
      // 1. Fetch config status
      const configRes = await fetch("/api/auth/status");
      const configData = await configRes.json();
      setApiConfigured(configData.configured);

      // 2. Fetch channels
      const channelsRes = await fetch("/api/channels");
      if (channelsRes.ok) {
        const channelsData = await channelsRes.json();
        setChannels(channelsData);
        
        // Update selected channel if active to keep sync in detail page
        if (selectedChannel) {
          const matching = channelsData.find((c: ChannelData) => c.channel_id === selectedChannel.channel_id);
          if (matching) setSelectedChannel(matching);
        }
      }

      if (showFeedback) {
        if (configData.configured) {
          showToast("Kredensial Google API terdeteksi dan aktif!", "success");
        } else {
          showToast("Kredensial belum dipasangkan di secrets.", "warning");
        }
      }
    } catch (err) {
      console.error("Failed to load initial specs:", err);
      showToast("Gagal memuat status dari server.", "error");
    } finally {
      setLoading(false);
      setCheckingConfig(false);
    }
  };

  useEffect(() => {
    checkConfigAndLoadChannels();
  }, []);

  // Listen for Google OAuth callback updates from the login popup
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Security filter to ensure event came from the same site origin
      const origin = event.origin;
      if (!origin.endsWith(".run.app") && !origin.includes("localhost")) {
        return;
      }

      if (event.data?.type === "OAUTH_AUTH_SUCCESS") {
        showToast("Hubungan berhasil! Mengambil metadata channel...", "success");
        setLoading(true);
        // Refresh channel parameters (give 1.0 second delay to allow Firestore writes to complete seamlessly)
        setTimeout(() => {
          checkConfigAndLoadChannels().then(() => {
            setLoading(false);
          });
        }, 1200);
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [selectedChannel]);

  // Calculate Cumulative Dashboard stats
  const totals = useMemo(() => {
    let subs = 0;
    let vids = 0;
    let views = 0;
    let watchTime = 0; // watch time in minutes

    channels.forEach((ch) => {
      subs += ch.subscriber_count || 0;
      vids += ch.video_count || 0;
      views += ch.view_count || 0;
      watchTime += ch.watch_time || 0;
    });

    return { subs, vids, views, watchTime };
  }, [channels]);

  // Action: Launch Google OAuth Login Flow
  const handleAddNewChannel = async () => {
    if (!apiConfigured) {
      showToast("Harap konfigurasikan Kredensial Google API terlebih dahulu di Secrets panel.", "error");
      return;
    }

    try {
      const response = await fetch("/api/auth/url");
      const data = await response.json();
      
      if (data.error === "MISSING_GOOGLE_KEYS" || !data.url) {
        showToast("Client ID atau Client Secret Google tidak ditemukan.", "error");
        setApiConfigured(false);
        return;
      }

      // Open Google Consent window
      const authWidth = 600;
      const authHeight = 720;
      const left = window.screen.width / 2 - authWidth / 2;
      const top = window.screen.height / 2 - authHeight / 2;

      const authWindow = window.open(
        data.url,
        "google_oauth_popup",
        `width=${authWidth},height=${authHeight},top=${top},left=${left},resizable=yes,scrollbars=yes,status=yes`
      );

      if (!authWindow) {
        showToast("Popup diblokir! Harap izinkan popup di browser Anda.", "warning");
      }
    } catch (e: any) {
      console.error("Failed to start OAuth authorization:", e);
      showToast("Gagal memulai otorisasi Google.", "error");
    }
  };

  // Action: Sync individual channel
  const handleRefreshChannel = async (channelId: string) => {
    setSyncingChannelId(channelId);
    showToast("Sinkronisasi data sedang berjalan...", "info");
    try {
      const res = await fetch(`/api/channels/${channelId}/refresh`, { method: "POST" });
      if (res.ok) {
        const updated = await res.json();
        setChannels((prev) => prev.map((c) => c.channel_id === channelId ? updated : c));
        
        // If viewing this channel, update state
        if (selectedChannel?.channel_id === channelId) {
          setSelectedChannel(updated);
        }
        showToast(`Channel "${updated.channel_name}" berhasil diperbarui!`, "success");
      } else {
        const err = await res.json();
        showToast(`Gagal: ${err.error || "Metode ditolak API"}`, "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Koneksi gagal saat menyinkronkan data.", "error");
    } finally {
      setSyncingChannelId(null);
    }
  };

  // Action: Sync ALL connected channels
  const handleSyncAllNow = async () => {
    if (channels.length === 0) {
      showToast("Tidak ada channel untuk disinkronisasi.", "info");
      return;
    }
    setSyncingAll(true);
    showToast("Memulai sinkronisasi massal...", "info");
    try {
      const res = await fetch("/api/channels/sync-all", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setChannels(data.channels);
        
        // Show success counts
        const successCount = data.results.filter((r: any) => r.success).length;
        const failCount = data.results.filter((r: any) => !r.success).length;
        
        if (failCount > 0) {
          showToast(`Sinkronisasi selesai: ${successCount} berhasil, ${failCount} gagal (cek status koneksi).`, "warning");
        } else {
          showToast(`Sukses menyinkronkan ${successCount} channel!`, "success");
        }

        // update details if matched
        if (selectedChannel) {
          const match = data.channels.find((c: ChannelData) => c.channel_id === selectedChannel.channel_id);
          if (match) setSelectedChannel(match);
        }
      } else {
        showToast("Sinkronisasi massal gagal dilakukan.", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Kesalahan jaringan saat sinkronisasi massal.", "error");
    } finally {
      setSyncingAll(false);
    }
  };

  // Action: Disconnect channel
  const handleDeleteChannel = async (channelId: string) => {
    if (!confirm("Apakah Anda yakin ingin memutuskan dan menghapus channel ini dari monitor?")) {
      return;
    }
    try {
      const res = await fetch(`/api/channels/${channelId}`, { method: "DELETE" });
      if (res.ok) {
        setChannels((prev) => prev.filter((c) => c.channel_id !== channelId));
        if (selectedChannel?.channel_id === channelId) {
          setSelectedChannel(null);
        }
        showToast("Channel berhasil diputuskan.", "success");
      } else {
        showToast("Gagal memutuskan koneksi channel.", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Kesalahan jaringan saat memutuskan channel.", "error");
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900 transition-colors duration-300 dark:bg-zinc-950 dark:text-zinc-100 selection:bg-red-500 selection:text-white">
      {/* Toast Notification Container */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="pointer-events-auto"
            >
              <div
                className={`flex items-start gap-3 rounded border p-4 shadow-lg backdrop-blur-md ${
                  t.type === "success"
                    ? "bg-white/95 border-emerald-250 text-emerald-800 dark:bg-zinc-900/95 dark:border-emerald-900/30 dark:text-emerald-400"
                    : t.type === "error"
                    ? "bg-white/95 border-red-250 text-red-800 dark:bg-zinc-900/95 dark:border-red-900/30 dark:text-red-400"
                    : t.type === "warning"
                    ? "bg-white/95 border-amber-250 text-amber-850 dark:bg-zinc-900/95 dark:border-amber-900/30 dark:text-amber-400"
                    : "bg-white/95 border-indigo-250 text-indigo-850 dark:bg-zinc-900/95 dark:border-indigo-900/30 dark:text-indigo-400"
                }`}
              >
                {t.type === "success" && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-650" />}
                {t.type === "error" && <XCircle className="h-5 w-5 shrink-0 text-red-650" />}
                {t.type === "warning" && <AlertTriangle className="h-5 w-5 shrink-0 text-amber-655" />}
                {t.type === "info" && <Radio className="h-5 w-5 shrink-0 text-indigo-650 animate-pulse" />}

                <span className="text-xs font-bold font-mono tracking-tight leading-relaxed grow uppercase">{t.message}</span>
                <button
                  onClick={() => removeToast(t.id)}
                  className="rounded hover:bg-zinc-100 p-0.5 text-zinc-400 dark:hover:bg-zinc-800"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Main App Bar / Navigation */}
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/85 backdrop-blur-md transition-colors dark:border-zinc-850 dark:bg-zinc-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded bg-red-600 shadow-sm">
              <Youtube className="h-4.5 w-4.5 text-white fill-current" />
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight text-zinc-950 dark:text-white uppercase">
                YouTube Multi Channel Manager
              </h1>
              <span className="text-[9px] uppercase font-bold tracking-widest text-zinc-400 dark:text-zinc-500 block leading-none mt-0.5">
                Studio Hub Dashboard
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Dark Mode toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              title="Ganti Tema Visual"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-zinc-250 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            {/* Quick check connection if guidance is displayed */}
            {apiConfigured === false && (
              <button
                onClick={() => checkConfigAndLoadChannels(true)}
                disabled={checkingConfig}
                className="hidden md:inline-flex items-center gap-1.5 rounded border border-dashed border-red-300 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-red-600 bg-red-50/50 hover:bg-red-50 dark:bg-red-955 dark:border-zinc-800 dark:hover:bg-zinc-850 dark:text-zinc-300"
              >
                <RefreshCw className={`h-3 w-3 ${checkingConfig ? "animate-spin" : ""}`} />
                Check API Status
              </button>
            )}

            {/* Sync All button */}
            {selectedChannel === null && channels.length > 0 && (
              <button
                onClick={handleSyncAllNow}
                disabled={syncingAll}
                className="inline-flex items-center gap-1.5 rounded border border-zinc-250 bg-zinc-50 hover:bg-zinc-100 disabled:opacity-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-750 transition dark:border-zinc-805 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <RefreshCw className={`h-3 w-3 ${syncingAll ? "animate-spin" : ""}`} />
                SYNC ALL CHANNELS
              </button>
            )}

            {/* Add Channel button */}
            {apiConfigured && (
              <button
                onClick={handleAddNewChannel}
                className="inline-flex items-center gap-1.5 rounded bg-red-655 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-700 transition-colors"
                id="add-channel-btn"
              >
                <Plus className="h-4 w-4" />
                ADD CHANNEL
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Page Layout Section */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {loading ? (
          // Aesthetic skeleton loading animations
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900" />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900" />
          </div>
        ) : apiConfigured === false ? (
          // Config guide for credentials
          <div className="py-6">
            <ConfigGuide 
              id="api-config-guide" 
              checking={checkingConfig} 
              onCheckStatus={() => checkConfigAndLoadChannels(true)} 
            />
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {selectedChannel ? (
              // Immersive Channel Analytics details view
              <motion.div
                key="detail"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
              >
                <ChannelDetail
                  id="active-channel-detail"
                  channel={selectedChannel}
                  onBack={() => setSelectedChannel(null)}
                  onSync={handleRefreshChannel}
                  syncing={syncingChannelId === selectedChannel.channel_id}
                />
              </motion.div>
            ) : (
              // Standard dashboard overview
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-8"
              >
                {/* Metric Summary Cards */}
                {channels.length > 0 && (
                  <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4" id="stats-dashboard-counters">
                    <MetricCard
                      title="Total Channel Monitor"
                      value={channels.length}
                      icon={Tv}
                      subValue="Akun YouTube Aktif"
                      accentColor="amber"
                    />
                    <MetricCard
                      title="Total Subscribers"
                      value={totals.subs}
                      icon={Users}
                      subValue="Kumulatif Audience"
                      accentColor="red"
                    />
                    <MetricCard
                      title="Total Views"
                      value={totals.views}
                      icon={Eye}
                      subValue="Total Penayangan"
                      accentColor="indigo"
                    />
                    <MetricCard
                      title="Total Watch Time"
                      value={Math.round(totals.watchTime / 60)}
                      icon={Clock}
                      subValue="Estimasi Jam Tayang"
                      accentColor="emerald"
                    />
                  </div>
                )}

                {/* Main Connected Channels section list containing Search, Sort & pagination */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-title text-lg font-bold tracking-tight text-zinc-950 dark:text-white">
                        Daftar Channel YouTube Anda
                      </h3>
                      <p className="text-xs text-zinc-400 dark:text-zinc-500">
                        Kelola, sinkronkan atau monitor performa channel yang terhubung
                      </p>
                    </div>
                    {/* Inline helper link */}
                    <div className="text-[11px] text-zinc-400 font-mono flex items-center gap-1 dark:text-pink-100">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span>Auto Sync Active: 30m</span>
                    </div>
                  </div>

                  <ChannelTable
                    id="monitored-channels-table"
                    channels={channels}
                    onViewDetail={(c) => setSelectedChannel(c)}
                    onRefreshChannel={handleRefreshChannel}
                    onDeleteChannel={handleDeleteChannel}
                    syncingChannelId={syncingChannelId}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* Humble professional visual footer margin */}
      <footer className="mx-auto max-w-7xl px-4 py-12 text-center border-t border-zinc-100 dark:border-zinc-900 mt-12 bg-white/5 dark:bg-transparent">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-zinc-400 dark:text-zinc-500">
          <div>
            <p className="font-semibold text-zinc-650 dark:text-zinc-400">YouTube Multi Channel Manager</p>
            <p className="mt-1">Peralatan sentralisasi analitik media yang aman, responsif, dan instan.</p>
          </div>
          <div className="font-mono text-[10px]">
             Cloud Ingress Port: 3000 • Security Version: AES-REST
          </div>
        </div>
      </footer>
    </div>
  );
}
