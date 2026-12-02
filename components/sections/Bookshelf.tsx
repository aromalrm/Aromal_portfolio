"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
} from "framer-motion";
import { BOOK_HEIGHT_CLASS, BookSpine } from "@/components/sections/BookSpine";
import { BOOKS, type Book } from "@/lib/books";

/** How far a hover or keyboard focus rises. A short step, not a jump. */
const HOVER_LIFT = 12;
/** Furthest a drag can pull before it resists. Still only a little above the row. */
const MAX_LIFT = 18;
const RUBBER = 0.16;
/** Movement past this, in px, is a pull rather than a click. */
const DRAG_SLOP = 8;
/** Clear space kept on both sides of the row, so the last spine cannot meet the window edge. */
const SIDE_INSET = 56;

/** Real front covers, cropped to the cover. Width divided by height. */
const COVERS: Record<string, { src: string; ratio: number }> = {
  "psycho-cybernetics": { src: "/images/covers/psycho-cybernetics.jpg", ratio: 0.6082 },
  "mans-search-for-meaning": { src: "/images/covers/mans-search.jpg", ratio: 0.6684 },
  "deep-work": { src: "/images/covers/deep-work.jpg", ratio: 0.8574 },
  "never-split-the-difference": { src: "/images/covers/never-split.jpg", ratio: 1.4286 },
  "daily-stoic": { src: "/images/covers/daily-stoic.jpg", ratio: 0.5862 },
  "subtle-art": { src: "/images/covers/subtle-art.jpg", ratio: 0.6682 },
  "almanack-of-naval-ravikant": { src: "/images/covers/naval.jpg", ratio: 0.584 },
  "how-to-win-friends": { src: "/images/covers/win-friends.jpg", ratio: 0.6436 },
  "atomic-habits": { src: "/images/covers/atomic-habits.jpg", ratio: 0.6723 },
  "way-of-the-superior-man": { src: "/images/covers/superior-man.jpg", ratio: 0.8142 },
};

type Drag = {
  pointerId: number;
  pointerType: string;
  startClientX: number;
  startClientY: number;
  startLift: number;
  claimed: boolean;
};

const SPRING = { type: "spring" as const, stiffness: 420, damping: 34, mass: 0.7 };

function PullableBook({
  book,
  open,
  onToggle,
}: {
  book: Book;
  open: boolean;
  onToggle: () => void;
}) {
  const reduce = useReducedMotion() === true;
  const y = useMotionValue(0);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<Drag | null>(null);
  const cover = COVERS[book.id];
  const [coverWidth, setCoverWidth] = useState(0);
  const hovered = useRef(false);
  const focused = useRef(false);
  const suppressClick = useRef(false);
  const syncRef = useRef<(event: PointerEvent) => void>(() => {});
  const springRef = useRef<(lift: number) => void>(() => {});
  const [grabbing, setGrabbing] = useState(false);

  useEffect(() => {
    function onMove(event: PointerEvent) {
      syncRef.current(event);
    }
    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.body.style.cursor = "";
    };
  }, []);

  function springTo(lift: number) {
    anim.current?.stop();
    const target = -Math.max(0, Math.min(MAX_LIFT, lift));
    if (reduce) {
      y.set(target);
      return;
    }
    anim.current = animate(y, target, SPRING);
  }

  function restingLift() {
    return hovered.current || focused.current || open ? HOVER_LIFT : 0;
  }

  springRef.current = springTo;

  useLayoutEffect(() => {
    const button = buttonRef.current;
    if (!button || !cover) return;
    const svg = button.querySelector("svg");
    if (!svg) return;
    const measure = () => {
      const height = svg.getBoundingClientRect().height;
      if (height > 0) setCoverWidth(Math.round(height * cover.ratio));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    return () => observer.disconnect();
  }, [cover]);

  useEffect(() => {
    if (drag.current?.claimed) return;
    springRef.current(open || hovered.current || focused.current ? HOVER_LIFT : 0);
  }, [open]);

  syncRef.current = (event: PointerEvent) => {
    if (event.pointerType === "touch" || drag.current?.claimed) return;
    const button = buttonRef.current;
    if (!button) return;
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const over = !!hit && button.contains(hit);
    if (over === hovered.current) return;
    hovered.current = over;
    springTo(restingLift());
  };

  function claim(e: React.PointerEvent<HTMLButtonElement>, d: Drag) {
    d.claimed = true;
    suppressClick.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    setGrabbing(true);
    document.body.style.cursor = "grabbing";
  }

  function endDrag(e: React.PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    setGrabbing(false);
    document.body.style.cursor = "";
    if (d.claimed && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (d.pointerType === "touch") {
      hovered.current = false;
    } else {
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      hovered.current = !!hit && e.currentTarget.contains(hit);
    }
    springTo(restingLift());
  }

  return (
    <motion.li
      layout
      className={`relative shrink-0 ${open ? "z-20" : "hover:z-10 focus-within:z-10"}`}
    >
      <button
        ref={buttonRef}
        type="button"
        data-book-id={book.id}
        data-open={open ? "true" : "false"}
        aria-label={book.alt}
        aria-expanded={open}
        className={`relative block border-0 bg-transparent p-0 touch-pan-x select-none ${
          grabbing ? "cursor-grabbing" : "cursor-grab"
        }`}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          suppressClick.current = false;
          anim.current?.stop();
          drag.current = {
            pointerId: e.pointerId,
            pointerType: e.pointerType,
            startClientX: e.clientX,
            startClientY: e.clientY,
            startLift: -y.get(),
            claimed: false,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.pointerId !== e.pointerId) return;
          const dx = e.clientX - d.startClientX;
          const dy = d.startClientY - e.clientY;
          if (!d.claimed) {
            if (Math.hypot(dx, dy) <= DRAG_SLOP) return;
            suppressClick.current = true;
            if (d.pointerType === "touch" && Math.abs(dx) > Math.abs(dy)) {
              drag.current = null;
              springTo(restingLift());
              return;
            }
            claim(e, d);
          }
          const raw = d.startLift + dy;
          const lift =
            raw <= MAX_LIFT
              ? Math.max(0, raw)
              : Math.min(MAX_LIFT + 4, MAX_LIFT + (raw - MAX_LIFT) * RUBBER);
          y.set(-lift);
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={(e) => {
          if (suppressClick.current) {
            e.preventDefault();
            return;
          }
          onToggle();
        }}
        onFocus={(e) => {
          const visible = e.currentTarget.matches(":focus-visible");
          focused.current = visible;
          if (visible && !drag.current?.claimed) springTo(HOVER_LIFT);
        }}
        onBlur={() => {
          focused.current = false;
          if (!drag.current?.claimed) springTo(hovered.current || open ? HOVER_LIFT : 0);
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        <motion.span className="flex items-end will-change-transform" style={{ y }}>
          <BookSpine book={book} />
          {cover ? (
            <motion.span
              className={`block overflow-hidden ${BOOK_HEIGHT_CLASS}`}
              initial={false}
              animate={{ width: open && coverWidth > 0 ? coverWidth : 0 }}
              transition={reduce ? { duration: 0 } : SPRING}
            >
              <Image
                src={cover.src}
                alt=""
                data-cover={book.id}
                draggable={false}
                width={Math.round(1000 * cover.ratio)}
                height={1000}
                className="h-full w-full select-none object-cover object-left"
                style={{ width: "100%", height: "100%" }}
              />
            </motion.span>
          ) : null}
        </motion.span>
      </button>
    </motion.li>
  );
}

type ShelfFit = { scale: number; width: number; height: number };

export function Bookshelf() {
  const rowRef = useRef<HTMLUListElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [fit, setFit] = useState<ShelfFit>({ scale: 1, width: 0, height: 0 });

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;

    const measure = () => {
      const width = row.scrollWidth;
      const height = row.offsetHeight;
      const available = Math.max(320, document.documentElement.clientWidth - SIDE_INSET * 2);
      const scale = width > available ? available / width : 1;
      setFit((current) => {
        if (
          current.width === width &&
          current.height === height &&
          Math.abs(current.scale - scale) < 0.004
        ) {
          return current;
        }
        return { scale, width, height };
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [openId]);

  useEffect(() => {
    if (!openId) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenId(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId]);

  const openBook = BOOKS.find((book) => book.id === openId) ?? null;
  const shelf = openBook
    ? [openBook, ...BOOKS.filter((book) => book.id !== openBook.id)]
    : BOOKS;

  return (
    <section
      id="bookshelf"
      aria-labelledby="bookshelf-heading"
      className="overflow-visible bg-[#09090b] px-5 pb-12 pt-8"
    >
      <div className="mx-auto w-full max-w-[560px]">
        <h2
          id="bookshelf-heading"
          className="text-[18px] font-semibold tracking-tight text-white"
        >
          My bookshelf
        </h2>
      </div>

      <div className="overflow-visible pt-4">
        <div
          className="mx-auto"
          style={
            fit.scale < 1
              ? {
                  width: Math.round(fit.width * fit.scale),
                  height: Math.round(fit.height * fit.scale),
                }
              : undefined
          }
        >
          <ul
            ref={rowRef}
            className={`flex w-max items-end gap-[6px] ${fit.scale < 1 ? "" : "mx-auto"}`}
            style={
              fit.scale < 1
                ? { transform: `scale(${fit.scale})`, transformOrigin: "left top" }
                : undefined
            }
          >
            {shelf.map((book) => (
              <PullableBook
                key={book.id}
                book={book}
                open={openId === book.id}
                onToggle={() =>
                  setOpenId((current) => (current === book.id ? null : book.id))
                }
              />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
