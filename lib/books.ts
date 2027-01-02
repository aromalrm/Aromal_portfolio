// ─────────────────────────────────────────────────────────────────────────────
// BOOKSHELF — shelf order, left to right.
//
// cover:     front cover image in public/images/books (460px tall WebP)
// coverWidth: cover width in px at the shelf height (BOOK_HEIGHT) (keeps its ratio)
// spine:     how the spine is drawn; colors are sampled from the cover so the
//            spine and cover match when the book turns
// ─────────────────────────────────────────────────────────────────────────────

export type SpineStyle = {
  width: number; // spine thickness in px
  bg: string;
  title: string; // title text color
  author: string; // author text color
  font: "sans" | "serif";
  weight?: number;
  italic?: boolean;
  uppercase?: boolean;
  bandTop?: string; // optional colored band at the top
  bandBottom?: string; // optional colored band at the bottom
};

export type Book = {
  id: string;
  title: string;
  spineTitle?: string; // shorter title for the spine, if the full one won't fit
  author: string;
  alt: string;
  cover: string;
  coverWidth: number;
  spine: SpineStyle;
};

export const BOOK_HEIGHT = 260;

export const BOOKS: Book[] = [
  {
    id: "psycho-cybernetics",
    title: "Psycho-Cybernetics",
    author: "Maxwell Maltz",
    alt: "Psycho-Cybernetics by Maxwell Maltz",
    cover: "/images/books/psycho-cybernetics.webp",
    coverWidth: 174,
    spine: {
      width: 33,
      bg: "#f3f4f5",
      title: "#e91c25",
      author: "#1f1f1f",
      font: "sans",
      weight: 800,
      uppercase: true,
      bandBottom: "#e91c25",
    },
  },
  {
    id: "mans-search-for-meaning",
    title: "Man's Search for Meaning",
    author: "Viktor E. Frankl",
    alt: "Man's Search for Meaning by Viktor E. Frankl",
    cover: "/images/books/mans-search-for-meaning.webp",
    coverWidth: 169,
    spine: {
      width: 26,
      bg: "#b37450",
      title: "#fbf3ec",
      author: "#1b1410",
      font: "serif",
      weight: 700,
      uppercase: true,
    },
  },
  {
    id: "deep-work",
    title: "Deep Work",
    author: "Cal Newport",
    alt: "Deep Work by Cal Newport",
    cover: "/images/books/deep-work.webp",
    coverWidth: 173,
    spine: {
      width: 35,
      bg: "#f2b634",
      title: "#1d1c1b",
      author: "#1d1c1b",
      font: "sans",
      weight: 900,
      uppercase: true,
    },
  },
  {
    id: "never-split-the-difference",
    title: "Never Split the Difference",
    author: "Chris Voss",
    alt: "Never Split the Difference by Chris Voss",
    cover: "/images/books/never-split-the-difference.webp",
    coverWidth: 171,
    spine: {
      width: 35,
      bg: "#f7c82a",
      title: "#151515",
      author: "#151515",
      font: "sans",
      weight: 900,
      uppercase: true,
      bandBottom: "#ba3e26",
    },
  },
  {
    id: "daily-stoic",
    title: "The Daily Stoic",
    author: "Ryan Holiday",
    alt: "The Daily Stoic by Ryan Holiday and Stephen Hanselman",
    cover: "/images/books/daily-stoic.webp",
    coverWidth: 173,
    spine: {
      width: 40,
      bg: "#f3ebcf",
      title: "#3d2c1c",
      author: "#7c6648",
      font: "sans",
      weight: 600,
      uppercase: true,
      bandTop: "#ad9372",
      bandBottom: "#ad9372",
    },
  },
  {
    id: "subtle-art",
    title: "The Subtle Art of Not Giving a Fuck",
    spineTitle: "The Subtle Art",
    author: "Mark Manson",
    alt: "The Subtle Art of Not Giving a Fuck by Mark Manson",
    cover: "/images/books/subtle-art.webp",
    coverWidth: 174,
    spine: {
      width: 31,
      bg: "#fc4f00",
      title: "#1a1a1a",
      author: "#1a1a1a",
      font: "sans",
      weight: 900,
      uppercase: true,
    },
  },
  {
    id: "almanack-of-naval-ravikant",
    title: "The Almanack of Naval Ravikant",
    spineTitle: "The Almanack of Naval",
    author: "Eric Jorgenson",
    alt: "The Almanack of Naval Ravikant by Eric Jorgenson",
    cover: "/images/books/almanack-of-naval-ravikant.webp",
    coverWidth: 168,
    spine: {
      width: 28,
      bg: "#fafafa",
      title: "#222222",
      author: "#8a8a8a",
      font: "sans",
      weight: 500,
      uppercase: true,
    },
  },
  {
    id: "how-to-win-friends",
    title: "How to Win Friends and Influence People",
    spineTitle: "How to Win Friends",
    author: "Dale Carnegie",
    alt: "How to Win Friends and Influence People by Dale Carnegie",
    cover: "/images/books/how-to-win-friends.webp",
    coverWidth: 167,
    spine: {
      width: 35,
      bg: "#ee0530",
      title: "#ffffff",
      author: "#ffd24a",
      font: "serif",
      italic: true,
    },
  },
  {
    id: "atomic-habits",
    title: "Atomic Habits",
    author: "James Clear",
    alt: "Atomic Habits by James Clear",
    cover: "/images/books/atomic-habits.webp",
    coverWidth: 173,
    spine: {
      width: 33,
      bg: "#f5f3eb",
      title: "#b88f5c",
      author: "#161616",
      font: "sans",
      weight: 800,
    },
  },
  {
    id: "way-of-the-superior-man",
    title: "The Way of the Superior Man",
    author: "David Deida",
    alt: "The Way of the Superior Man by David Deida",
    cover: "/images/books/way-of-the-superior-man.webp",
    coverWidth: 180,
    spine: {
      width: 28,
      bg: "#b07734",
      title: "#2a1a0b",
      author: "#2a1a0b",
      font: "serif",
      weight: 700,
      uppercase: true,
    },
  },
  {
    id: "zero-to-one",
    title: "Zero to One",
    author: "Peter Thiel",
    alt: "Zero to One by Peter Thiel with Blake Masters",
    cover: "/images/books/zero-to-one.webp",
    coverWidth: 173,
    spine: {
      width: 27,
      bg: "#6c90b4",
      title: "#0b0b10",
      author: "#f4f6f9",
      font: "serif",
      weight: 600,
      uppercase: true,
    },
  },
  {
    id: "sapiens",
    title: "Sapiens",
    author: "Yuval Noah Harari",
    alt: "Sapiens: A Brief History of Humankind by Yuval Noah Harari",
    cover: "/images/books/sapiens.webp",
    coverWidth: 170,
    spine: {
      width: 38,
      bg: "#fbfbf3",
      title: "#d8001f",
      author: "#1f1f1f",
      font: "serif",
      weight: 700,
    },
  },
  {
    id: "psychology-of-money",
    title: "The Psychology of Money",
    author: "Morgan Housel",
    alt: "The Psychology of Money by Morgan Housel",
    cover: "/images/books/psychology-of-money.webp",
    coverWidth: 166,
    spine: {
      width: 29,
      bg: "#fafafa",
      title: "#111111",
      author: "#709880",
      font: "serif",
      weight: 700,
    },
  },
  {
    id: "meditations",
    title: "Meditations",
    author: "Marcus Aurelius",
    alt: "Meditations by Marcus Aurelius, translated by Gregory Hays",
    cover: "/images/books/meditations.webp",
    coverWidth: 169,
    spine: {
      width: 30,
      bg: "#050505",
      title: "#f5f5f5",
      author: "#c83028",
      font: "serif",
      weight: 500,
      uppercase: true,
    },
  },
  {
    id: "the-alchemist",
    title: "The Alchemist",
    author: "Paulo Coelho",
    alt: "The Alchemist by Paulo Coelho",
    cover: "/images/books/the-alchemist.webp",
    coverWidth: 172,
    spine: {
      width: 25,
      bg: "#e43c24",
      title: "#ece8b8",
      author: "#2a0a04",
      font: "sans",
      weight: 700,
    },
  },
  {
    id: "to-kill-a-mockingbird",
    title: "To Kill a Mockingbird",
    author: "Harper Lee",
    alt: "To Kill a Mockingbird by Harper Lee",
    cover: "/images/books/to-kill-a-mockingbird.webp",
    coverWidth: 161,
    spine: {
      width: 32,
      bg: "#f0f0e2",
      title: "#181818",
      author: "#181818",
      font: "serif",
      weight: 600,
    },
  },
];
