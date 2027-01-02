import { Github, Linkedin, Twitter, Mail } from "lucide-react";
import { PERSONAL_INFO, SOCIAL_LINKS } from "@/lib/data";
import { BoxingRing } from "@/components/sections/BoxingRing";
import { Quote } from "@/components/sections/Quote";

const SOCIAL_ICONS: Record<
  string,
  (props: { size?: number }) => React.ReactNode
> = {
  github: Github,
  linkedin: Linkedin,
  twitter: Twitter,
  email: Mail,
};

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mx-auto w-full max-w-[608px] px-6 pb-6 pt-4">
      <BoxingRing />
      <Quote />
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-muted-foreground order-2 sm:order-1">
          © {year} {PERSONAL_INFO.name}. Built with Next.js &amp; Tailwind CSS.
        </p>

        <div className="flex items-center gap-4 order-1 sm:order-2">
          <div className="flex items-center gap-2.5">
            {SOCIAL_LINKS.map((link) => {
              const Icon = SOCIAL_ICONS[link.id];
              return (
                <a
                  key={link.id}
                  href={link.href}
                  target={link.id !== "email" ? "_blank" : undefined}
                  rel={link.id !== "email" ? "noopener noreferrer" : undefined}
                  aria-label={link.label}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  {Icon && <Icon size={14} />}
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
}
