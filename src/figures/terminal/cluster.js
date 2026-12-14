import { seeded } from '../../lib/pixel.js';
import { FRIENDS, ME, PEOPLE } from './samples.js';

export const CLUSTERS = {
  c1: { rows: 6, posts: 14, seed: 11, taken: 0.32 },
  c2: { rows: 6, posts: 14, seed: 23, taken: 0.45 },
  c3: { rows: 4, posts: 10, seed: 37, taken: 0.2 },
};

function hostOf(cluster, row, post) {
  return `${cluster}r${row}p${post}`;
}

function sitting(host) {
  return Object.keys(PEOPLE).find((login) => PEOPLE[login] === host);
}

function stateOf(login, lit) {
  if (login === ME) return 'you';
  if (FRIENDS.includes(login)) return 'friend';
  return lit ? 'taken' : 'empty';
}

export function seatsOf(cluster) {
  const { rows, posts, seed, taken } = CLUSTERS[cluster];
  const random = seeded(seed);
  const seats = [];
  for (let row = 1; row <= rows; row += 1) {
    for (let post = 1; post <= posts; post += 1) {
      const host = hostOf(cluster, row, post);
      const login = sitting(host);
      seats.push({ host, row, post, login, state: stateOf(login, random() < taken) });
    }
  }
  return seats;
}

export function occupancy(cluster) {
  const seats = seatsOf(cluster);
  return { taken: seats.filter((seat) => seat.state !== 'empty').length, total: seats.length };
}

export function seatOf(login) {
  const host = PEOPLE[login];
  const match = /^(c\d+)r(\d+)p(\d+)$/.exec(host ?? '');
  return match ? { cluster: match[1], row: Number(match[2]), post: Number(match[3]), host } : null;
}

const DEFAULT_DAYS = 14;
const MAX_HOURS = 10;

function loginSeed(login) {
  return [...login].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7);
}

export function dayBars(login, days = DEFAULT_DAYS) {
  const random = seeded(loginSeed(login));
  return Array.from({ length: days }, (_, index) => {
    const hours = random() < 0.25 ? 0 : Math.round(random() * MAX_HOURS * 2) / 2;
    return { day: index + 1, hours };
  });
}

export const MAX_DAY_HOURS = MAX_HOURS;
