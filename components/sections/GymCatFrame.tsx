import Image from "next/image";

export function GymCatFrame() {
  return (
    <section aria-label="GymCat" className="flex justify-center bg-transparent px-5 pb-14 pt-0">
      <Image
        src="/images/gymcat-frame.png"
        alt="GymCat"
        width={1036}
        height={228}
        sizes="(min-width: 680px) 640px, 100vw"
        className="h-auto w-full max-w-[640px] bg-transparent"
      />
    </section>
  );
}
