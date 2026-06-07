import React, { useState, useMemo } from "react";
import { 
  ArrowLeft, 
  Users, 
  PlaySquare, 
  Eye, 
  Clock, 
  Calendar, 
  TrendingUp, 
  Video, 
  Award,
  RefreshCw,
  Sparkles,
  Link
} from "lucide-react";
import { ChannelData, ConnectionStatus, AnalyticsSummary } from "../types.js";

interface ChannelDetailProps {
  id?: string;
  channel: ChannelData;
  onBack: () => void;
  onSync: (channelId: string) => void;
  syncing: boolean;
}

type TimelineRange = "7d" | "28d" | "90d" | "lifetime";

export default function ChannelDetail({
  id,
  channel,
  onBack,
  onSync,
  syncing
}: ChannelDetailProps) {
  const [range, setRange] = useState<TimelineRange>("28d");

  // Retrieve correct analytical summarization based on timeline range toggle
  const activeAnalytics = useMemo((): AnalyticsSummary => {
    switch (range) {
      case "7d":
        return channel.analytics7d || { views: 0, watchTimeMinutes: 0, subscribersGained: 0, subscribersLost: 0 };
      case "90d":
        return channel.analytics90d || { views: 0, watchTimeMinutes: 0, subscribersGained: 0, subscribersLost: 0 };
      case "lifetime":
        return channel.analyticsLifetime || { views: 0, watchTimeMinutes: 0, subscribersGained: 0, subscribersLost: 0 };
      case "28d":
      default:
        return channel.analytics28d || { views: 0, watchTimeMinutes: 0, subscribersGained: 0, subscribersLost: 0 };
    }
  }, [channel, range]);

  const rangeText = useMemo(() => {
    switch (range) {
      case "7d": return "7 Hari Terakhir";
      case "90d": return "90 Hari Terakhir";
      case "lifetime": return "Lifetime";
      case "28d":
      default:
        return "28 Hari Terakhir";
    }
  }, [range]);

  // Generates complete responsive SVG coordinates for drawing line graph trends
  const renderTrendChart = (key: "subscribers" | "views" | "uploads", strokeColor: string, fillColor: string) => {
    const data = channel.growthData || [];
    if (data.length === 0) return null;

    const width = 500;
    const height = 140;
    const padding = 20;

    const values = data.map((d) => d[key]);
    const maxVal = Math.max(...values, 1);
    const minVal = Math.min(...values, 0);
    const valRange = maxVal - minVal;

    // Map each coordinate
    const points = data.map((d, i) => {
      const x = padding + (i / (data.length - 1)) * (width - 2 * padding);
      const val = d[key];
      // Formula to mirror and normalize coordinates
      const y = height - padding - ((val - minVal) / valRange) * (height - 2 * padding);
      return { x, y, label: d.date, rawVal: val };
    });

    // Create d linear path
    let pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      pathD += ` L ${points[i].x} ${points[i].y}`;
    }

    // Area closed path
    const areaD = `${pathD} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
        {/* Horizontal grids */}
        <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="currentColor" className="text-zinc-150 dark:text-zinc-800" strokeDasharray="4 4" />
        <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="currentColor" className="text-zinc-150 dark:text-zinc-800" strokeDasharray="4 4" />
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="currentColor" className="text-zinc-200 dark:text-zinc-805" />

        {/* Shaded Area */}
        <path d={areaD} fill={fillColor} className="opacity-15 dark:opacity-20" />

        {/* Trend Line */}
        <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {/* Coordinate Circles & Interactive Tooltips handles */}
        {points.map((pt, idx) => (
          <g key={idx} className="group/dot cursor-pointer">
            <circle cx={pt.x} cy={pt.y} r="4" fill="white" stroke={strokeColor} strokeWidth="2.5" className="transition-all duration-200 group-hover/dot:r-6" />
            
            {/* Dot Text popup showing actual value */}
            <g className="opacity-0 group-hover/dot:opacity-100 transition-opacity duration-200 pointer-events-none">
              <rect x={pt.x - 45} y={pt.y - 32} width="90" height="22" rx="6" fill="#1e293b" />
              <text x={pt.x} y={pt.y - 17} fill="white" fontSize="9" fontWeight="bold" textAnchor="middle">
                {pt.rawVal.toLocaleString("id-ID")}
              </text>
            </g>

            {/* Bottom X-Labels */}
            {(idx === 0 || idx === Math.round(points.length / 2) || idx === points.length - 1) && (
              <text x={pt.x} y={height - 2} fill="currentColor" className="text-zinc-400 dark:text-zinc-500 font-sans" fontSize="9" textAnchor="middle">
                {pt.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    );
  };

  return (
    <div id={id} className="space-y-6">
      {/* Top action header controller */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-805 p-4 rounded-lg">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold text-zinc-650 hover:text-red-500 transition-colors uppercase tracking-wider dark:text-zinc-450 dark:hover:text-red-400"
        >
          <ArrowLeft className="h-4 w-4" />
          KEMBALI KE DASHBOARD
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {/* Status badge */}
          {channel.status === ConnectionStatus.CONNECTED ? (
            <span className="inline-flex items-center gap-1.5 rounded bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-850 border border-emerald-100 dark:bg-emerald-950/25 dark:text-emerald-400 dark:border-emerald-900/40">
              <span className="h-2 w-2 rounded-full bg-emerald-500 dot-glow-green animate-pulse" />
              CONNECTED
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded bg-red-50 px-2.5 py-1 text-xs font-bold text-red-800 border border-red-100 dark:bg-red-955 dark:text-red-400 dark:border-red-900/40">
              <span className="h-2 w-2 rounded-full bg-red-500 dot-glow-red" />
              RECONNECT REQUIRED
            </span>
          )}

          <button
            onClick={() => onSync(channel.channel_id)}
            disabled={syncing}
            className="inline-flex items-center gap-2 rounded border border-zinc-250 bg-zinc-50 hover:bg-zinc-100 disabled:opacity-50 px-3.5 py-1.5 text-xs font-bold text-zinc-700 transition dark:border-zinc-850 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-850"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "SINKRONISASI..." : "REFRESH DATA"}
          </button>
        </div>
      </div>

      {/* Profile Overview Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-805 dark:bg-zinc-900 flex flex-col md:flex-row gap-6 items-start">
        <img
          src={channel.profile_picture}
          alt={channel.channel_name}
          referrerPolicy="no-referrer"
          className="h-16 w-16 md:h-20 md:w-20 rounded border border-zinc-100 dark:border-zinc-800 object-cover shrink-0"
        />
        <div className="space-y-2 grow">
          <div>
            <h2 className="text-xl font-extrabold text-zinc-900 tracking-tight dark:text-white">
              {channel.channel_name}
            </h2>
            <div className="mt-1 flex items-center gap-1 flex-wrap font-mono text-zinc-400 text-[10px] uppercase tracking-wide dark:text-zinc-500">
              <span>CHANNEL ID: <strong>{channel.channel_id}</strong></span>
              <span className="px-1.5">•</span>
              <span>TERHUBUNG: {new Date(channel.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span>
            </div>
          </div>
          <p className="text-xs text-zinc-500 max-w-2xl leading-relaxed dark:text-zinc-400">
            {channel.description || "Tidak ada deskripsi channel."}
          </p>
        </div>
      </div>

      {/* Dynamic range analytics switcher selection */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-lg border border-zinc-200 dark:border-zinc-805 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-red-655" />
            <h3 className="text-xs font-bold tracking-widest text-zinc-905 uppercase dark:text-white">API YouTube Analytics</h3>
          </div>
          
          <div className="inline-flex rounded bg-zinc-105 p-0.5 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850">
            {(["7d", "28d", "90d", "lifetime"] as TimelineRange[]).map((t) => (
              <button
                key={t}
                onClick={() => setRange(t)}
                className={`rounded px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-all ${
                  range === t
                    ? "bg-white text-red-650 shadow-sm dark:bg-zinc-905 dark:text-red-400"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-250"
                }`}
              >
                {t === "7d" ? "7Days" : t === "28d" ? "28Days" : t === "90d" ? "90Days" : "All"}
              </button>
            ))}
          </div>
        </div>

        {/* Analytics blocks stats */}
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          <div className="rounded bg-zinc-50 p-4 border border-zinc-200 dark:bg-zinc-955 dark:border-zinc-850">
            <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-405 dark:text-zinc-500 block">VIEWS ({rangeText})</span>
            <span className="text-lg font-black font-mono text-zinc-900 dark:text-white block mt-1">
              {activeAnalytics.views.toLocaleString("id-ID")}
            </span>
          </div>

          <div className="rounded bg-zinc-50 p-4 border border-zinc-200 dark:bg-zinc-955 dark:border-zinc-850">
            <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-405 dark:text-zinc-500 block">EST. WATCH TIME ({rangeText})</span>
            <span className="text-lg font-black font-mono text-zinc-900 dark:text-white block mt-1">
              {Math.round(activeAnalytics.watchTimeMinutes / 60).toLocaleString("id-ID")} H
            </span>
          </div>

          <div className="rounded bg-zinc-50 p-4 border border-zinc-200 dark:bg-zinc-955 dark:border-zinc-850">
            <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-405 dark:text-zinc-500 block">GAINED SUBSCRIBERS ({rangeText})</span>
            <span className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400 block mt-1">
              +{activeAnalytics.subscribersGained.toLocaleString("id-ID")}
            </span>
          </div>

          <div className="rounded bg-zinc-50 p-4 border border-zinc-200 dark:bg-zinc-955 dark:border-zinc-850">
            <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-405 dark:text-zinc-500 block">LOST SUBSCRIBERS ({rangeText})</span>
            <span className="text-lg font-black font-mono text-red-500 block mt-1">
              -{activeAnalytics.subscribersLost.toLocaleString("id-ID")}
            </span>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Chart 1 */}
        <div className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-805 dark:bg-zinc-900 space-y-4">
          <div className="flex items-center gap-1.5">
            <Users className="h-4 w-4 text-red-500" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Pertumbuhan Subscriber</h4>
          </div>
          <div className="h-40 flex items-end">
            {renderTrendChart("subscribers", "#ef4444", "#fca5a5")}
          </div>
        </div>

        {/* Chart 2 */}
        <div className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-805 dark:bg-zinc-900 space-y-4">
          <div className="flex items-center gap-1.5">
            <Eye className="h-4 w-4 text-indigo-500" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Pertumbuhan Views</h4>
          </div>
          <div className="h-40 flex items-end">
            {renderTrendChart("views", "#6366f1", "#c7d2fe")}
          </div>
        </div>

        {/* Chart 3 */}
        <div className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-805 dark:bg-zinc-900 space-y-4">
          <div className="flex items-center gap-1.5">
            <Video className="h-4 w-4 text-emerald-500" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Pertumbuhan Uploads</h4>
          </div>
          <div className="h-40 flex items-end">
            {renderTrendChart("uploads", "#10b981", "#a7f3d0")}
          </div>
        </div>
      </div>

      {/* Videos Layout Split Column content */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* 10 Latest Videos Track */}
        <div className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-805 dark:bg-zinc-900 space-y-4">
          <div className="flex items-center gap-2">
            <Video className="h-4 w-4 text-red-500 focus:outline-none" />
            <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-900 dark:text-white">10 Video Terbaru</h3>
          </div>

          <div className="divide-y divide-zinc-250 dark:divide-zinc-805 max-h-[420px] overflow-y-auto pr-1 space-y-3">
            {!channel.latestVideos || channel.latestVideos.length === 0 ? (
              <p className="text-xs text-zinc-500 py-6 text-center dark:text-zinc-400">Tidak ada data video.</p>
            ) : (
              channel.latestVideos.map((vid) => (
                <div key={vid.id} className="flex gap-3 py-3 first:pt-0 last:pb-0 font-sans group">
                  <img
                    src={vid.thumbnail}
                    alt={vid.title}
                    className="h-12 w-20 rounded object-cover bg-zinc-100 shrink-0 border border-zinc-150 dark:border-zinc-800"
                  />
                  <div className="space-y-1 grow min-w-0">
                    <h5 className="font-bold text-xs leading-snug line-clamp-2 text-zinc-900 group-hover:text-red-550 transition-colors dark:text-zinc-150">
                      {vid.title}
                    </h5>
                    <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                      <span className="font-bold">{vid.viewCount.toLocaleString("id-ID")} VIEWS</span>
                      <span>•</span>
                      <span>{new Date(vid.publishedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" }).toUpperCase()}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Performing Uploads */}
        <div className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-805 dark:bg-zinc-900 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-500" />
            <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-900 dark:text-white">Top Performing Videos</h3>
          </div>

          <div className="divide-y divide-zinc-250 dark:divide-zinc-805 max-h-[420px] overflow-y-auto pr-1 space-y-3">
            {!channel.topVideos || channel.topVideos.length === 0 ? (
              <p className="text-xs text-zinc-500 py-6 text-center dark:text-zinc-400">Tidak ada data upload top performer.</p>
            ) : (
              channel.topVideos.map((vid, idx) => (
                <div key={vid.id} className="flex gap-3 py-3 first:pt-0 last:pb-0 font-sans group">
                  <div className="flex items-center justify-center font-mono font-black text-xs text-zinc-350 w-5 shrink-0 dark:text-zinc-650">
                    #{String(idx + 1).padStart(2, "0")}
                  </div>
                  <img
                    src={vid.thumbnail}
                    alt={vid.title}
                    className="h-12 w-20 rounded object-cover bg-zinc-100 shrink-0 border border-zinc-150 dark:border-zinc-800"
                  />
                  <div className="space-y-1 grow min-w-0">
                    <h5 className="font-bold text-xs leading-snug line-clamp-2 text-zinc-900 group-hover:text-amber-550 transition-colors dark:text-zinc-150">
                      {vid.title}
                    </h5>
                    <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono text-zinc-450 dark:text-zinc-500">
                      <span className="font-bold text-zinc-800 dark:text-zinc-300">{vid.viewCount.toLocaleString("id-ID")} VIEWS</span>
                      <span>•</span>
                      <span>❤️ {vid.likeCount.toLocaleString("id-ID")} SUKA</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
