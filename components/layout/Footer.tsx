import { Github, Linkedin, Twitter, Mail } from "lucide-react";
import { PERSONAL_INFO, SOCIAL_LINKS } from "@/lib/data";
import { BoxingRing } from "@/components/sections/BoxingRing";
import { Quote } from "@/components/sections/Quote";

const SOCIAL_ICONS: Record<
  string,
  (props: { size?: number; strokeWidth?: number }) => React.ReactNode
> = {
  github: Github,
  linkedin: Linkedin,
  twitter: Twitter,
  email: Mail,
};

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mx-auto w-full max-w-[608px] px-6 pb-8 pt-[58px]">
      <BoxingRing />
      <Quote />
      <div className="flex flex-col items-center gap-6">
        <div className="flex items-center justify-center gap-2.5">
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
        <p className="font-mono text-[12px] text-muted-foreground">
          © {year} {PERSONAL_INFO.name}
        </p>
      </div>
    </footer>
  );
}
