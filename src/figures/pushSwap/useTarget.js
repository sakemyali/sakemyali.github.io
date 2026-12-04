import { useEffect, useMemo, useState } from 'react';
import { programMoves } from './program.js';
import { createTargetSearch } from './targetSearch.js';

const FEWEST_UP_TO = 8;
const CACHE_SIZE = 32;

function makeWorker() {
  return new Worker(new URL('./shortest.worker.js', import.meta.url), { type: 'module' });
}

const fewestFor = createTargetSearch(makeWorker, CACHE_SIZE);

export function useTarget(initial) {
  const fewest = initial.length <= FEWEST_UP_TO;
  const [found, setFound] = useState(null);
  const solver = useMemo(() => (fewest ? null : programMoves(initial)), [initial, fewest]);

  useEffect(() => {
    if (fewest) return fewestFor(initial, (moves) => setFound({ initial, moves }));
  }, [initial, fewest]);

  if (!fewest) return { kind: 'solver', moves: solver };
  return found && found.initial === initial ? { kind: 'fewest', moves: found.moves } : null;
}
