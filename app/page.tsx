import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/sections/Hero";
import { TechStack } from "@/components/sections/TechStack";
import { Projects } from "@/components/sections/Projects";
import { Bookshelf } from "@/components/sections/Bookshelf";
import { Quote } from "@/components/sections/Quote";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <main>
        <Hero />
        <div className="divide-y divide-border">
          <TechStack />
          <Projects />
          <Bookshelf />
          <Quote />
        </div>
      </main>
      <Footer />
    </div>
  );
}
