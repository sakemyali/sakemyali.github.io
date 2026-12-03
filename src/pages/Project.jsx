import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Plan, Glitch, GlitchBox, EvalBar, Footer, MorphLink, useMorph } from "../ui";
import { Figure } from "../figures/index.jsx";
import { reducedMotion } from "../lib/pixel.js";
import { projects } from "../data";
import Block from "./project/Blocks";
import NotFound from "./NotFound";

const wrap = "mx-auto w-full max-w-[1440px] px-5 md:px-20";

const num = (i) => String(i + 1).padStart(2, "0");

const sentence = (text) => text.charAt(0) + text.slice(1).toLowerCase();

function Contents({ sections, active }) {
  const jump = (id) => (event) => {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    history.replaceState(history.state, "", `#${id}`);
  };
  return (
    <nav aria-label="On this page" className="lg:sticky lg:top-24">
      <div data-field-clear className="label mb-4 text-[12px] text-ink-faint">Contents</div>
      <ol data-field-clear className="space-y-2">
        {sections.map((section, i) => {
          const on = section.id === active;
          return (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                onClick={jump(section.id)}
                aria-current={on ? "location" : undefined}
                className={`flex items-center gap-3 text-[13px] ${on ? "text-ink" : "text-ink-soft hover:text-ink"}`}
              >
                <span className={`inline-block size-[7px] ${on ? "bg-accent" : "bg-line"}`} aria-hidden="true" />
                <span className="w-6 font-mono text-[12px]">{num(i)}</span>
                <span>{section.title}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Meta({ project }) {
  const cells = [
    ["Author", sentence(project.authorship)],
    ["Written in", project.langs.join(", ")],
    ["Tests", project.testsDetail ?? project.tests],
    ["Size", project.size],
  ];
  return (
    <dl data-field-clear className="grid grid-cols-2 gap-x-4 gap-y-6 border-t-2 border-ink pt-4 md:grid-cols-5">
      {cells.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="label text-[12px] text-ink-faint">{label}</dt>
          <dd className="mt-2 break-words text-[14px] text-ink">{value}</dd>
        </div>
      ))}
      <div>
        <dt className="label text-[12px] text-ink-faint">Source</dt>
        <dd className="mt-2 text-[14px] text-ink">
          {project.source ? (
            <a href={project.source} target="_blank" rel="noreferrer" className="hover:underline">
              GitHub ↗
            </a>
          ) : (
            "Private"
          )}
        </dd>
      </div>
    </dl>
  );
}

function useActiveSection(sections) {
  const [active, setActive] = useState(sections[0]?.id);
  useEffect(() => {
    const seen = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => seen.set(entry.target.id, entry.isIntersecting));
        const first = sections.find((section) => seen.get(section.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    sections.forEach((section) => {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [sections]);
  return active;
}

export default function Project() {
  const { slug } = useParams();
  const index = projects.findIndex((project) => project.slug === slug);
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];
  const active = useActiveSection(project?.sections ?? []);
  const own = useMorph(`project-${slug}`);
  const ahead = useMorph(`project-${next.slug}`);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    if (project) document.title = `${project.title} · Moulay Ali`;
  }, [project]);

  if (!project) return <NotFound />;

  return (
    <>
      <EvalBar />
      <article style={own.box}>
        <div className={wrap}>
          <div className="label flex justify-between pt-8 text-[12px] text-ink-soft">
            <MorphLink to="/" morph={`project-${project.slug}`} data-field-clear className="hover:text-ink">
              ← Work
            </MorphLink>
            <span data-field-clear className="text-ink-faint">
              {project.no} / {String(projects.length).padStart(2, "0")}
            </span>
          </div>

          <Plan name="title" as="header" carry className="mt-12">
            <div data-field-clear className="label text-[12px] text-ink-faint">{project.slug}</div>
            <h1 style={own.title} data-field-clear className="mt-3 text-[44px] leading-[1.05] tracking-[-0.02em] break-words text-ink md:text-[88px]">
              <Glitch>{project.title}</Glitch>
            </h1>
          </Plan>
          <Plan name="statement" className="mt-6 max-w-[620px]">
            <p data-field-clear className="text-[18px] leading-snug text-ink">{project.statement}</p>
          </Plan>
          <Plan name="meta" className="mt-10">
            <Meta project={project} />
          </Plan>
        </div>

        <div className={`${wrap} mt-10`}>
          <Plan name="figure" carry style={own.figure} className="min-w-0 max-w-full overflow-x-auto">
            <Figure slug={project.slug} size="hero" />
          </Plan>
        </div>

        <div className={`${wrap} mt-20 grid grid-cols-1 gap-12 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16`}>
          <Plan name="contents" as="aside" className="min-w-0">
            <Contents sections={project.sections} active={active} />
          </Plan>

          <div className="min-w-0 max-w-[720px] space-y-24">
            {project.sections.map((section, i) => (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <Plan name={`${section.id}/title`}>
                  <h2 data-field-clear className="flex items-baseline gap-3 text-[26px] text-ink">
                    <span className="inline-flex items-center gap-2 self-center font-mono text-[12px] text-ink-soft">
                      <span className="inline-block size-[6px] shrink-0 bg-accent" aria-hidden="true" />
                      {num(i)}
                    </span>
                    <span className="sr-only">. </span>
                    {section.title}
                  </h2>
                </Plan>
                <div className="mt-6 space-y-6">
                  {section.blocks.map((block, j) => (
                    <Plan key={j} name={`${section.id}/${block.type}`}>
                      <Block block={block} source={project.source} />
                    </Plan>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        <div className={`${wrap} mt-32`}>
          <Plan name="next">
            <MorphLink to={`/project/${next.slug}`} morph={`project-${next.slug}`} style={ahead.box} className="group grid grid-cols-1 items-center gap-8 border-y-2 border-ink py-8 md:grid-cols-[minmax(0,1fr)_238px]">
              <div data-field-clear>
                <div className="label text-[12px] text-ink-faint">
                  Next · {next.no} / {String(projects.length).padStart(2, "0")}
                </div>
                <div style={ahead.title} className="mt-4 text-[32px] leading-tight break-words text-ink md:text-[44px]">
                  <Glitch>{next.title}</Glitch> <span aria-hidden="true">→</span>
                </div>
                <div className="label mt-2 text-[12px] text-ink-faint">{next.slug}</div>
              </div>
              <div style={ahead.figure} className="min-w-0">
                <GlitchBox className="h-[126px] w-full min-w-0 overflow-hidden">
                  <Figure slug={next.slug} size="row" />
                </GlitchBox>
              </div>
            </MorphLink>
          </Plan>
        </div>
      </article>
      <Footer />
    </>
  );
}
