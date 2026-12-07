"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Image from "next/image";
import { BOOKS, BOOK_HEIGHT, type Book } from "@/lib/books";
import { cn } from "@/lib/utils";
import styles from "./bookshelf.module.css";

const SERIF = "Georgia, 'Times New Roman', serif";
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
      className="px-5 py-12 sm:px-8 sm:py-16"
    >
      <div className="mx-auto w-full max-w-[800px]">
        <h2
          id="bookshelf-heading"
          className="mb-7 text-[22px] font-semibold tracking-tight text-foreground sm:mb-8"
        >
          My bookshelf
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
        <p className="mt-3 text-center text-[13px] text-muted-foreground">
          Click a spine to see the cover.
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
    "--sw": `${book.spine.width}px`,
    "--cw": `${book.coverWidth}px`,
    "--bh": `${BOOK_HEIGHT}px`,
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
              width={book.coverWidth}
              height={BOOK_HEIGHT}
              sizes={`${book.coverWidth}px`}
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
  // Fit the title along the spine: the room left after the author and any
  // bands, at roughly 0.62em per character (0.5em for lowercase serif).
  const authorName = book.author.split(" ").slice(-1)[0];
  const title = book.spineTitle ?? book.title;
  const room =
    BOOK_HEIGHT - 24 - (s.bandTop ? 8 : 0) - (s.bandBottom ? 8 : 0) -
    authorName.length * 6.4 - 12;
  const perChar = s.uppercase ? 0.66 : 0.55;
  const titleSize = Math.max(
    7.5,
    Math.min(13, s.width * 0.42, room / (title.length * perChar)),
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
          paddingTop: s.bandTop ? 20 : 12,
          paddingBottom: s.bandBottom ? 20 : 12,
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
