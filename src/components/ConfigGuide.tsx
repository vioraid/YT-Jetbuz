import React, { useState } from "react";
import { AlertCircle, HelpCircle, Copy, Check, ExternalLink, RefreshCw, KeyRound } from "lucide-react";

interface ConfigGuideProps {
  id?: string;
  onCheckStatus: () => void;
  checking: boolean;
}

export default function ConfigGuide({ id, onCheckStatus, checking }: ConfigGuideProps) {
  const [copiedDev, setCopiedDev] = useState(false);
  const [copiedScopes, setCopiedScopes] = useState(false);

  const devCallbackUrl = `${window.location.origin}/auth/callback`;
  const scopesList = [
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/youtube",
    "https://www.googleapis.com/auth/yt-analytics.readonly"
  ];

  const handleCopy = (text: string, setter: (val: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  return (
    <div
      id={id}
      className="mx-auto max-w-3xl rounded-2xl border border-red-100 bg-white p-6 shadow-md md:p-8 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-col items-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-950/40">
          <KeyRound className="h-7 w-7" />
        </div>
        <h2 className="mt-4 font-title text-2xl font-bold text-zinc-900 dark:text-white">
          Satu Langkah Lagi! Google API Belum Dikonfigurasi
        </h2>
        <p className="mt-2 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
          Untuk menghubungkan channel YouTube Anda sendiri, Anda perlu mendaftarkan aplikasi ini di Google Cloud Console dan memasukkan credential Anda.
        </p>
      </div>

      <div className="mt-8 space-y-6">
        {/* Step 1 */}
        <div className="flex gap-4">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            1
          </div>
          <div className="space-y-2">
            <h4 className="font-semibold text-zinc-900 dark:text-white">Buka Google Cloud Console</h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Kunjungi halaman Kredensial untuk membuat aplikasi OAuth baru:
            </p>
            <a
              href="https://console.cloud.google.com/apis/credentials"
              target="_blank"
              rel="referrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-500 hover:underline hover:text-red-600"
            >
              Google API Credentials Console <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Step 2 */}
        <div className="flex gap-4">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            2
          </div>
          <div className="grow space-y-2">
            <h4 className="font-semibold text-zinc-900 dark:text-white">Konfigurasi Authorized Redirect URI</h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Buat OAuth 2.0 Client ID baru untuk **Web application** dan masukkan URL callback berikut ke kolom **Authorized redirect URIs**:
            </p>
            <div className="flex max-w-xl items-center justify-between rounded-lg bg-zinc-50 p-3 font-mono text-xs text-zinc-700 dark:bg-zinc-955 dark:text-zinc-300">
              <span className="truncate pr-4">{devCallbackUrl}</span>
              <button
                onClick={() => handleCopy(devCallbackUrl, setCopiedDev)}
                className="inline-flex items-center gap-1 text-red-500 hover:text-red-600 font-sans font-medium"
              >
                {copiedDev ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedDev ? "Tersalin" : "Salin"}
              </button>
            </div>
          </div>
        </div>

        {/* Step 3 */}
        <div className="flex gap-4">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            3
          </div>
          <div className="space-y-2">
            <h4 className="font-semibold text-zinc-900 dark:text-white">Aktifkan API yang Dibutuhkan</h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Pastikan Anda telah mengaktifkan API berikut di Google Cloud Project:
            </p>
            <ul className="list-inside list-disc text-xs text-zinc-500 space-y-1 dark:text-zinc-400">
              <li>YouTube Data API v3</li>
              <li>YouTube Analytics API</li>
            </ul>
          </div>
        </div>

        {/* Step 4 */}
        <div className="flex gap-4">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            4
          </div>
          <div className="space-y-2 grow">
            <h4 className="font-semibold text-zinc-900 dark:text-white">Tambahkan ke Secrets Google AI Studio</h4>
            <p className="text-xs text-zinc-400">
              Buka menu <b>Secrets/Settings Panel</b> di Google AI Studio UI Anda, lalu tambahkan variabel berikut:
            </p>
            <div className="grid gap-2 border-l-2 border-red-100 pl-3 md:grid-cols-2 dark:border-zinc-800">
              <div className="rounded bg-zinc-50 p-2 text-xs dark:bg-zinc-955">
                <span className="font-semibold text-zinc-500 uppercase block dark:text-zinc-400">Key Name</span>
                <code className="text-zinc-850 font-mono font-bold dark:text-white">GOOGLE_CLIENT_ID</code>
              </div>
              <div className="rounded bg-zinc-50 p-2 text-xs dark:bg-zinc-955">
                <span className="font-semibold text-zinc-500 uppercase block dark:text-zinc-400">Key Name</span>
                <code className="text-zinc-850 font-mono font-bold dark:text-white">GOOGLE_CLIENT_SECRET</code>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-xl bg-orange-50 p-4 border border-orange-100 flex gap-3 dark:bg-orange-950/20 dark:border-orange-900/30">
        <AlertCircle className="h-5 w-5 shrink-0 text-orange-500" />
        <div className="text-xs leading-relaxed text-orange-850 dark:text-orange-355">
          <strong>PENTING:</strong> Setelah menambahkan variabel di panel Secrets, silakan klik tombol <strong>"Periksa Koneksi"</strong> di bawah untuk menerapkan perubahan secara instan tanpa mematikan aplikasi!
        </div>
      </div>

      <div className="mt-8 flex items-center justify-center gap-3">
        <button
          onClick={onCheckStatus}
          disabled={checking}
          className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-6 py-3 text-sm font-semibold text-white shadow hover:bg-zinc-850 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinc-950 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
        >
          <RefreshCw className={`h-4 w-4 ${checking ? "animate-spin" : ""}`} />
          {checking ? "Memeriksa..." : "Periksa Koneksi & Hubungkan"}
        </button>
      </div>
    </div>
  );
}
