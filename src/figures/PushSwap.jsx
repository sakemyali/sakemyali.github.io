import { useCallback, useEffect, useMemo, useState } from 'react';
import { reducedMotion, usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { sorted } from './pushSwap/stacks.js';
import { programMoves } from './pushSwap/program.js';
import { newGame, playerMove, playStep, replayingGame, shuffled, solvedGame, stoppedGame } from './pushSwap/game.js';
import { drawStacks } from './pushSwap/drawStacks.js';
import { OperationButtons } from './pushSwap/OperationButtons.jsx';
import { PlayControls } from './pushSwap/PlayControls.jsx';
import { Caption } from './pushSwap/Caption.jsx';

const STEP_MS = 280;

function usePlayback(playing, plan, setGame) {
  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => setGame((game) => playStep(game, plan)), STEP_MS);
    return () => window.clearInterval(timer);
  }, [playing, plan, setGame]);
}

export default function PushSwap({ size = 'hero' }) {
  const [seed, setSeed] = useState(4242);
  const initial = useMemo(() => shuffled(seed), [seed]);
  const plan = useMemo(() => programMoves(initial), [initial]);
  const [game, setGame] = useState(() => newGame(initial));
  const isSorted = sorted(game.a, game.b);
  const draw = useCallback(
    (context, frame) => drawStacks(context, frame, { a: game.a, b: game.b, isSorted, size }),
    [game.a, game.b, isSorted, size],
  );
  const { ref, pointer } = usePixelCanvas(draw);
  useStillRepaint(ref, draw, pointer);
  usePlayback(game.playing, plan, setGame);

  function solve() {
    const attempt = game.program ? game.attempt : game.count;
    if (reducedMotion()) setGame(solvedGame(initial, plan, attempt));
    else setGame(replayingGame(initial, attempt));
  }

  function shuffle() {
    const next = seed + 1;
    setSeed(next);
    setGame(newGame(shuffled(next)));
  }

  return (
    <figure className="m-0 w-full text-ink" aria-label="Push swap sorting puzzle">
      <div className="label mb-2 grid grid-cols-2 text-ink-soft"><span>A · top ↓</span><span>B · top ↓</span></div>
      <canvas ref={ref} className="block w-full" style={{ height: size === 'hero' ? 266 : 112 }} role="img" aria-label={`Stack A: ${game.a.join(', ') || 'empty'}. Stack B: ${game.b.join(', ') || 'empty'}.`}>Two stacks of pixel bars.</canvas>
      {size !== 'row' && <>
        {size === 'hero' && <OperationButtons disabled={game.playing} onMove={(command) => setGame((current) => playerMove(current, command, initial))} />}
        <PlayControls size={size} game={game} isSorted={isSorted} planLength={plan.length} onSolve={solve} onStop={() => setGame(stoppedGame)} onShuffle={shuffle} />
        {size === 'hero' && <Caption game={game} planLength={plan.length} isSorted={isSorted} />}
      </>}
    </figure>
  );
}
