import { QUOTE } from "@/lib/data";

// A short quote, centred in the footer under the boxing ring.
export function Quote() {
  return (
    <figure className="pb-[48px] pt-[58px] text-center" aria-label="Quote">
      <blockquote className="text-[18px] leading-[1.7] text-foreground/85 sm:text-[19px]">
        &ldquo;{QUOTE.text}&rdquo;
      </blockquote>
      {QUOTE.author && (
        <figcaption className="mt-3 font-mono text-[13px] text-muted-foreground">
          — {QUOTE.author}
        </figcaption>
      )}
    </figure>
  );
}
