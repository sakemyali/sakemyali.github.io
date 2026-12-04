import { PALETTES, swatches } from "../../lab/colour.js";

const RADIUS_PIXELS = 24;
const FIRE = swatches(PALETTES.find((palette) => palette.name === "Fire"));

function radiusCells(grid) {
  return RADIUS_PIXELS / grid.cell;
}

export function pointerHeat(pointer, grid, active) {
  if (!active || !pointer.inside) return () => 0;
  const col = pointer.x / grid.cell;
  const row = pointer.y / grid.cell;
  const radius = radiusCells(grid);
  return (cellCol, cellRow) => Math.max(0, 1 - Math.hypot(cellCol + 0.5 - col, cellRow + 0.5 - row) / radius);
}

function fireColour(heat) {
  return FIRE[Math.min(FIRE.length - 1, Math.floor(heat * FIRE.length))];
}

export function paintBarrier(context, grid, pointer, heatAt) {
  if (!pointer.inside) return;
  const radius = Math.ceil(radiusCells(grid));
  const centreCol = Math.floor(pointer.x / grid.cell);
  const centreRow = Math.floor(pointer.y / grid.cell);
  for (let row = centreRow - radius; row <= centreRow + radius; row++) {
    for (let col = centreCol - radius; col <= centreCol + radius; col++) {
      const heat = heatAt(col, row);
      if (heat <= 0) continue;
      context.fillStyle = fireColour(heat);
      context.fillRect(col * grid.cell + 1, row * grid.cell, grid.cell - 1, grid.cell - 1);
    }
  }
}
