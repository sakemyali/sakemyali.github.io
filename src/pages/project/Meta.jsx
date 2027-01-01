import { Notch } from "../../ui";

export function MetaCell({ label, value, className = "" }) {
  return (
    <div className={`min-w-0 ${className}`}>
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
    <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-6 border-t-2 border-ink pt-4">
      <MetaCell label="Written in" value={project.langs.join(", ")} />
      <SourceCell source={project.source} />
    </dl>
  );
}
