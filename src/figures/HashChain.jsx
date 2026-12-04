import { useEffect, useMemo, useState } from "react";
import { reducedMotion } from "../lib/pixel.js";
import { ENTRIES } from "./hashChain/entries.js";
import { chainStatus, hashChain, instantWalk, nextWalk, recordsFor, startWalk, walkSummary } from "./hashChain/chain.js";
import { SIZES } from "./hashChain/blocks.js";
import { Chain } from "./hashChain/Chain.jsx";
import { Inspector } from "./hashChain/Inspector.jsx";
import { Caption } from "./hashChain/Caption.jsx";

const STEP_MS = 320;

function useSealedChain() {
  const [sealed, setSealed] = useState(null);
  useEffect(() => {
    let alive = true;
    hashChain(ENTRIES).then((chain) => alive && setSealed(chain));
    return () => {
      alive = false;
    };
  }, []);
  return sealed;
}

function useLiveChain(flagKey) {
  const [live, setLive] = useState(null);
  useEffect(() => {
    let alive = true;
    hashChain(recordsFor(flagKey.split(",").map((flag) => flag === "true"))).then((chain) => alive && setLive(chain));
    return () => {
      alive = false;
    };
  }, [flagKey]);
  return live;
}

function useWalkSteps(walk, setWalk, status) {
  useEffect(() => {
    if (!walk || walk.done) return;
    const timer = setTimeout(() => setWalk(nextWalk(walk, status)), STEP_MS);
    return () => clearTimeout(timer);
  }, [walk, setWalk, status]);
}

export default function HashChain({ size = "hero" }) {
  const spec = SIZES[size] ?? SIZES.hero;
  const hero = size === "hero";
  const [flags, setFlags] = useState(() => ENTRIES.map(() => false));
  const [hover, setHover] = useState(null);
  const [inspect, setInspect] = useState(2);
  const [walk, setWalk] = useState(null);
  const shownFlags = useMemo(() => flags.map((flag, index) => flag || (!hero && hover === index)), [flags, hover, hero]);
  const sealed = useSealedChain();
  const live = useLiveChain(shownFlags.join(","));
  const status = useMemo(() => chainStatus(shownFlags, sealed, live), [shownFlags, sealed, live]);
  useWalkSteps(walk, setWalk, status);

  const verify = () => setWalk(reducedMotion() ? instantWalk(status) : startWalk());

  const toggle = (index) => {
    setFlags((current) => current.map((flag, position) => (position === index ? !flag : flag)));
    setInspect(index);
    setWalk(null);
  };

  const reset = () => {
    setFlags(ENTRIES.map(() => false));
    setWalk(null);
  };

  const chain = (
    <Chain
      hero={hero}
      size={size}
      spec={spec}
      flags={flags}
      status={status}
      live={live}
      walk={walk}
      onToggle={toggle}
      onInspect={setInspect}
      onHover={setHover}
    />
  );

  if (!hero) {
    return (
      <div className="flex w-full items-center" role="img" aria-label="Five audit log entries linked by SHA-256 hashes; an edited entry breaks every entry after it">
        {chain}
      </div>
    );
  }

  return (
    <figure className="w-full">
      {chain}
      <Inspector index={inspect} flags={flags} status={status} sealed={sealed} live={live} />
      <Caption result={walkSummary(walk)} onVerify={verify} onReset={reset} />
    </figure>
  );
}
