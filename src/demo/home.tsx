import { ChatSection } from "./chat-section";
import type { Color } from "./color";
import { Faq } from "./faq";
import type { Pick } from "./gallery";
import { GallerySection } from "./gallery-section";
import { Hero } from "./hero";
import { MadeBy } from "./made-by";
import { MoodSection } from "./mood-section";
import { Footer, Nav } from "./nav";

type HomeProps = { last: Pick | null; chosen: Pick; color: Color; onOpen: (pick: Pick) => void };

export function Home({ last, chosen, color, onOpen }: HomeProps) {
  return (
    <div className="page">
      <Nav />
      <main>
        <Hero onOpen={onOpen} />
        <GallerySection last={last} onOpen={onOpen} />
        <ChatSection />
        <MoodSection pick={chosen} color={color} />
        <Faq />
        <MadeBy />
      </main>
      <Footer />
    </div>
  );
}
