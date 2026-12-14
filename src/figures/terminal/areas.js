import { CLUSTERS, seatsOf } from './cluster.js';
import { STRIP_ROWS } from './strip.js';

const MAX_SEAT = 4;
const CAMPUS_GAP = 4;

export function heroCell(width) {
  return width < 640 ? 6 : 10;
}

export function mainArea(cols, rows) {
  return { col: 1, row: STRIP_ROWS + 1, cols: cols - 2, rows: rows - STRIP_ROWS - 3 };
}

export function mapLayout(area, cluster) {
  const { rows, posts } = CLUSTERS[cluster];
  const byWidth = Math.floor((area.cols + 1) / posts) - 1;
  const byHeight = Math.floor((area.rows + 1) / rows) - 1;
  const size = Math.max(1, Math.min(MAX_SEAT, byWidth, byHeight));
  const width = posts * (size + 1) - 1;
  const height = rows * (size + 1) - 1;
  const left = area.col + Math.floor((area.cols - width) / 2);
  const top = area.row + Math.floor((area.rows - height) / 2);
  const seats = seatsOf(cluster).map((seat) => ({ ...seat, col: left + (seat.post - 1) * (size + 1), top: top + (seat.row - 1) * (size + 1), size }));
  return { cluster, size, left, top, width, height, seats };
}

export function seatAt(layout, col, row) {
  return layout.seats.find((seat) => col >= seat.col && col < seat.col + seat.size && row >= seat.top && row < seat.top + seat.size) ?? null;
}

export function campusLayout(area) {
  const names = Object.keys(CLUSTERS);
  const posts = names.reduce((sum, name) => sum + CLUSTERS[name].posts, 0);
  const gaps = CAMPUS_GAP * (names.length - 1);
  const tallest = Math.max(...names.map((name) => CLUSTERS[name].rows));
  const stackedRows = names.reduce((sum, name) => sum + CLUSTERS[name].rows, 0);
  const acrossScale = Math.max(0, Math.min(3, Math.floor((area.cols - gaps) / posts), Math.floor((area.rows - CAMPUS_GAP) / tallest)));
  const stackedScale = Math.max(1, Math.min(3, Math.floor(area.cols / Math.max(...names.map((name) => CLUSTERS[name].posts))), Math.floor((area.rows - 3 - gaps - names.length) / stackedRows)));
  const across = acrossScale >= stackedScale;
  const scale = across ? acrossScale : stackedScale;
  const widest = Math.max(...names.map((name) => CLUSTERS[name].posts)) * scale;
  const tall = across ? tallest * scale + 2 : names.reduce((sum, name) => sum + CLUSTERS[name].rows * scale, 0) + gaps + names.length + 2;
  let col = area.col + Math.floor((area.cols - (across ? posts * scale + gaps : widest)) / 2);
  let row = area.row + 1 + Math.max(0, Math.floor((area.rows - 1 - tall) / 2));
  return names.map((name) => {
    const { rows, posts: wide } = CLUSTERS[name];
    const place = { name, col, row, rows, posts: wide, scale, seats: seatsOf(name) };
    if (across) col += wide * scale + CAMPUS_GAP;
    else row += rows * scale + CAMPUS_GAP + 1;
    return place;
  });
}

export function barsLayout(area, days) {
  const width = Math.max(1, Math.min(3, Math.floor((area.cols + 1) / days) - 1));
  const span = days * (width + 1) - 1;
  return { left: area.col + Math.floor((area.cols - span) / 2), bottom: area.row + area.rows - 2, height: Math.floor(((area.rows - 3) * 2) / 3), width };
}
