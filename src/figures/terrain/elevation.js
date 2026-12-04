import { seeded } from '../../lib/pixel.js';

const random = seeded(2604);
const noise = Array.from({ length: 4096 }, () => random());

function sampleNoise(x, y) {
  return noise[((x * 127 + y * 311) % noise.length + noise.length) % noise.length];
}

function smoothNoise(x, y) {
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  const fractionX = x - cellX;
  const fractionY = y - cellY;
  const easeX = fractionX * fractionX * (3 - 2 * fractionX);
  const easeY = fractionY * fractionY * (3 - 2 * fractionY);
  const low = sampleNoise(cellX, cellY) * (1 - easeX) + sampleNoise(cellX + 1, cellY) * easeX;
  const high = sampleNoise(cellX, cellY + 1) * (1 - easeX) + sampleNoise(cellX + 1, cellY + 1) * easeX;
  return low * (1 - easeY) + high * easeY;
}

export function elevation(col, row) {
  return smoothNoise(col * 0.17, row * 0.17) + 0.5 * smoothNoise(col * 0.43, row * 0.43);
}
