import { PresetChoice } from "../PresetChoice.jsx";

const VOLATILITIES = [0.1, 0.2, 0.3, 0.5].map((value) => ({ value, label: value.toFixed(2) }));

export function VolatilityChoice({ value, onChange }) {
  return <PresetChoice name="Volatility" presets={VOLATILITIES} value={value} onChoose={onChange} />;
}
