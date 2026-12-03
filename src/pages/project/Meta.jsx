import { sentenceCase } from "../shared/format.js";

function metaCells(project) {
  return [
    ["Author", sentenceCase(project.authorship)],
    ["Written in", project.langs.join(", ")],
    ["Tests", project.testsDetail ?? project.tests],
    ["Size", project.size],
  ];
}

function MetaCell({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="label text-[12px] text-ink-faint">{label}</dt>
      <dd className="mt-2 break-words text-[14px] text-ink">{value}</dd>
    </div>
  );
}

function SourceValue({ source }) {
  if (!source) return "Private";
  return (
    <a href={source} target="_blank" rel="noreferrer" className="hover:underline">
      GitHub ↗
    </a>
  );
}

export default function Meta({ project }) {
  return (
    <dl data-field-clear className="grid grid-cols-2 gap-x-4 gap-y-6 border-t-2 border-ink pt-4 md:grid-cols-5">
      {metaCells(project).map(([label, value]) => (
        <MetaCell key={label} label={label} value={value} />
      ))}
      <div>
        <dt className="label text-[12px] text-ink-faint">Source</dt>
        <dd className="mt-2 text-[14px] text-ink">
          <SourceValue source={project.source} />
        </dd>
      </div>
    </dl>
  );
}
