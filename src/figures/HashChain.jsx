import { useEffect, useMemo, useState } from "react";
import { reducedMotion } from "../lib/pixel.js";
import { Notch } from "../ui/index.js";

const ENTRIES = [
  {
    actor_type: "user", actor_id: "7", action: "register", resource_type: "user", resource_id: "7", details: null,
    timestamp: "2026-03-02T09:14:05.118402+00:00",
    edit: { field: "actor_id", value: "8" },
  },
  {
    actor_type: "user", actor_id: "7", action: "login", resource_type: "user", resource_id: "7", details: null,
    timestamp: "2026-03-02T09:15:41.502117+00:00",
    edit: { field: "resource_id", value: "3" },
  },
  {
    actor_type: "system", actor_id: "matching_engine", action: "trade_executed", resource_type: "trade", resource_id: "1",
    details: '{"buyer_id":"7","price":187.5,"quantity":10,"seller_id":"3","symbol":"AAPL"}',
    timestamp: "2026-03-02T09:21:07.630954+00:00",
    edit: { field: "details", value: '{"buyer_id":"7","price":187.5,"quantity":1000,"seller_id":"3","symbol":"AAPL"}' },
  },
  {
    actor_type: "system", actor_id: "1", action: "data_export", resource_type: "user", resource_id: "7",
    details: '{"exported_tables":["users","orders","trades","portfolio","holdings"]}',
    timestamp: "2026-03-02T10:02:33.008761+00:00",
    edit: { field: "resource_id", value: "9" },
  },
  {
    actor_type: "system", actor_id: "retention_scheduler", action: "retention_purge", resource_type: "database", resource_id: "all",
    details: '{"cutoff":"2025-03-02T10:30:00+00:00","deleted":0}',
    timestamp: "2026-03-02T10:30:00.000412+00:00",
    edit: { field: "details", value: '{"cutoff":"2025-03-02T10:30:00+00:00","deleted":412}' },
  },
];

const HASHED = ["action", "actor_id", "actor_type", "details", "prev_hash", "resource_id", "resource_type", "timestamp"];
const SHOWN = ["actor_type", "actor_id", "action", "resource_type", "resource_id", "details", "timestamp"];
const STEP_MS = 320;

const recordsFor = (flags) => ENTRIES.map((entry, i) => (flags[i] ? { ...entry, [entry.edit.field]: entry.edit.value } : entry));

async function entryHash(record, prev) {
  const fields = {};
  for (const key of HASHED) fields[key] = key === "prev_hash" ? prev : record[key];
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(fields)));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashChain(records) {
  if (!globalThis.crypto?.subtle) return null;
  const out = [];
  let prev = "GENESIS";
  for (const record of records) {
    const hash = await entryHash(record, prev);
    out.push({ prev, hash });
    prev = hash;
  }
  return out;
}

const SIZES = {
  hero: { max: 96, text: "text-[13px]" },
  card: { max: 48, text: "text-xs" },
  row: { max: 30, text: "" },
};

export default function HashChain({ size = "hero" }) {
  const spec = SIZES[size] ?? SIZES.hero;
  const hero = size === "hero";
  const [flags, setFlags] = useState(() => ENTRIES.map(() => false));
  const [hover, setHover] = useState(null);
  const [inspect, setInspect] = useState(2);
  const [sealed, setSealed] = useState(null);
  const [live, setLive] = useState(null);
  const [walk, setWalk] = useState(null);

  const shownFlags = useMemo(() => flags.map((f, i) => f || (!hero && hover === i)), [flags, hover, hero]);
  const flagKey = shownFlags.join(",");

  useEffect(() => {
    let alive = true;
    hashChain(ENTRIES).then((c) => alive && setSealed(c));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    hashChain(recordsFor(flagKey.split(",").map((f) => f === "true"))).then((c) => alive && setLive(c));
    return () => {
      alive = false;
    };
  }, [flagKey]);

  const status = useMemo(
    () =>
      ENTRIES.map((_, i) => {
        if (shownFlags[i]) return "edit";
        if (!sealed || !live) return "ok";
        return live[i].hash === sealed[i].hash ? "ok" : "broken";
      }),
    [shownFlags, sealed, live],
  );

  useEffect(() => {
    if (!walk || walk.done) return;
    const id = setTimeout(() => {
      if (status[walk.at] !== "ok") setWalk({ at: walk.at, done: true, failed: walk.at });
      else if (walk.at + 1 >= ENTRIES.length) setWalk({ at: walk.at + 1, done: true, failed: null });
      else setWalk({ at: walk.at + 1, done: false, failed: null });
    }, STEP_MS);
    return () => clearTimeout(id);
  }, [walk, status]);

  const verify = () => {
    if (reducedMotion()) {
      const failed = status.findIndex((s) => s !== "ok");
      setWalk(failed < 0 ? { at: ENTRIES.length, done: true, failed: null } : { at: failed, done: true, failed });
    } else {
      setWalk({ at: 0, done: false, failed: null });
    }
  };

  const toggle = (i) => {
    setFlags((f) => f.map((v, j) => (j === i ? !v : v)));
    setInspect(i);
    setWalk(null);
  };

  const reset = () => {
    setFlags(ENTRIES.map(() => false));
    setWalk(null);
  };

  const blockClass = (i) => {
    const base = `flex aspect-square w-full items-center justify-center border border-dashed font-mono transition-[background-color,border-color,color] duration-[160ms] ease-out motion-reduce:transition-none ${spec.text}`;
    const ring = walk && !walk.done && walk.at === i ? " outline outline-2 outline-offset-2 outline-ink" : "";
    if (status[i] === "edit") return `${base} border-accent bg-accent text-page${ring}`;
    if (status[i] === "broken") return `${base} border-accent bg-page text-accent${ring}`;
    return `${base} border-ink bg-ink text-page${ring}`;
  };

  const label = (i) => (status[i] === "ok" && live ? live[i].hash.slice(0, 4) : status[i] === "broken" && live ? "≠" : "");

  const chain = (
    <div className="flex w-full items-center" onPointerLeave={() => setHover(null)}>
      {ENTRIES.flatMap((entry, i) => {
        const link =
          i === 0 ? null : (
            <div
              key={`link-${i}`}
              className={`min-w-[6px] flex-1 border-t transition-[border-color] duration-[160ms] ease-out motion-reduce:transition-none ${status[i] === "ok" ? "border-ink" : "border-dashed border-accent"}`}
              style={{ transitionDelay: `${i * 40}ms` }}
              aria-hidden="true"
            />
          );
        const body = hero ? (
          <div key={entry.timestamp} className="flex min-w-0 flex-col items-center gap-2" style={{ flex: `0 1 ${spec.max}px` }} onPointerEnter={() => setInspect(i)}>
            <button
              type="button"
              aria-pressed={flags[i]}
              aria-label={`Entry ${i + 1}, ${entry.action}: ${status[i] === "ok" ? "check passes" : status[i] === "edit" ? "edited" : "check fails"}. Click to ${flags[i] ? "undo the edit" : "edit its record"}`}
              onClick={() => toggle(i)}
              className={`${blockClass(i)} cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-ink`}
              style={{ transitionDelay: `${i * 40}ms` }}
            >
              {label(i)}
            </button>
            <span className={`label max-w-full truncate ${status[i] === "ok" ? "text-ink-soft" : "text-accent"}`}>
              {status[i] === "edit" ? "edited" : entry.action}
            </span>
            <span className="label h-[14px] text-ink-faint">
              {walk && (walk.at > i || (walk.done && walk.failed === i)) ? (walk.failed === i ? "✗" : "✓") : ""}
            </span>
          </div>
        ) : (
          <div key={entry.timestamp} className="min-w-0" style={{ flex: `0 1 ${spec.max}px` }} onPointerEnter={() => setHover(i)}>
            <div className={blockClass(i)} style={{ transitionDelay: `${i * 40}ms` }}>
              {size === "card" ? label(i) : ""}
            </div>
          </div>
        );
        return link ? [link, body] : [body];
      })}
    </div>
  );

  if (!hero) {
    return (
      <div className="flex w-full items-center" role="img" aria-label="Five audit log entries linked by SHA-256 hashes; an edited entry breaks every entry after it">
        {chain}
      </div>
    );
  }

  const records = recordsFor(flags);
  const shown = records[inspect];
  const result = walk?.done
    ? walk.failed === null
      ? `Verified ${ENTRIES.length} of ${ENTRIES.length} · chain intact`
      : `Mismatch at entry ${walk.failed + 1} · entry_hash does not match its fields`
    : walk
      ? `Checking entry ${walk.at + 1}`
      : "";

  return (
    <figure className="w-full">
      {chain}
      <div className="mt-6 grid gap-x-8 gap-y-1 border-t border-line pt-4 font-mono text-[12px] sm:grid-cols-[160px_1fr]">
        <span className="label text-ink-faint">Entry {inspect + 1}</span>
        <span className="label text-ink-faint">audit_log</span>
        {SHOWN.map((key) => (
          <div key={key} className="contents">
            <span className="text-ink-soft">{key}</span>
            <span className={`break-all ${flags[inspect] && ENTRIES[inspect].edit.field === key ? "text-accent" : "text-ink"}`}>
              {shown[key] === null ? "null" : shown[key]}
            </span>
          </div>
        ))}
        <span className="text-ink-soft">prev_hash</span>
        <span className="break-all text-ink">{live ? live[inspect].prev.slice(0, 32) : "…"}</span>
        <span className="text-ink-soft">entry_hash</span>
        <span className="break-all text-ink">{sealed ? sealed[inspect].hash.slice(0, 32) : "…"}</span>
        <span className="text-ink-soft">recomputed</span>
        <span className={`break-all ${status[inspect] === "ok" ? "text-ink" : "text-accent"}`}>
          {live ? live[inspect].hash.slice(0, 32) : "…"}
        </span>
      </div>
      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-3">
        <span className="font-mono text-xs leading-relaxed text-ink-soft">Fig. 03. Each entry's SHA-256 covers its fields and the hash before it. Click an entry to edit its record.</span>
        <span className="flex flex-wrap items-center gap-3">
          <span className="label text-ink" aria-live="polite">{result}</span>
          <Notch size="sm" tone="ink" onClick={verify}>
            Verify
          </Notch>
          <Notch size="sm" tone="pale" onClick={reset}>
            Reset
          </Notch>
        </span>
      </figcaption>
    </figure>
  );
}
