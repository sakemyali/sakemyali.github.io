import { MorphLink } from "../../ui";
import { twoDigits } from "./format.js";

export default function BackBar({ to, morph, label, number, total }) {
  return (
    <div className="label flex justify-between pt-8 text-[12px] text-ink-soft">
      <MorphLink to={to} morph={morph} state={{ returning: true }} data-field-clear className="hover:text-ink">
        {`← ${label}`}
      </MorphLink>
      <span data-field-clear className="text-ink-faint">
        {number} / {twoDigits(total)}
      </span>
    </div>
  );
}
