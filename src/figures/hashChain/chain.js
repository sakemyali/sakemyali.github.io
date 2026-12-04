import { ENTRIES, HASHED } from "./entries.js";

export function recordsFor(flags) {
  return ENTRIES.map((entry, index) => (flags[index] ? { ...entry, [entry.edit.field]: entry.edit.value } : entry));
}

async function entryHash(record, previous) {
  const fields = {};
  for (const key of HASHED) fields[key] = key === "prev_hash" ? previous : record[key];
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(fields)));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function hashChain(records) {
  if (!globalThis.crypto?.subtle) return null;
  const links = [];
  let previous = "GENESIS";
  for (const record of records) {
    const hash = await entryHash(record, previous);
    links.push({ prev: previous, hash });
    previous = hash;
  }
  return links;
}

function entryStatus(index, shownFlags, sealed, live) {
  if (shownFlags[index]) return "edit";
  if (!sealed || !live) return "ok";
  return live[index].hash === sealed[index].hash ? "ok" : "broken";
}

export function chainStatus(shownFlags, sealed, live) {
  return ENTRIES.map((_, index) => entryStatus(index, shownFlags, sealed, live));
}

export function startWalk() {
  return { at: 0, done: false, failed: null };
}

export function nextWalk(walk, status) {
  if (status[walk.at] !== "ok") return { at: walk.at, done: true, failed: walk.at };
  if (walk.at + 1 >= ENTRIES.length) return { at: walk.at + 1, done: true, failed: null };
  return { at: walk.at + 1, done: false, failed: null };
}

export function instantWalk(status) {
  const failed = status.findIndex((state) => state !== "ok");
  if (failed < 0) return { at: ENTRIES.length, done: true, failed: null };
  return { at: failed, done: true, failed };
}

export function walkSummary(walk) {
  if (!walk) return "";
  if (!walk.done) return `Checking entry ${walk.at + 1}`;
  if (walk.failed === null) return `Verified ${ENTRIES.length} of ${ENTRIES.length} · chain intact`;
  return `Mismatch at entry ${walk.failed + 1} · entry_hash does not match its fields`;
}
