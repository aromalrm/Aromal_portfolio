import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/sections/Hero";
import { Projects } from "@/components/sections/Projects";
import { Bookshelf } from "@/components/sections/Bookshelf";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <main>
        <Hero />
        <Projects />
        <Bookshelf />
      </main>
      <Footer />
    </div>
  );
}
