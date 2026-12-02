import type { Book } from "@/lib/books";
import { BOOK_HEIGHT_CLASS } from "@/components/sections/BookSpine";

const SANS = "var(--font-inter), Inter, system-ui, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

/** Cover width ÷ cover height. Matches the SVG viewBox. */
export const COVER_RATIO = 210 / 340;

type CoverStyle = {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  author: string;
  lines: string[];
  serif?: boolean;
  topBand?: number;
  bottomBand?: number;
  /** Bar color. Falls back to the accent. */
  band?: string;
  leftBar?: number;
  motif?: "rings" | "diamond";
};

const COVERS: Record<string, CoverStyle> = {
  "psycho-cybernetics": {
    bg: "#f3ead7",
    ink: "#1a1a1a",
    muted: "#5c5346",
    accent: "#b42318",
    author: "Maxwell Maltz",
    lines: ["Psycho-", "Cybernetics"],
    serif: true,
    topBand: 16,
    bottomBand: 16,
    band: "#1a1a1a",
    motif: "rings",
  },
  "mans-search-for-meaning": {
    bg: "#e7c56a",
    ink: "#1d140c",
    muted: "#3d2912",
    accent: "#6e3418",
    author: "Viktor E. Frankl",
    lines: ["Man's Search", "for Meaning"],
    serif: true,
    leftBar: 14,
  },
  "deep-work": {
    bg: "#0e2244",
    ink: "#f4f7fb",
    muted: "#9fd0ea",
    accent: "#9fd0ea",
    author: "Cal Newport",
    lines: ["Deep Work"],
    motif: "diamond",
  },
  "never-split-the-difference": {
    bg: "#101010",
    ink: "#f7f7f5",
    muted: "#f5c518",
    accent: "#f5c518",
    author: "Chris Voss",
    lines: ["Never Split", "the Difference"],
    topBand: 18,
    bottomBand: 18,
  },
  "daily-stoic": {
    bg: "#1a1612",
    ink: "#f4e7c8",
    muted: "#c6a15b",
    accent: "#c6a15b",
    author: "Ryan Holiday",
    lines: ["The Daily", "Stoic"],
    serif: true,
    topBand: 8,
    bottomBand: 8,
  },
  "subtle-art": {
    bg: "#ff4e1a",
    ink: "#141414",
    muted: "#1a1a1a",
    accent: "#141414",
    author: "Mark Manson",
    lines: ["The Subtle Art", "of Not Giving", "a Fuck"],
  },
  "almanack-of-naval-ravikant": {
    bg: "#f6f0e4",
    ink: "#1c1a17",
    muted: "#5c5346",
    accent: "#1c1a17",
    author: "Eric Jorgenson",
    lines: ["The Almanack", "of Naval", "Ravikant"],
    serif: true,
    motif: "diamond",
  },
  "how-to-win-friends": {
    bg: "#f0c400",
    ink: "#1a1a1a",
    muted: "#fff6f6",
    accent: "#c8102e",
    author: "Dale Carnegie",
    lines: ["How to Win", "Friends and", "Influence", "People"],
    topBand: 46,
  },
  "atomic-habits": {
    bg: "#ffffff",
    ink: "#161616",
    muted: "#5c5348",
    accent: "#ff5a1f",
    author: "James Clear",
    lines: ["Atomic", "Habits"],
    bottomBand: 16,
    motif: "rings",
  },
  "way-of-the-superior-man": {
    bg: "#120d0e",
    ink: "#f6efe2",
    muted: "#e7c9a4",
    accent: "#8e1d2c",
    author: "David Deida",
    lines: ["The Way of", "the Superior", "Man"],
    serif: true,
    leftBar: 12,
  },
};

function Motif({
  kind,
  accent,
  y,
}: {
  kind: "rings" | "diamond";
  accent: string;
  y: number;
}) {
  if (kind === "diamond") {
    return (
      <path
        d={`M105 ${y - 16} L122 ${y} L105 ${y + 16} L88 ${y} Z`}
        fill="none"
        stroke={accent}
        strokeWidth="1.6"
      />
    );
  }
  return (
    <g fill="none" stroke={accent} strokeWidth="3" transform={`translate(105 ${y})`}>
      <circle r="22" />
      <circle r="11" />
      <circle r="3.2" fill={accent} stroke="none" />
    </g>
  );
}

export function BookCover({ book }: { book: Book }) {
  const style = COVERS[book.id] ?? COVERS["psycho-cybernetics"];
  const textX = 22 + (style.leftBar ?? 0);
  const available = 210 - textX - 16;
  const longest = Math.max(...style.lines.map((line) => line.length));
  const size = Math.max(18, Math.min(36, Math.floor(available / (longest * 0.58))));
  const lineGap = size + 6;
  const topLimit = (style.topBand ?? 0) + 48;
  const bottomLimit = 300 - (style.bottomBand ?? 0) - (style.motif ? 36 : 0);
  const block = style.lines.length * lineGap;
  const titleStart = topLimit + Math.max(0, (bottomLimit - topLimit - block) / 2) + size;
  const band = style.band ?? style.accent;
  const hinge = `${book.id}-hinge`;

  return (
    <svg
      viewBox="0 0 210 340"
      className={`block w-full select-none ${BOOK_HEIGHT_CLASS}`}
      aria-hidden="true"
      data-cover={book.id}
    >
      <defs>
        <linearGradient id={hinge} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000000" stopOpacity="0.32" />
          <stop offset="0.16" stopColor="#000000" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="210" height="340" fill={style.bg} />
      {style.topBand ? (
        <rect width="210" height={style.topBand} fill={band} />
      ) : null}
      {style.bottomBand ? (
        <rect
          y={340 - style.bottomBand}
          width="210"
          height={style.bottomBand}
          fill={band}
        />
      ) : null}
      {style.leftBar ? (
        <rect width={style.leftBar} height="340" fill={style.accent} />
      ) : null}
      <text
        x={textX}
        y={style.topBand && style.topBand > 20 ? style.topBand * 0.62 : 58}
        fill={style.topBand && style.topBand > 20 ? "#fff6f6" : style.muted}
        fontSize="12"
        fontWeight="650"
        letterSpacing="1.4"
        style={{ fontFamily: SANS }}
      >
        {style.author.toUpperCase()}
      </text>
      {style.lines.map((line, index) => (
        <text
          key={line}
          x={textX}
          y={titleStart + index * (size + 8)}
          fill={style.ink}
          fontSize={size}
          fontWeight="700"
          style={{ fontFamily: style.serif ? SERIF : SANS }}
        >
          {line}
        </text>
      ))}
      {style.motif ? (
        <Motif kind={style.motif} accent={style.accent} y={292} />
      ) : null}
      <rect width="210" height="340" fill={`url(#${hinge})`} />
    </svg>
  );
}
