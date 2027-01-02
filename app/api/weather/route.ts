import { NextResponse } from "next/server";

// ─────────────────────────────────────────────────────────────────────────────
// Current Bengaluru weather for the hero sky, from Open-Meteo (free, no key).
// Cached for 10 minutes, so visitors never hit Open-Meteo directly.
// On any failure this returns { weather: null } and the sky falls back to a
// time-of-day-only scene.
// ─────────────────────────────────────────────────────────────────────────────

const WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=12.9716&longitude=77.5946" +
  "&current=temperature_2m,weather_code,cloud_cover,is_day&timezone=Asia%2FKolkata";

export const revalidate = 600;

export type SkyKind = "clear" | "cloudy" | "fog" | "rain" | "storm";

export interface WeatherPayload {
  tempC: number;
  condition: string;
  kind: SkyKind;
  cloudCover: number; // 0–100
  isDay: boolean;
}

/** WMO weather code → short label and the sky effect to draw. */
function describe(code: number): { condition: string; kind: SkyKind } {
  if (code === 0) return { condition: "clear", kind: "clear" };
  if (code === 1) return { condition: "mostly clear", kind: "clear" };
  if (code === 2) return { condition: "partly cloudy", kind: "cloudy" };
  if (code === 3) return { condition: "overcast", kind: "cloudy" };
  if (code === 45 || code === 48) return { condition: "foggy", kind: "fog" };
  if (code >= 51 && code <= 57) return { condition: "drizzle", kind: "rain" };
  if (code >= 61 && code <= 67) return { condition: "rainy", kind: "rain" };
  if (code >= 71 && code <= 77) return { condition: "snowy", kind: "cloudy" };
  if (code >= 80 && code <= 82) return { condition: "showers", kind: "rain" };
  if (code >= 95) return { condition: "thunderstorm", kind: "storm" };
  return { condition: "cloudy", kind: "cloudy" };
}

export async function GET() {
  try {
    const res = await fetch(WEATHER_URL, { next: { revalidate } });
    if (!res.ok) return NextResponse.json({ weather: null });

    const data = await res.json();
    const current = data?.current;
    if (!current || typeof current.temperature_2m !== "number") {
      return NextResponse.json({ weather: null });
    }

    const weather: WeatherPayload = {
      tempC: Math.round(current.temperature_2m),
      ...describe(Number(current.weather_code)),
      cloudCover: Number(current.cloud_cover) || 0,
      isDay: current.is_day === 1,
    };
    return NextResponse.json({ weather });
  } catch {
    return NextResponse.json({ weather: null });
  }
}
