const float32 = Math.fround;

function hash(position) {
  const value = float32(float32(Math.sin(float32(position * float32(91.3458)))) * float32(47453.5453));
  return float32(value - Math.floor(value));
}

function noise(x, seed) {
  const whole = Math.floor(x);
  let part = float32(x - whole);
  part = float32(float32(part * part) * float32(3 - float32(2 * part)));
  const offset = float32(seed * float32(17.13));
  const left = hash(float32(whole + offset));
  const right = hash(float32(float32(whole + 1) + offset));
  return float32(float32(left + float32(float32(right - left) * part)) * 2 - 1);
}

function smoothstep(edgeLow, edgeHigh, x) {
  const t = float32(Math.min(Math.max(float32((x - edgeLow) / (edgeHigh - edgeLow)), 0), 1));
  return float32(float32(t * t) * float32(3 - float32(2 * t)));
}

function walk(t, seed) {
  let sum = 0;
  let amplitude = 1;
  let frequency = 3;
  for (let octave = 0; octave < 4; octave++) {
    sum = float32(sum + float32(amplitude * noise(float32(t * frequency), float32(seed + float32(octave * float32(3.7))))));
    amplitude = float32(amplitude * float32(0.55));
    frequency = float32(frequency * float32(2.1));
  }
  return float32(float32(sum * smoothstep(0, float32(0.1), t)) * float32(Math.sqrt(float32(t + float32(0.02)))));
}

export function level(column, columns, rows, seed, sigma) {
  const t = float32(column / columns);
  return float32(float32(rows * float32(0.42)) + float32(rows * float32(float32(float32(0.06) * t) + float32(float32(float32(sigma) * float32(0.9)) * walk(t, seed)))));
}
