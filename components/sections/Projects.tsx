"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { PROJECTS, type Project } from "@/lib/data";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const row = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

function StatusBadge({ status }: { status: NonNullable<Project["status"]> }) {
  const live = status === "Active" || status === "Live";
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${live ? "bg-emerald-500" : "bg-amber-500"}`}
      />
      {live ? "Live" : status}
    </span>
  );
}

export function Projects() {
  if (PROJECTS.length === 0) return null;

  return (
    <section
      id="projects"
      className="py-10 sm:py-12"
      aria-labelledby="projects-heading"
    >
      <div className="mx-auto w-full max-w-[608px] px-6">
        <h2
          id="projects-heading"
          className="mb-5 font-mono text-[13px] uppercase tracking-[0.12em] text-muted-foreground"
        >
          Projects
        </h2>

        <motion.ul
          className="flex flex-col gap-5"
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-40px" }}
        >
          {PROJECTS.map((project) => {
            return (
              <motion.li key={project.id} variants={row}>
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-4"
                >
                  <span className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-card">
                    {project.icon && (
                      <Image
                        src={project.icon}
                        alt=""
                        width={52}
                        height={52}
                        className={
                          project.icon.endsWith(".png")
                            ? "h-full w-full object-cover"
                            : "h-9 w-9"
                        }
                      />
                    )}
                    {/* Outline on top, so white icons keep an edge in light mode. */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-inset ring-foreground/10"
                    />
                  </span>

                  <span className="min-w-0">
                    <span className="block text-[17px] font-medium leading-tight text-foreground underline-offset-4 group-hover:underline">
                      {project.name}
                    </span>
                    {/* "• Live" stays in one piece, so a wrapped one-liner
                        never leaves the dot on its own. */}
                    <span className="mt-1 block text-[14px] leading-snug text-muted-foreground">
                      {project.description}
                      {project.description && project.status && " "}
                      {project.status && (
                        <span className="inline-flex items-center gap-2 whitespace-nowrap align-baseline">
                          {project.description && (
                            <span aria-hidden="true">•</span>
                          )}
                          <StatusBadge status={project.status} />
                        </span>
                      )}
                    </span>
                  </span>
                </a>
              </motion.li>
            );
          })}
        </motion.ul>
      </div>
    </section>
  );
}
