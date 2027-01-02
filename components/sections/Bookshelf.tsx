"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Image from "next/image";
import { BOOKS, BOOK_HEIGHT, type Book } from "@/lib/books";
import { cn } from "@/lib/utils";
import styles from "./bookshelf.module.css";

const SERIF = "Georgia, 'Times New Roman', serif";

// Sized so SHELF_BOOKS spines fill the 560px column edge to edge. Until the
// shelf holds that many, the missing spines count at the average width.
const SHELF_BOOKS = 16;
const SHELF_WIDTH = 560;
const GAP = 4; // matches .books gap in bookshelf.module.css
const SCALE = (() => {
  const widths = BOOKS.map((b) => b.spine.width);
  const avg = widths.reduce((a, b) => a + b, 0) / widths.length;
  const count = Math.max(BOOKS.length, SHELF_BOOKS);
  const total =
    widths.reduce((a, b) => a + b, 0) + Math.max(0, SHELF_BOOKS - BOOKS.length) * avg;
  let scale = Math.min(1, (SHELF_WIDTH - (count - 1) * GAP) / total);
  // Spine widths are rounded to whole pixels, which can add a few pixels in
  // total; step down until a full shelf stays inside the column.
  const drawn = (s: number) =>
    widths.reduce((a, w) => a + Math.round(w * s), 0) +
    Math.max(0, SHELF_BOOKS - BOOKS.length) * Math.round(avg * s) +
    (count - 1) * GAP;
  while (scale > 0.5 && drawn(scale) > SHELF_WIDTH) scale -= 0.002;
  return scale;
})();
const H = Math.round(BOOK_HEIGHT * SCALE);
const px = (n: number) => Math.round(n * SCALE);
const SANS = "var(--font-inter), Inter, system-ui, sans-serif";

export function Bookshelf() {
  const [openId, setOpenId] = useState<string | null>(null);

  // Escape closes the open book.
  useEffect(() => {
    if (!openId) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenId(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId]);

  return (
    <section
      id="bookshelf"
      aria-labelledby="bookshelf-heading"
      // An opened cover can reach past the column; clip it at the screen edge
      // rather than letting the page scroll sideways.
      className="overflow-x-clip py-10 sm:py-12"
    >
      <div className="mx-auto w-full max-w-[608px] px-6">
        <h2
          id="bookshelf-heading"
          className="mb-5 font-mono text-[13px] uppercase tracking-[0.12em] text-muted-foreground"
        >
          Bookshelf
        </h2>

        <ul className={styles.books}>
          {BOOKS.map((book) => (
            <ShelfBook
              key={book.id}
              book={book}
              open={openId === book.id}
              onToggle={() =>
                setOpenId((current) => (current === book.id ? null : book.id))
              }
            />
          ))}
        </ul>
        <p className="mt-2 font-mono text-[12px] text-muted-foreground">
          Click a spine to see the cover
        </p>
      </div>
    </section>
  );
}

function ShelfBook({
  book,
  open,
  onToggle,
}: {
  book: Book;
  open: boolean;
  onToggle: () => void;
}) {
  const vars = {
    "--sw": `${px(book.spine.width)}px`,
    "--cw": `${px(book.coverWidth)}px`,
    "--bh": `${H}px`,
  } as CSSProperties;

  return (
    <li className={cn(styles.slot, open && styles.slotOpen)} style={vars}>
      <button
        type="button"
        className={cn(styles.book, open && styles.open)}
        onClick={onToggle}
        aria-expanded={open}
        aria-label={`${open ? "Close" : "Open"} ${book.alt}`}
        title={book.alt}
      >
        <span className={styles.stage}>
          <Spine book={book} />
          <span className={styles.cover}>
            <Image
              src={book.cover}
              alt=""
              width={px(book.coverWidth)}
              height={H}
              sizes={`${px(book.coverWidth)}px`}
              quality={90}
              className={styles.coverImg}
            />
          </span>
        </span>
      </button>
    </li>
  );
}

function Spine({ book }: { book: Book }) {
  const s = book.spine;
  const width = px(s.width);
  // Fit the title along the spine: the room left after the author and any
  // bands, at roughly 0.62em per character (0.5em for lowercase serif).
  const authorName = book.author.split(" ").slice(-1)[0];
  const title = book.spineTitle ?? book.title;
  const room =
    H - px(24) - (s.bandTop ? px(8) : 0) - (s.bandBottom ? px(8) : 0) -
    authorName.length * 6.4 * SCALE - px(12);
  const perChar = s.uppercase ? 0.66 : 0.55;
  const titleSize = Math.max(
    7.5 * SCALE,
    Math.min(13 * SCALE, width * 0.42, room / (title.length * perChar)),
  );

  return (
    <span className={styles.spine} style={{ background: s.bg }} aria-hidden="true">
      {s.bandTop && (
        <span
          className={styles.band}
          style={{ top: 0, height: px(10), background: s.bandTop }}
        />
      )}
      {s.bandBottom && (
        <span
          className={styles.band}
          style={{ bottom: 0, height: px(10), background: s.bandBottom }}
        />
      )}
      <span
        className={styles.spineText}
        style={{
          gap: px(8),
          paddingTop: s.bandTop ? px(20) : px(12),
          paddingBottom: s.bandBottom ? px(20) : px(12),
        }}
      >
        <span
          className={styles.spineTitle}
          style={{
            color: s.title,
            fontFamily: s.font === "serif" ? SERIF : SANS,
            fontWeight: s.weight ?? 700,
            fontStyle: s.italic ? "italic" : "normal",
            fontSize: titleSize,
            textTransform: s.uppercase ? "uppercase" : "none",
            letterSpacing: s.uppercase ? "0.04em" : "0",
          }}
        >
          {title}
        </span>
        <span
          className={styles.spineAuthor}
          style={{
            color: s.author,
            fontFamily: s.font === "serif" ? SERIF : SANS,
            fontSize: 8 * SCALE,
            textTransform: "uppercase",
          }}
        >
          {authorName}
        </span>
      </span>
    </span>
  );
}
