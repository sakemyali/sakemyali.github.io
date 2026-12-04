import { PALETTES, labToHex } from '../../lab/colour.js';

const FIRE = PALETTES[0].stops;
const STOPS = FIRE.slice(0, 4);
const LIT = FIRE[2];

function mix(from, to, amount) {
  return from.map((channel, index) => channel + (to[index] - channel) * amount);
}

function rampLab(position) {
  const scaled = position * (STOPS.length - 1);
  const index = Math.min(STOPS.length - 2, Math.floor(scaled));
  return mix(STOPS[index], STOPS[index + 1], scaled - index);
}

export function barColour(value, size, glow = 0) {
  const position = size > 1 ? (value - 1) / (size - 1) : 0;
  return labToHex(mix(rampLab(position), LIT, glow));
}
