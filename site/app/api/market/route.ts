import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// ---- settings -------------------------------------------------------------
const TTL_MS = 5 * 60_000; // refresh upstream data at most every 5 minutes
const TIMEOUT_MS = 8_000; // per upstream request
const GRAMS_PER_TROY_OZ = 31.1035;

// Spot price converted to INR is NOT the Indian shop rate (import duty, GST and
// local premium are extra). Optionally set INDIA_METAL_PREMIUM in site/.env,
// e.g. 1.08, to scale the converted price closer to local rates. Default: none.
const INDIA_PREMIUM = Number(process.env.INDIA_METAL_PREMIUM) || 1;

// Delhi
const LAT = 28.6139;
const LON = 77.209;

// ---- types ----------------------------------------------------------------
export type MarketData = {
  goldPer10g: number | null; // INR per 10 g
  silverPerKg: number | null; // INR per kg
  btcUsd: number | null;
  aqi: number | null; // US AQI
  tempC: number | null;
  weatherCode: number | null; // WMO code
  updatedAt: string;
};

let cache: { at: number; data: MarketData } | null = null;
let inflight: Promise<MarketData> | null = null;

// ---- helpers --------------------------------------------------------------
async function getJson(url: string) {
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

function num(v: unknown): number | null {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

function ok<T>(r: PromiseSettledResult<T>, label: string): T | null {
  if (r.status === "fulfilled") return r.value;
  console.error(`[market] ${label} failed:`, r.reason instanceof Error ? r.reason.message : r.reason);
  return null;
}

// ---- main loader ----------------------------------------------------------
async function load(prev: MarketData | null): Promise<MarketData> {
  const [goldR, silverR, btcR, fxR, airR, wxR] = await Promise.allSettled([
    getJson("https://api.gold-api.com/price/XAU"), // gold, USD per troy ounce, no key
    getJson("https://api.gold-api.com/price/XAG"), // silver, USD per troy ounce, no key
    getJson("https://api.coinbase.com/v2/prices/BTC-USD/spot"), // no key
    getJson("https://api.coinbase.com/v2/exchange-rates?currency=USD"), // USD -> INR, no key
    getJson(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${LAT}&longitude=${LON}&current=us_aqi`),
    getJson(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,weather_code`),
  ]);

  const gold = ok(goldR, "gold");
  const silver = ok(silverR, "silver");
  const btc = ok(btcR, "bitcoin");
  const fx = ok(fxR, "usd-inr");
  const air = ok(airR, "air-quality");
  const wx = ok(wxR, "weather");

  const goldUsdOz = num(gold?.price);
  const silverUsdOz = num(silver?.price);
  const usdInr = num(fx?.data?.rates?.INR);

  const goldPer10g =
    goldUsdOz && usdInr ? (goldUsdOz / GRAMS_PER_TROY_OZ) * 10 * usdInr * INDIA_PREMIUM : null;
  const silverPerKg =
    silverUsdOz && usdInr ? (silverUsdOz / GRAMS_PER_TROY_OZ) * 1000 * usdInr * INDIA_PREMIUM : null;

  return {
    // if one source failed this time, keep its last good value instead of going blank
    goldPer10g: goldPer10g ?? prev?.goldPer10g ?? null,
    silverPerKg: silverPerKg ?? prev?.silverPerKg ?? null,
    btcUsd: num(btc?.data?.amount) ?? prev?.btcUsd ?? null,
    aqi: num(air?.current?.us_aqi) ?? prev?.aqi ?? null,
    tempC: num(wx?.current?.temperature_2m) ?? prev?.tempC ?? null,
    weatherCode: num(wx?.current?.weather_code) ?? prev?.weatherCode ?? null,
    updatedAt: new Date().toISOString(),
  };
}

export async function GET() {
  const now = Date.now();
  if (cache && now - cache.at < TTL_MS) {
    return NextResponse.json(cache.data);
  }
  if (!inflight) {
    inflight = load(cache?.data ?? null)
      .then((data) => {
        cache = { at: Date.now(), data };
        return data;
      })
      .finally(() => {
        inflight = null;
      });
  }
  try {
    return NextResponse.json(await inflight);
  } catch {
    return NextResponse.json(cache?.data ?? null, { status: cache ? 200 : 503 });
  }
}