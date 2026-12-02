"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
} from "framer-motion";
import { BookCover, COVER_RATIO } from "@/components/sections/BookCover";
import { BOOK_HEIGHT_CLASS, BookSpine } from "@/components/sections/BookSpine";
import { BOOKS, type Book } from "@/lib/books";

/** Share of the spine height a hover or keyboard focus slides the book up. */
const HOVER_RATIO = 0.26;
/** Share of the spine height a drag can pull before it resists. */
const MAX_RATIO = 0.4;
const RUBBER = 0.16;
/** Movement past this, in px, is a pull rather than a click. */
const DRAG_SLOP = 8;

type Drag = {
  pointerId: number;
  pointerType: string;
  startClientX: number;
  startClientY: number;
  startLift: number;
  height: number;
  claimed: boolean;
};

/**
 * Room above the row so a pulled spine stays inside the horizontal
 * scroller. Matches the tallest drag, plus a few pixels of headroom.
 */
const SHELF_ROOM = "calc(clamp(172px, 40vw, 312px) * 0.4 + 10px)";

const OPEN_SPRING = { type: "spring" as const, stiffness: 340, damping: 32, mass: 0.78 };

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
  const hovered = useRef(false);
  const focused = useRef(false);
  const suppressClick = useRef(false);
  const syncRef = useRef<(event: PointerEvent) => void>(() => {});
  const [grabbing, setGrabbing] = useState(false);
  const [coverPx, setCoverPx] = useState(0);

  useLayoutEffect(() => {
    const button = buttonRef.current;
    if (!button) return;
    const measure = () => {
      const spine = button.querySelector("svg");
      const height = spine?.getBoundingClientRect().height ?? 0;
      if (height > 0) setCoverPx(Math.round(height * COVER_RATIO));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(button);
    return () => observer.disconnect();
  }, []);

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

  useEffect(() => {
    if (!open) return;
    const button = buttonRef.current;
    if (!button) return;
    const timer = window.setTimeout(() => {
      button.scrollIntoView({
        inline: "nearest",
        block: "nearest",
        behavior: reduce ? "auto" : "smooth",
      });
    }, reduce ? 0 : 460);
    return () => window.clearTimeout(timer);
  }, [open, reduce]);

  function spineHeight() {
    const spine = buttonRef.current?.querySelector("svg");
    return spine?.getBoundingClientRect().height ?? 280;
  }

  function hoverLift() {
    return spineHeight() * HOVER_RATIO;
  }

  function springTo(lift: number) {
    anim.current?.stop();
    const target = -Math.max(0, lift);
    if (reduce) {
      y.set(target);
      return;
    }
    anim.current = animate(y, target, {
      type: "spring",
      stiffness: 420,
      damping: 34,
      mass: 0.7,
    });
  }

  function restingLift() {
    return hovered.current || focused.current ? hoverLift() : 0;
  }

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
    <li className={`relative shrink-0 ${open ? "z-20" : "hover:z-10 focus-within:z-10"}`}>
      <button
        ref={buttonRef}
        type="button"
        data-book-id={book.id}
        data-open={open ? "true" : "false"}
        aria-label={book.alt}
        aria-expanded={open}
        className={`relative flex items-end border-0 bg-transparent p-0 touch-pan-x select-none ${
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
            height: spineHeight(),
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
          const max = d.height * MAX_RATIO;
          const raw = d.startLift + dy;
          const lift =
            raw <= max
              ? Math.max(0, raw)
              : Math.min(max + 8, max + (raw - max) * RUBBER);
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
          if (visible && !drag.current?.claimed) springTo(hoverLift());
        }}
        onBlur={() => {
          focused.current = false;
          if (!drag.current?.claimed) springTo(hovered.current ? hoverLift() : 0);
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        <motion.span className="flex items-end will-change-transform" style={{ y }}>
          <BookSpine book={book} />
          <motion.div
            className={`min-w-0 shrink-0 overflow-hidden ${BOOK_HEIGHT_CLASS}`}
            initial={false}
            animate={{ width: open ? coverPx : 0 }}
            transition={reduce ? { duration: 0 } : OPEN_SPRING}
          >
            <div className="h-full origin-left" style={{ width: coverPx, perspective: 900 }}>
              <motion.div
                className="h-full w-full origin-left"
                initial={false}
                animate={{ rotateY: open ? 0 : -86 }}
                transition={reduce ? { duration: 0 } : OPEN_SPRING}
                style={{ transformStyle: "preserve-3d" }}
              >
                <BookCover book={book} />
              </motion.div>
            </div>
          </motion.div>
        </motion.span>
      </button>
    </li>
  );
}

export function Bookshelf() {
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!openId) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenId(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId]);

  return (
    <section
      id="bookshelf"
      aria-labelledby="bookshelf-heading"
      className="bg-[#09090b] px-5 pb-12 pt-8"
    >
      <div className="mx-auto w-full max-w-[560px]">
        <h2
          id="bookshelf-heading"
          className="text-[18px] font-semibold tracking-tight text-white"
        >
          My bookshelf
        </h2>

        <div className="overflow-x-auto" style={{ paddingTop: SHELF_ROOM }}>
          <ul className="flex w-max items-end gap-[6px]">
            {BOOKS.map((book) => (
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
