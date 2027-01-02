import { TechPills } from "@/components/ui/TechPills";

export function TechStack() {
  return (
    <section className="py-10 sm:py-12" aria-labelledby="techstack-heading">
      <div className="mx-auto w-full max-w-[608px] px-6">
        <h2
          id="techstack-heading"
          className="mb-5 font-mono text-[13px] uppercase tracking-[0.12em] text-muted-foreground"
        >
          Tech stack
        </h2>

        <TechPills />
      </div>
    </section>
  );
}
