"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Mail, Github, Linkedin, Twitter } from "lucide-react";
import { EXPERIENCE, PERSONAL_INFO, SOCIAL_LINKS } from "@/lib/data";
import { NowPlaying } from "@/components/ui/NowPlaying";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { SkyBackground } from "@/components/ui/SkyBackground";
import { KOLKATA_TIME_ZONE, useWeather } from "@/lib/use-weather";

const SOCIAL_ICONS: Record<
  string,
  (props: { size?: number; strokeWidth?: number }) => React.ReactNode
> = {
  github: Github,
  linkedin: Linkedin,
  twitter: Twitter,
  email: Mail,
};

/** Short local time, e.g. "1:53 pm", always in Asia/Kolkata. */
function formatKolkataTime(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: KOLKATA_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(/[\u202f\u00a0]/g, " ")
    .toLowerCase();
}

function KolkataClock() {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setTime(formatKolkataTime(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <time suppressHydrationWarning className="tabular-nums">
      {time}
    </time>
  );
}

/** "Bengaluru · 24°C, rainy · 3:12 pm" */
function StatusLine() {
  const weather = useWeather();
  const dot = (
    <span aria-hidden="true" className="px-1.5 text-foreground/50">
      ·
    </span>
  );

  return (
    <p className="text-[13px] text-foreground/85">
      Bengaluru
      {weather && (
        <>
          {dot}
          {weather.tempC}°C, {weather.condition}
        </>
      )}
      {dot}
      <KolkataClock />
    </p>
  );
}

/** Bold name with a dotted underline and a small logo in front. */
function InlineLink({
  href,
  logo,
  children,
}: {
  href: string;
  logo?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="whitespace-nowrap font-semibold text-foreground underline decoration-foreground/40 decoration-dotted decoration-2 underline-offset-[5px] transition-colors hover:decoration-foreground"
    >
      {logo}
      {children}
    </a>
  );
}

function LogoImage({ src }: { src: string }) {
  return (
    <Image
      src={src}
      alt=""
      width={18}
      height={18}
      className="mr-1.5 inline-block h-[18px] w-[18px] rounded-[4px] align-[-3px]"
    />
  );
}

function IndiaFlag() {
  return (
    <svg
      viewBox="0 0 24 16"
      width="20"
      height="14"
      aria-hidden="true"
      className="mr-1.5 inline-block rounded-[2px] align-[-1px]"
    >
      <rect width="24" height="16" fill="#fff" />
      <rect width="24" height="5.33" fill="#FF9933" />
      <rect y="10.67" width="24" height="5.33" fill="#138808" />
      <circle cx="12" cy="8" r="2.2" fill="none" stroke="#000080" strokeWidth="0.6" />
    </svg>
  );
}

export function Hero() {
  const firstName = PERSONAL_INFO.name.split(" ")[0].toLowerCase();
  const [first, second] = EXPERIENCE;

  return (
    <section className="relative overflow-hidden border-b border-border">
      <SkyBackground />

      <motion.div
        className="relative mx-auto max-w-2xl px-6 pb-10 pt-7"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <StatusLine />

        <div className="mt-16 flex items-start justify-between sm:mt-20">
          <div className="relative h-[84px] w-[84px] overflow-hidden rounded-full bg-card ring-1 ring-border">
            <Image
              src="/images/profile.jpg"
              alt={`${PERSONAL_INFO.name} profile photo`}
              fill
              sizes="84px"
              className="object-cover object-center"
              priority
            />
          </div>
          <ThemeToggle />
        </div>

        <h1 className="mt-7 text-[34px] font-semibold leading-none tracking-tight text-foreground sm:text-[38px]">
          {firstName} is{" "}
          <span className="inline-block -rotate-3 font-hand text-[42px] font-medium text-violet-600 dark:text-violet-400 sm:text-[46px]">
            here.
          </span>
        </h1>

        <p className="mt-6 text-[17px] leading-[1.8] text-foreground/75 sm:text-[18px]">
          I&apos;m a GTM engineer building AI workflows, voice agents and data
          pipelines that turn data into revenue.
          {first && (
            <>
              {" "}
              You might know me from my work at{" "}
              <InlineLink
                href={first.url ?? "#"}
                logo={first.logo && <LogoImage src={first.logo} />}
              >
                {first.company}
              </InlineLink>
              {second && (
                <>
                  {" "}
                  or{" "}
                  <InlineLink
                    href={second.url ?? "#"}
                    logo={second.logo && <LogoImage src={second.logo} />}
                  >
                    {second.company}
                  </InlineLink>
                </>
              )}
              .
            </>
          )}{" "}
          I live in{" "}
          <span className="whitespace-nowrap font-semibold text-foreground">
            <IndiaFlag />
            Bengaluru
          </span>
          . I also ship fun, experimental projects at the intersection of AI
          and data.
        </p>

        <div className="mt-7">
          <NowPlaying />
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          {SOCIAL_LINKS.map((link) => {
            const Icon = SOCIAL_ICONS[link.id];
            return (
              <a
                key={link.id}
                href={link.href}
                target={link.id !== "email" ? "_blank" : undefined}
                rel={link.id !== "email" ? "noopener noreferrer" : undefined}
                aria-label={link.label}
                title={link.label}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-all duration-200 hover:-translate-y-0.5 hover:text-foreground"
              >
                {Icon && <Icon size={16} strokeWidth={2} />}
              </a>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
