import { QUOTE } from "@/lib/data";

export function Quote() {
  return (
    <section className="py-10 sm:py-12" aria-label="Quote">
      <figure className="mx-auto w-full max-w-[608px] px-6">
        <blockquote className="border-l-2 border-foreground/20 pl-5 text-[18px] leading-[1.7] text-foreground/85 sm:text-[19px]">
          &ldquo;{QUOTE.text}&rdquo;
        </blockquote>
        <figcaption className="mt-3 pl-[22px] font-mono text-[13px] text-muted-foreground">
          — {QUOTE.author}
        </figcaption>
      </figure>
    </section>
  );
}
