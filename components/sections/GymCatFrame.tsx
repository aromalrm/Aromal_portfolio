import Image from "next/image";

// Pixel art on a 207×43 grid, stored at 4× (828×172). It is shown at an exact
// 3× (621px) where there is room, with nearest-neighbour scaling, so every
// pixel stays a sharp square instead of being smoothed.
export function GymCatFrame() {
  return (
    <section aria-label="GymCat" className="flex justify-center bg-transparent px-5 pb-14 pt-0">
      <Image
        src="/images/gymcat-frame.png"
        alt="GymCat"
        width={828}
        height={172}
        unoptimized
        className="h-auto w-full max-w-[621px] bg-transparent [image-rendering:pixelated]"
      />
    </section>
  );
}
