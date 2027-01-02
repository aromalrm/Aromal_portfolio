"use client";

import { useEffect, useState } from "react";
import type { WeatherPayload } from "@/app/api/weather/route";

export type { WeatherPayload };

// One request per page load, shared by the sky and the status line.
let pending: Promise<WeatherPayload | null> | null = null;

function loadWeather(): Promise<WeatherPayload | null> {
  pending ??= fetch("/api/weather")
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => (data?.weather as WeatherPayload | null) ?? null)
    .catch(() => null);
  return pending;
}

/** Current Bengaluru weather, or null while loading or if unavailable. */
export function useWeather(): WeatherPayload | null {
  const [weather, setWeather] = useState<WeatherPayload | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadWeather().then((w) => {
      if (!cancelled) setWeather(w);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return weather;
}

export const KOLKATA_TIME_ZONE = "Asia/Kolkata";

/** Hours since midnight in Bengaluru, with minutes as a fraction (0–24). */
export function kolkataHour(date: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: KOLKATA_TIME_ZONE,
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h + m / 60;
}
