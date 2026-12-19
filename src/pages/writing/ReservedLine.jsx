export default function ReservedLine({ text, options }) {
  return (
    <span className="grid">
      <span className="[grid-area:1/1]" aria-live="polite">
        {text}
      </span>
      {options.map((option, index) => (
        <span key={index} className="invisible [grid-area:1/1]" aria-hidden="true">
          {option}
        </span>
      ))}
    </span>
  );
}
