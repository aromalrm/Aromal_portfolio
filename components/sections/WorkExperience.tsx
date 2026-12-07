import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { EXPERIENCE, type Experience, type ExperienceRole } from "@/lib/data";

function CompanyName({
  company,
  url,
  logo,
}: {
  company: string;
  url?: string;
  logo?: string;
}) {
  const className =
    "inline-flex items-center gap-1.5 text-[15px] font-medium leading-none text-foreground";
  const mark = logo ? (
    <Image
      src={logo}
      alt=""
      width={22}
      height={22}
      className="mr-1 h-[22px] w-[22px] shrink-0 rounded-md ring-1 ring-inset ring-border"
    />
  ) : null;
  const arrow = (
    <ArrowUpRight
      aria-hidden="true"
      size={14}
      strokeWidth={2}
      className="shrink-0"
    />
  );

  if (!url) {
    return (
      <span className={className}>
        {mark}
        {company}
        {arrow}
      </span>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${className} transition-opacity hover:opacity-70`}
    >
      {mark}
      {company}
      {arrow}
    </a>
  );
}

function RoleLine({ role }: { role: ExperienceRole }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <p className="text-[15px] leading-snug text-foreground">{role.title}</p>
      <p className="shrink-0 text-[14px] leading-snug text-muted-foreground sm:text-right">
        {role.period}
      </p>
    </div>
  );
}

function RoleTimeline({ roles }: { roles: ExperienceRole[] }) {
  return (
    <ol className="mt-[22px] flex flex-col">
      {roles.map((role, index) => {
        const last = index === roles.length - 1;
        return (
          <li key={`${role.title}-${role.period}`} className="flex gap-4">
            <div className="relative flex w-2.5 shrink-0 justify-center">
              {!last && (
                <span
                  aria-hidden="true"
                  className="absolute top-[9px] -bottom-[9px] w-px bg-foreground/20"
                />
              )}
              <span
                aria-hidden="true"
                className="relative z-10 mt-1 h-2.5 w-2.5 rounded-full bg-foreground/40"
              />
            </div>
            <div className={last ? "min-w-0 flex-1" : "min-w-0 flex-1 pb-[22px]"}>
              <RoleLine role={role} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function ExperienceCard({ job }: { job: Experience }) {
  const single = job.roles.length === 1;

  return (
    <article className="rounded-2xl border border-border px-[22px] pb-[22px] pt-[26px]">
      <CompanyName company={job.company} url={job.url} logo={job.logo} />
      {single ? (
        <div className="mt-3.5">
          <RoleLine role={job.roles[0]} />
        </div>
      ) : (
        <RoleTimeline roles={job.roles} />
      )}
    </article>
  );
}

export function WorkExperience() {
  if (EXPERIENCE.length === 0) return null;

  return (
    <section
      id="experience"
      className="px-5 py-12 sm:px-8 sm:py-16"
      aria-labelledby="experience-heading"
    >
      <div className="mx-auto w-full max-w-[800px]">
        <h2
          id="experience-heading"
          className="mb-8 text-[22px] font-semibold tracking-tight text-foreground"
        >
          Work Experience
        </h2>

        <div className="flex flex-col gap-2.5">
          {EXPERIENCE.map((job) => (
            <ExperienceCard key={job.company} job={job} />
          ))}
        </div>
      </div>
    </section>
  );
}
