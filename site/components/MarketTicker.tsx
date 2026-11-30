"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "./LanguageProvider";

// Live data comes from /api/market (see app/api/market/route.ts), which pulls
// from free no-key APIs and caches for ~5 minutes. Any metric whose data is
// unavailable is simply skipped; no fake numbers are ever shown.

type MarketData = {
  goldPer10g: number | null;
  silverPerKg: number | null;
  btcUsd: number | null;
  aqi: number | null;
  tempC: number | null;
  weatherCode: number | null;
  updatedAt: string;
};

type Metric = {
  id: string;
  labelHi: string;
  labelEn: string;
  valueHi: string;
  valueEn: string;
  icon: React.ReactNode;
};

const REFRESH_MS = 5 * 60_000;
const ROTATE_MS = 2600;

const inr = (n: number) => Math.round(n).toLocaleString("en-IN");
const usd = (n: number) => Math.round(n).toLocaleString("en-US");

function aqiLabel(aqi: number): { hi: string; en: string } {
  if (aqi <= 50) return { hi: "अच्छा", en: "Good" };
  if (aqi <= 100) return { hi: "मध्यम", en: "Moderate" };
  if (aqi <= 150) return { hi: "संवेदनशील के लिए खराब", en: "Unhealthy (sensitive)" };
  if (aqi <= 200) return { hi: "खराब", en: "Unhealthy" };
  if (aqi <= 300) return { hi: "बहुत खराब", en: "Very unhealthy" };
  return { hi: "खतरनाक", en: "Hazardous" };
}

// WMO weather codes -> short text
function weatherLabel(code: number | null): { hi: string; en: string } {
  if (code === null) return { hi: "", en: "" };
  if (code === 0) return { hi: "साफ़", en: "Clear" };
  if (code <= 2) return { hi: "आंशिक बादल", en: "Partly cloudy" };
  if (code === 3) return { hi: "बादल", en: "Cloudy" };
  if (code === 45 || code === 48) return { hi: "कोहरा", en: "Fog" };
  if (code >= 51 && code <= 57) return { hi: "बूंदाबांदी", en: "Drizzle" };
  if (code >= 61 && code <= 67) return { hi: "बारिश", en: "Rain" };
  if (code >= 71 && code <= 77) return { hi: "बर्फ़बारी", en: "Snow" };
  if (code >= 80 && code <= 82) return { hi: "बौछारें", en: "Showers" };
  if (code >= 95) return { hi: "आंधी-तूफ़ान", en: "Thunderstorm" };
  return { hi: "मौसम", en: "Weather" };
}

const icons = {
  gold: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  silver: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
      <rect x="4" y="4" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  ),
  btc: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
      <path
        d="M7 4v16M11 4v16M6 8h8.5a3 3 0 0 1 0 6H6M6 14h9a3 3 0 0 1 0 6H6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  ),
  aqi: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
      <path d="M4 12h11a3 3 0 1 0-3-3M4 17h14a3 3 0 1 1-3 3M4 7h8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  ),
  weather: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  ),
};

function buildMetrics(d: MarketData): Metric[] {
  const list: Metric[] = [];

  if (d.goldPer10g !== null) {
    list.push({
      id: "gold",
      labelHi: "सोना (24K)",
      labelEn: "Gold (24K)",
      valueHi: `₹${inr(d.goldPer10g)} / 10ग्राम`,
      valueEn: `₹${inr(d.goldPer10g)} / 10g`,
      icon: icons.gold,
    });
  }
  if (d.silverPerKg !== null) {
    list.push({
      id: "silver",
      labelHi: "चांदी",
      labelEn: "Silver",
      valueHi: `₹${inr(d.silverPerKg)} / kg`,
      valueEn: `₹${inr(d.silverPerKg)} / kg`,
      icon: icons.silver,
    });
  }
  if (d.btcUsd !== null) {
    list.push({
      id: "btc",
      labelHi: "बिटकॉइन",
      labelEn: "Bitcoin",
      valueHi: `$${usd(d.btcUsd)}`,
      valueEn: `$${usd(d.btcUsd)}`,
      icon: icons.btc,
    });
  }
  if (d.aqi !== null) {
    const l = aqiLabel(d.aqi);
    list.push({
      id: "aqi",
      labelHi: "AQI (US) · दिल्ली",
      labelEn: "AQI (US) · Delhi",
      valueHi: `${Math.round(d.aqi)} · ${l.hi}`,
      valueEn: `${Math.round(d.aqi)} · ${l.en}`,
      icon: icons.aqi,
    });
  }
  if (d.tempC !== null) {
    const w = weatherLabel(d.weatherCode);
    list.push({
      id: "weather",
      labelHi: "मौसम · दिल्ली",
      labelEn: "Weather · Delhi",
      valueHi: `${Math.round(d.tempC)}°${w.hi ? ` · ${w.hi}` : ""}`,
      valueEn: `${Math.round(d.tempC)}°${w.en ? ` · ${w.en}` : ""}`,
      icon: icons.weather,
    });
  }
  return list;
}

export default function MarketTicker() {
  const { lang } = useLanguage();
  const [data, setData] = useState<MarketData | null>(null);
  const [index, setIndex] = useState(0);

  // fetch live data now, then every 5 minutes
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const res = await fetch("/api/market", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as MarketData | null;
        if (active && json) setData(json);
      } catch {
        /* keep showing the last good data */
      }
    }
    refresh();
    const id = setInterval(refresh, REFRESH_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const metrics = data ? buildMetrics(data) : [];

  // rotate through the available metrics
  useEffect(() => {
    if (metrics.length < 2) return;
    const id = setInterval(() => setIndex((i) => i + 1), ROTATE_MS);
    return () => clearInterval(id);
  }, [metrics.length]);

  if (metrics.length === 0) return null; // nothing real to show yet -> hide, never fake

  const m = metrics[index % metrics.length];

  return (
    <div
      title={data ? new Date(data.updatedAt).toLocaleString() : undefined}
      className="hidden h-9 w-[188px] flex-none items-center gap-2 overflow-hidden rounded-full border border-line bg-white px-3 dark:border-white/15 dark:bg-white/5 sm:flex"
    >
      <span className="flex-none text-marigoldDeep dark:text-marigold">{m.icon}</span>
      <span key={m.id} className="flex min-w-0 flex-col leading-tight animate-fadeSlide">
        <span className="truncate text-[10px] font-medium uppercase tracking-wide text-ink/45 dark:text-white/45">
          {lang === "en" ? m.labelEn : m.labelHi}
        </span>
        <span className="truncate text-[13px] font-semibold text-navy dark:text-marigold">
          {lang === "en" ? m.valueEn : m.valueHi}
        </span>
      </span>
    </div>
  );
}