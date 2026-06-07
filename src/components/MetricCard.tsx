import React from "react";
import { LucideIcon } from "lucide-react";

interface MetricCardProps {
  id?: string;
  title: string;
  value: string | number;
  icon: LucideIcon;
  subValue?: string;
  trend?: {
    value: string | number;
    isPositive: boolean;
  };
  accentColor?: string; // e.g. "red" or "emerald" or "indigo"
}

export default function MetricCard({
  id,
  title,
  value,
  icon: Icon,
  subValue,
  trend,
  accentColor = "red",
}: MetricCardProps) {
  const getAccentBg = () => {
    switch (accentColor) {
      case "emerald":
        return "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400";
      case "indigo":
        return "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-400";
      case "amber":
        return "text-amber-600 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400";
      default:
        return "text-red-600 bg-red-50 dark:bg-red-950/40 dark:text-red-400";
    }
  };

  return (
    <div
      id={id}
      className="relative overflow-hidden rounded-lg border border-zinc-200 bg-white p-5 transition-all duration-200 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-[10px] sm:text-xs font-bold tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
            {title}
          </p>
          <h3 className="text-2xl font-black font-mono tracking-tight text-zinc-900 dark:text-white">
            {typeof value === "number" ? value.toLocaleString("id-ID") : value}
          </h3>
          {subValue && (
            <p className="text-[11px] text-zinc-500 font-medium dark:text-zinc-400">
              {subValue}
            </p>
          )}
          {trend && (
            <div className="mt-1 flex items-center gap-1">
              <span
                className={`text-xs font-bold font-mono ${
                  trend.isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-400"
                }`}
              >
                {trend.isPositive ? "+" : ""}
                {trend.value}
              </span>
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-medium">dari minggu lalu</span>
            </div>
          )}
        </div>
        <div className={`rounded-lg p-2.5 shrink-0 ${getAccentBg()}`}>
          <Icon className="h-4.5 w-4.5" />
        </div>
      </div>
      
      {/* Visual left ambient line matching grid aesthetic */}
      <div
        className={`absolute top-0 bottom-0 left-0 w-1 ${
          accentColor === "emerald"
            ? "bg-emerald-500"
            : accentColor === "indigo"
            ? "bg-indigo-500"
            : accentColor === "amber"
            ? "bg-amber-500"
            : "bg-red-600"
        }`}
      />
    </div>
  );
}
