import React, { useState, useMemo } from "react";
import { 
  Search, 
  ArrowUpDown, 
  RefreshCw, 
  Trash2, 
  Eye, 
  ExternalLink,
  ChevronDown,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { ChannelData, ConnectionStatus } from "../types.js";

interface ChannelTableProps {
  id?: string;
  channels: ChannelData[];
  onViewDetail: (channel: ChannelData) => void;
  onRefreshChannel: (channelId: string) => void;
  onDeleteChannel: (channelId: string) => void;
  syncingChannelId: string | null;
}

type SortField = "channel_name" | "subscriber_count" | "video_count" | "view_count" | "watch_time" | "created_at" | "status";
type SortOrder = "asc" | "desc";

export default function ChannelTable({
  id,
  channels,
  onViewDetail,
  onRefreshChannel,
  onDeleteChannel,
  syncingChannelId
}: ChannelTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>("subscriber_count");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Handle Search and Filter
  const filteredChannels = useMemo(() => {
    return channels.filter((ch) =>
      ch.channel_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ch.channel_id.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [channels, searchTerm]);

  // Handle Sorting
  const sortedChannels = useMemo(() => {
    const list = [...filteredChannels];
    list.sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];

      // Undefined fallbacks
      if (aVal === undefined) aVal = 0;
      if (bVal === undefined) bVal = 0;

      if (typeof aVal === "string") {
        return sortOrder === "asc"
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      } else {
        return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
      }
    });
    return list;
  }, [filteredChannels, sortField, sortOrder]);

  // Handle Pagination
  const paginatedChannels = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return sortedChannels.slice(startIdx, startIdx + itemsPerPage);
  }, [sortedChannels, currentPage]);

  const totalPages = Math.ceil(sortedChannels.length / itemsPerPage) || 1;

  const triggerSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
    setCurrentPage(1);
  };

  const formattedDate = (dateStr: string) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const getStatusBadge = (status: ConnectionStatus) => {
    switch (status) {
      case ConnectionStatus.CONNECTED:
        return (
          <span className="inline-flex items-center gap-1.5 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30">
            <span className="h-2 w-2 rounded-full bg-emerald-500 dot-glow-green animate-pulse" />
            Connected
          </span>
        );
      case ConnectionStatus.TOKEN_EXPIRING:
        return (
          <span className="inline-flex items-center gap-1.5 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 border border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30">
            <span className="h-2 w-2 rounded-full bg-amber-500 dot-glow-amber" />
            Expiring
          </span>
        );
      case ConnectionStatus.RECONNECT_REQUIRED:
        return (
          <span className="inline-flex items-center gap-1.5 rounded bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700 border border-red-200 dark:bg-red-955 dark:text-red-400 dark:border-red-900/30">
            <span className="h-2 w-2 rounded-full bg-red-500 dot-glow-red animate-pulse" />
            Required
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div id={id} className="space-y-4">
      {/* Table Filters header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white dark:bg-zinc-900 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800">
        <div className="relative max-w-sm grow">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Search channels inside dashboard..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pr-4 pl-10 text-xs outline-none transition focus:border-red-650 focus:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:focus:border-red-500 dark:focus:bg-zinc-900"
          />
        </div>
        <div className="text-xs font-mono text-zinc-400">
          MONITOR ACTIVE: {filteredChannels.length}/{channels.length}
        </div>
      </div>

      {channels.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <span className="text-3xl">📺</span>
          <h3 className="mt-4 font-sans text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider">
            Belum Ada Channel Terhubung
          </h3>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 max-w-xs">
            Klik tombol "+ Add Channel" di kanan atas untuk menghubungkan channel YouTube Anda melalui Google Login aman.
          </p>
        </div>
      ) : paginatedChannels.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-zinc-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Hasil pencarian "{searchTerm}" tidak ditemukan.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
                  <th className="py-3 px-4 text-[10px] font-bold tracking-widest text-zinc-400 uppercase w-12 text-zinc-405 dark:text-zinc-505">No</th>
                  <th 
                    onClick={() => triggerSort("channel_name")}
                    className="py-3 px-4 text-[10px] font-bold tracking-widest text-zinc-400 uppercase cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-850/30 text-zinc-405 dark:text-zinc-505"
                  >
                    <div className="flex items-center gap-1.5">
                      Nama Channel
                      <ArrowUpDown className="h-3 w-3 text-zinc-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => triggerSort("subscriber_count")}
                    className="py-3 px-4 text-[10px] font-bold tracking-widest text-zinc-400 uppercase cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-850/30 text-right text-zinc-405 dark:text-zinc-505"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      Subscriber
                      <ArrowUpDown className="h-3 w-3 text-zinc-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => triggerSort("video_count")}
                    className="py-3 px-4 text-[10px] font-bold tracking-widest text-zinc-400 uppercase cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-850/30 text-right text-zinc-405 dark:text-zinc-505"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      Total Video
                      <ArrowUpDown className="h-3 w-3 text-zinc-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => triggerSort("view_count")}
                    className="py-3 px-4 text-[10px] font-bold tracking-widest text-zinc-400 uppercase cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-850/30 text-right text-zinc-405 dark:text-zinc-505"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      Total Views
                      <ArrowUpDown className="h-3 w-3 text-zinc-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => triggerSort("watch_time")}
                    className="py-3 px-4 text-[10px] font-bold tracking-widest text-zinc-400 uppercase cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-850/30 text-right text-zinc-405 dark:text-zinc-505"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      Watch Time
                      <ArrowUpDown className="h-3 w-3 text-zinc-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => triggerSort("created_at")}
                    className="py-3 px-4 text-[10px] font-bold tracking-widest text-zinc-400 uppercase cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-850/30 text-zinc-405 dark:text-zinc-505"
                  >
                    <div className="flex items-center gap-1.5">
                      Connected
                      <ArrowUpDown className="h-3 w-3 text-zinc-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => triggerSort("status")}
                    className="py-3 px-4 text-[10px] font-bold tracking-widest text-zinc-400 uppercase cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-850/30 text-zinc-405 dark:text-zinc-505"
                  >
                    <div className="flex items-center gap-1.5">
                      Status
                      <ArrowUpDown className="h-3 w-3 text-zinc-400" />
                    </div>
                  </th>
                  <th className="py-3 px-4 text-[10px] font-bold tracking-widest text-zinc-400 uppercase text-center w-28 text-zinc-405 dark:text-zinc-505">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {paginatedChannels.map((channel, idx) => {
                  const number = (currentPage - 1) * itemsPerPage + idx + 1;
                  const isSyncing = syncingChannelId === channel.channel_id;

                  return (
                    <tr 
                      key={channel.channel_id} 
                      className="hover:bg-zinc-50/50 transition-colors group dark:hover:bg-zinc-950/25"
                    >
                      <td className="py-3 px-4 text-xs font-mono text-zinc-400 dark:text-zinc-500">
                        {String(number).padStart(2, "0")}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={channel.profile_picture}
                            alt={channel.channel_name}
                            referrerPolicy="no-referrer"
                            className="h-8 w-8 rounded-full border border-zinc-205 dark:border-zinc-800 object-cover"
                          />
                          <div className="min-w-0">
                            <div 
                              onClick={() => onViewDetail(channel)}
                              className="text-xs font-bold text-zinc-900 group-hover:text-red-650 cursor-pointer dark:text-zinc-100 truncate max-w-xs"
                            >
                              {channel.channel_name}
                            </div>
                            <span className="text-[10px] font-mono font-medium text-zinc-400 dark:text-zinc-500 block truncate leading-none">
                              {channel.channel_id}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-bold font-mono text-zinc-900 text-right dark:text-white">
                        {channel.subscriber_count ? channel.subscriber_count.toLocaleString("id-ID") : "0"}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium font-mono text-zinc-750 text-right dark:text-zinc-350">
                        {channel.video_count ? channel.video_count.toLocaleString("id-ID") : "0"}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium font-mono text-zinc-750 text-right dark:text-zinc-350">
                        {channel.view_count ? channel.view_count.toLocaleString("id-ID") : "0"}
                      </td>
                      <td className="py-3 px-4 text-xs font-bold font-mono text-zinc-900 text-right dark:text-white">
                        {channel.watch_time ? `${Math.round(channel.watch_time / 60).toLocaleString("id-ID")}h` : "0h"}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-zinc-650 dark:text-zinc-440">
                        {formattedDate(channel.created_at)}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {getStatusBadge(channel.status)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => onViewDetail(channel)}
                            title="Analytics Details"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-105 hover:text-red-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-red-400"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          
                          <button
                            onClick={() => onRefreshChannel(channel.channel_id)}
                            disabled={isSyncing}
                            title="Sync Channel"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-200 text-zinc-650 hover:bg-zinc-50 hover:text-indigo-500 disabled:opacity-50 dark:border-zinc-805 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-indigo-400"
                          >
                            <RefreshCw className={`h-3 w-3 ${isSyncing ? "animate-spin" : ""}`} />
                          </button>

                          <button
                            onClick={() => onDeleteChannel(channel.channel_id)}
                            title="Disconnect Channel"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-red-50 hover:text-red-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-red-950/20 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination bar */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-zinc-100 bg-white p-4 dark:border-zinc-805 dark:bg-zinc-900">
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Halaman <b>{currentPage}</b> dari <b>{totalPages}</b>
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-800 dark:text-zinc-450 dark:hover:bg-zinc-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-800 dark:text-zinc-455 dark:hover:bg-zinc-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
