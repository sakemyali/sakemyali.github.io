import { useEffect, useState } from "react";
import { Plan, Notch, Footer } from "../ui/index.js";
import { Figure } from "../figures/index.jsx";
import Hero from "./home/Hero.jsx";
import Work from "./home/Work.jsx";
import Experience from "./home/Experience.jsx";
import Education from "./home/Education.jsx";
import WritingPreview from "./home/WritingPreview.jsx";
import PushSwapOverlay from "./home/PushSwapOverlay.jsx";

let homeShown = false;

export default function Home() {
  const [playing, setPlaying] = useState(false);
  const [again] = useState(() => homeShown);
  useEffect(() => {
    homeShown = true;
  }, []);

  return (
    <div className="[&_.label]:text-xs">
      <Hero />

      <Plan name="Work" as="section" id="work" data-grid-zone="work" carry={again} className="wrap mt-32 scroll-mt-24">
        <Work still={again} />
      </Plan>

      <Plan name="Experience" as="section" id="experience" data-grid-zone="experience" className="wrap mt-32 scroll-mt-24">
        <Experience />
      </Plan>

      <Plan name="Education" as="section" data-grid-zone="education" className="wrap mt-32">
        <Education />
      </Plan>

      <Plan name="Writing" as="section" data-grid-zone="writing" className="wrap mt-32">
        <WritingPreview />
      </Plan>

      <div data-grid-zone="contact" className="mt-32">
        <Footer>
          <div className="mt-12">
            <Figure slug="stack" size="card" />
          </div>
          <div className="mt-8 flex justify-center">
            <Notch onClick={() => setPlaying(true)}>play push_swap</Notch>
          </div>
        </Footer>
      </div>

      <PushSwapOverlay open={playing} onClose={() => setPlaying(false)} />
    </div>
  );
}
