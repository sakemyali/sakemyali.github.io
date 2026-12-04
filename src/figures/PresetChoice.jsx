export function PresetChoice({ name, presets, value, onChoose }) {
  return (
    <div role="group" aria-label={name} className="flex flex-wrap items-center gap-1">
      {presets.map((preset) => (
        <button
          key={preset.label}
          type="button"
          aria-pressed={preset.value === value}
          aria-label={`${name}: ${preset.label}`}
          onClick={() => onChoose(preset.value)}
          className="label px-2 py-1 text-ink-soft hover:text-ink aria-pressed:bg-ink aria-pressed:text-page focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink"
        >
          {preset.label}
        </button>
      ))}
    </div>
  );
}
