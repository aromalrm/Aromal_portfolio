"use client";

import { useMemo, useEffect, useState } from "react";
import { useTheme } from "next-themes";

interface ContributionDay {
  date: Date;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface ContributionResponse {
  total: number;
  days: { date: string; count: number; level: number }[];
}

const GITHUB_USERNAME = "aromalrm";
const GITHUB_PROFILE = `https://github.com/${GITHUB_USERNAME}`;

/** How many months of activity to show. */
const MONTHS_SHOWN = 4;

/** First day shown: MONTHS_SHOWN months ago, moved back to that week's Sunday. */
function rangeStart(): Date {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setMonth(start.getMonth() - MONTHS_SHOWN);
  start.setDate(start.getDate() - start.getDay());
  return start;
}

/**
 * Empty grid used while loading or if GitHub is unreachable.
 * Every cell is level 0, so it never shows activity that didn't happen.
 */
function emptyRange(): ContributionDay[] {
  const days: ContributionDay[] = [];
  const today = new Date();
  const start = rangeStart();

  for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    days.push({ date: new Date(d), count: 0, level: 0 });
  }
  return days;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const DARK = ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"];
const LIGHT = ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"];

export function ContributionGraph() {
  const placeholder = useMemo(() => emptyRange(), []);
  const [days, setDays] = useState(placeholder);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    fetch("/api/github-contributions")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: ContributionResponse | null) => {
        if (!data?.days?.length) {
          setStatus("error");
          return;
        }
        const start = rangeStart();
        const recent = data.days
          .map((day) => ({
            date: new Date(`${day.date}T00:00:00`),
            count: day.count,
            level: Math.min(day.level, 4) as 0 | 1 | 2 | 3 | 4,
          }))
          .filter((day) => day.date >= start);
        setDays(recent);
        setTotal(recent.reduce((sum, day) => sum + day.count, 0));
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const palette = !mounted || resolvedTheme === "dark" ? DARK : LIGHT;


  const weeks: ContributionDay[][] = [];
  let cur: ContributionDay[] = [];
  days.forEach((day, i) => {
    cur.push(day);
    if (cur.length === 7 || i === days.length - 1) {
      weeks.push(cur);
      cur = [];
    }
  });

  const monthLabels: { label: string; weekIndex: number }[] = [];
  weeks.forEach((week, wi) => {
    const first = week[0];
    if (first && (wi === 0 || first.date.getDate() <= 7)) {
      const m = MONTHS[first.date.getMonth()];
      if (!monthLabels.length || monthLabels[monthLabels.length - 1].label !== m)
        monthLabels.push({ label: m, weekIndex: wi });
    }
  });
  // A partial first month sits right before the next label; drop it so the
  // two don't overlap (e.g. "NovDec").
  if (monthLabels.length > 1 && monthLabels[1].weekIndex - monthLabels[0].weekIndex < 3) {
    monthLabels.shift();
  }
  // Likewise a month that only starts in the last week has no room for its label.
  if (monthLabels.length > 1 && weeks.length - monthLabels[monthLabels.length - 1].weekIndex < 2) {
    monthLabels.pop();
  }

  return (
    <section
      className="px-5 py-5 flex flex-col items-center"
      aria-label="Contribution activity"
    >
      <p
        className="text-[11.5px] font-semibold text-foreground mb-3 text-center"
        aria-live="polite"
      >
        {status === "ready" ? (
          <>
            {total.toLocaleString()} contributions{" "}
            <span className="text-muted-foreground font-normal">
              · last {MONTHS_SHOWN} months ·{" "}
              <a
                href={GITHUB_PROFILE}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              >
                @{GITHUB_USERNAME}
              </a>
            </span>
          </>
        ) : status === "loading" ? (
          <span className="text-muted-foreground font-normal">
            Loading GitHub activity…
          </span>
        ) : (
          <span className="text-muted-foreground font-normal">
            Couldn&apos;t load GitHub activity ·{" "}
            <a
              href={GITHUB_PROFILE}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-foreground"
            >
              view on GitHub
            </a>
          </span>
        )}
      </p>

      <div
        className={`overflow-x-auto max-w-full scrollbar-hide transition-opacity ${
          status === "ready" ? "" : "opacity-50"
        }`}
        aria-hidden={status !== "ready"}
      >
        <div className="min-w-max mx-auto">
          {/* Month labels */}
          <div className="flex gap-[3px] mb-0.5">
            {weeks.map((_, wi) => {
              const lbl = monthLabels.find((m) => m.weekIndex === wi);
              return (
                <div key={wi} className="w-[13px] shrink-0">
                  {lbl && (
                    <span className="text-[9px] text-muted-foreground">
                      {lbl.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Grid */}
          <div className="flex gap-[3px]">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.map((day, di) => (
                  <div
                    key={di}
                    className="w-[13px] h-[13px] rounded-[2px] shrink-0"
                    style={{ backgroundColor: palette[day.level] }}
                    title={status !== "ready" ? undefined : `${day.count} contribution${day.count !== 1 ? "s" : ""} on ${day.date.toLocaleDateString()}`}
                  />
                ))}
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-[3px] mt-1.5 justify-end">
            <span className="text-[9px] text-muted-foreground">Less</span>
            {[0, 1, 2, 3, 4].map((l) => (
              <span
                key={l}
                className="w-[13px] h-[13px] rounded-[2px]"
                style={{ backgroundColor: palette[l] }}
              />
            ))}
            <span className="text-[9px] text-muted-foreground">More</span>
          </div>
        </div>
      </div>
    </section>
  );
}
