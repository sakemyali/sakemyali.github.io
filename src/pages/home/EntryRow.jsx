import { ROW, ROW_LEAD } from "./layout.js";

export default function EntryRow({ when, title, subtitle, desc }) {
  return (
    <li data-field-clear="" className={ROW}>
      <div className={ROW_LEAD}>
        <span className="label text-ink-faint">{when}</span>
        <span>
          <span className="block text-ink">{title}</span>
          <span className="block text-sm text-ink-soft">{subtitle}</span>
        </span>
      </div>
      <span className="text-sm text-ink-soft">{desc}</span>
    </li>
  );
}
