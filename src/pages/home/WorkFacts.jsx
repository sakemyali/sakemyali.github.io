import { MorphLink } from "../../ui/index.js";

function Languages({ langs }) {
  return (
    <span className="flex flex-wrap gap-1">
      {langs.map((lang) => (
        <span key={lang} className="notch notch-sm inline-flex h-6 items-center bg-pale px-2 font-mono text-xs text-ink-soft">
          {lang}
        </span>
      ))}
    </span>
  );
}

function testsLabel(tests) {
  if (tests === "—") return "No tests";
  return `Tests: ${tests}`;
}

function SourceLink({ source }) {
  if (!source) {
    return (
      <span className="label text-ink-faint">
        <span className="mr-1 inline-block h-1.5 w-1.5 bg-accent" />
        Private
      </span>
    );
  }
  return (
    <a href={source} target="_blank" rel="noreferrer" className="text-sm text-ink underline-offset-4 hover:underline">
      GitHub ↗
    </a>
  );
}

export default function WorkFacts({ project, page, morphKey }) {
  return (
    <div data-field-clear="" className="flex flex-col gap-3">
      <p className="text-sm text-ink-soft">{project.what}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Languages langs={project.langs} />
        <span className="font-mono text-sm text-ink">{testsLabel(project.tests)}</span>
        <SourceLink source={project.source} />
        <MorphLink
          to={page}
          morph={morphKey}
          aria-label={`Read about ${project.name}`}
          className="text-sm text-ink underline underline-offset-4 hover:decoration-accent hover:decoration-2"
        >
          Read →
        </MorphLink>
      </div>
    </div>
  );
}
