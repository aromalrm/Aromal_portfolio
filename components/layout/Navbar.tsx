import { ThemeToggle } from "@/components/ui/ThemeToggle";

/**
 * No navigation bar: the page starts at the profile photo, with only the
 * dark / light toggle pinned to the top right.
 */
export function Navbar() {
  return (
    <div className="fixed right-4 top-3 z-50 rounded-md bg-background/80 backdrop-blur-md">
      <ThemeToggle />
    </div>
  );
}
