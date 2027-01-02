"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Image from "next/image";
import { BOOKS, BOOK_HEIGHT, type Book } from "@/lib/books";
import { cn } from "@/lib/utils";
import styles from "./bookshelf.module.css";

const SERIF = "Georgia, 'Times New Roman', serif";

// The shelf is drawn at this fraction of the sizes in lib/books.ts.
const SCALE = 0.64;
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
      className="py-10 sm:py-12"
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
    H - 16 - (s.bandTop ? 6 : 0) - (s.bandBottom ? 6 : 0) -
    authorName.length * 5 - 8;
  const perChar = s.uppercase ? 0.66 : 0.55;
  const titleSize = Math.max(
    6.5,
    Math.min(10, width * 0.44, room / (title.length * perChar)),
  );

  return (
    <span className={styles.spine} style={{ background: s.bg }} aria-hidden="true">
      {s.bandTop && (
        <span className={styles.band} style={{ top: 0, background: s.bandTop }} />
      )}
      {s.bandBottom && (
        <span
          className={styles.band}
          style={{ bottom: 0, background: s.bandBottom }}
        />
      )}
      <span
        className={styles.spineText}
        style={{
          paddingTop: s.bandTop ? 13 : 8,
          paddingBottom: s.bandBottom ? 13 : 8,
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
            textTransform: "uppercase",
          }}
        >
          {authorName}
        </span>
      </span>
    </span>
  );
}
