import { SIZES } from './game.js';
import { Button } from './Button.jsx';

export function SizeChoice({ size, disabled, onChoose }) {
  return (
    <div role="group" aria-label="Number of values" className="flex items-center gap-1">
      <span aria-hidden="true" className="label mr-1 text-ink-soft">Size</span>
      {SIZES.map((choice) => (
        <Button key={choice} name={`${choice} values`} pressed={choice === size} disabled={disabled} onClick={() => onChoose(choice)}>{choice}</Button>
      ))}
    </div>
  );
}
