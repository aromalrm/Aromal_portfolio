import { QUOTE } from "@/lib/data";

// A short pull quote, shown in the footer under the boxing ring.
export function Quote() {
  return (
    <figure className="pb-6" aria-label="Quote">
      <blockquote className="border-l-2 border-foreground/20 pl-5 text-[18px] leading-[1.7] text-foreground/85 sm:text-[19px]">
        &ldquo;{QUOTE.text}&rdquo;
      </blockquote>
      {QUOTE.author && (
        <figcaption className="mt-3 pl-[22px] font-mono text-[13px] text-muted-foreground">
          — {QUOTE.author}
        </figcaption>
      )}
    </figure>
  );
}
