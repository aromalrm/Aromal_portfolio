import { TECH_STACK } from "@/lib/data";
import { cn } from "@/lib/utils";

/** Theme-aware logo-and-name pills shared by the home TECH STACK band and About skills. */
export function TechPills({ className }: { className?: string }) {
  return (
    <ul
      className={cn(
        "m-0 flex list-none flex-wrap justify-center gap-x-[10px] gap-y-2 p-0",
        className,
      )}
    >
      {TECH_STACK.map((tech) => (
        <li key={tech.name}>
          <span
            className="inline-flex h-[22px] items-center gap-[5px] rounded-full border border-[#e2e2df] bg-[#f4f4f2] pl-[7px] pr-[9px] text-[12px] font-medium leading-none text-[#4a4a48] dark:border-[#3c3c3a] dark:bg-[#2c2c2a] dark:text-[#b9b9b9]"
            title={tech.name}
          >
            {tech.icon ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tech.icon}
                  alt=""
                  aria-hidden="true"
                  className={cn(
                    "h-[13px] w-[13px] shrink-0 object-contain",
                    tech.iconLight && "hidden dark:block",
                  )}
                />
                {tech.iconLight ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={tech.iconLight}
                    alt=""
                    aria-hidden="true"
                    className="h-[13px] w-[13px] shrink-0 object-contain dark:hidden"
                  />
                ) : null}
              </>
            ) : null}
            <span>{tech.name}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
