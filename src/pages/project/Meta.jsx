import { Notch } from "../../ui";
import { sentenceCase } from "../shared/format.js";

function metaCells(project) {
  return [
    ["Author", sentenceCase(project.authorship)],
    ["Written in", project.langs.join(", ")],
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

function SourceCell({ source }) {
  if (!source) return <MetaCell label="Source" value="Private" />;
  return (
    <div className="min-w-0 self-center">
      <dt className="sr-only">Source</dt>
      <dd>
        <Notch href={source}>View on GitHub ↗</Notch>
      </dd>
    </div>
  );
}

export default function Meta({ project }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-6 border-t-2 border-ink pt-4 md:grid-cols-3">
      {metaCells(project).map(([label, value]) => (
        <MetaCell key={label} label={label} value={value} />
      ))}
      <SourceCell source={project.source} />
    </dl>
  );
}
