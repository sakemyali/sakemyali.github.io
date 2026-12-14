import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { Plan, EvalBar, Footer, useMorph } from "../ui";
import { Figure } from "../figures/index.jsx";
import { projects } from "../data";
import { WRAP } from "./shared/layout.js";
import BackBar from "./shared/BackBar.jsx";
import Header from "./project/Header.jsx";
import Contents from "./project/Contents.jsx";
import Section from "./project/Section.jsx";
import NextProject from "./project/NextProject.jsx";
import useActiveSection from "./project/useActiveSection.js";
import NotFound from "./NotFound";

export default function Project() {
  const { slug } = useParams();
  const index = projects.findIndex((project) => project.slug === slug);
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];
  const active = useActiveSection(project?.sections ?? []);
  const own = useMorph(`project-${slug}`);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    if (project) document.title = `${project.title} · Ali Sakurai El Idrissi`;
  }, [project]);

  if (!project) return <NotFound />;

  return (
    <>
      <EvalBar />
      <article style={own.box} data-grid-zone={`project-${project.slug}`}>
        <div className={WRAP}>
          <BackBar to="/" morph={`project-${project.slug}`} label="Work" number={project.no} total={projects.length} />
          <Header project={project} morph={own} />
        </div>

        <div className={`${WRAP} mt-10`}>
          <Plan name="figure" carry style={own.figure} className="min-w-0 max-w-full overflow-x-auto">
            <Figure slug={project.slug} size="hero" />
          </Plan>
        </div>

        <div className={`${WRAP} mt-20 grid grid-cols-1 gap-12 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16`}>
          <Plan name="contents" as="aside" className="min-w-0">
            <Contents sections={project.sections} active={active} />
          </Plan>

          <div className="min-w-0 max-w-[720px] space-y-24">
            {project.sections.map((section, sectionIndex) => (
              <Section key={section.id} section={section} index={sectionIndex} source={project.source} />
            ))}
          </div>
        </div>

        <div className={`${WRAP} mt-32`}>
          <NextProject next={next} total={projects.length} />
        </div>
      </article>
      <div data-grid-zone="contact">
        <Footer />
      </div>
    </>
  );
}
