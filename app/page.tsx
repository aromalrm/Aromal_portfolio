import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/sections/Hero";
import { TechStack } from "@/components/sections/TechStack";
import { Projects } from "@/components/sections/Projects";
import { Bookshelf } from "@/components/sections/Bookshelf";
import { Quote } from "@/components/sections/Quote";
import { SideTiles } from "@/components/ui/SideTiles";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Animated tiles in the side margins, behind the centre column. */}
      <SideTiles />
      <div className="relative z-10">
        <main>
          <Hero />
          <TechStack />
          <Projects />
          <Bookshelf />
          <Quote />
        </main>
        <Footer />
      </div>
    </div>
  );
}
