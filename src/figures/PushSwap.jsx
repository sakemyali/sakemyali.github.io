import { useCallback, useMemo, useState } from 'react';
import { usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { sorted } from './pushSwap/stacks.js';
import { programMoves } from './pushSwap/program.js';
import { canUndo, newGame, playerMove, shuffled, undoMove } from './pushSwap/game.js';
import { restartRound, showMeUpdate, shuffleRound } from './pushSwap/round.js';
import { announcement, describeStacks } from './pushSwap/words.js';
import { drawStacks } from './pushSwap/drawStacks.js';
import { usePlayback } from './pushSwap/usePlayback.js';
import { useGameKeys } from './pushSwap/useGameKeys.js';
import { OperationButtons } from './pushSwap/OperationButtons.jsx';
import { PlayControls } from './pushSwap/PlayControls.jsx';
import { SizeChoice } from './pushSwap/SizeChoice.jsx';
import { Counter } from './pushSwap/Counter.jsx';
import { Caption } from './pushSwap/Caption.jsx';

const FIRST_SEED = 4242;
const FIRST_SIZE = 8;
const CANVAS_HEIGHT = 336;

function moveIfFree(command) {
  return (game) => (game.playing ? game : playerMove(game, command));
}

export default function PushSwap() {
  const [seed, setSeed] = useState(FIRST_SEED);
  const [size, setSize] = useState(FIRST_SIZE);
  const initial = useMemo(() => shuffled(seed, size), [seed, size]);
  const plan = useMemo(() => programMoves(initial), [initial]);
  const [game, setGame] = useState(() => newGame(initial));
  const isSorted = sorted(game.a, game.b);
  const draw = useCallback(
    (context, frame) => drawStacks(context, frame, { a: game.a, b: game.b, isSorted, size: game.initial.length }),
    [game.a, game.b, game.initial, isSorted],
  );
  const { ref, pointer } = usePixelCanvas(draw);
  useStillRepaint(ref, draw, pointer);
  usePlayback(game.playing, plan, setGame);

  const round = { setSeed, setSize, setGame };
  const actions = {
    move: (command) => setGame(moveIfFree(command)),
    undo: () => setGame(undoMove),
    shuffle: () => shuffleRound(round, game, seed, size),
    showMe: () => setGame(showMeUpdate(initial, plan)),
  };
  useGameKeys(actions);

  return (
    <figure className="m-0 flex w-full flex-col gap-5 text-ink" aria-label="push_swap puzzle">
      <div>
        <div className="label mb-2 grid grid-cols-2 text-ink-soft"><span>A · top ↓</span><span>B · top ↓</span></div>
        <canvas ref={ref} className="block w-full" style={{ height: CANVAS_HEIGHT }} role="img" aria-label={describeStacks(game.a, game.b)}>Two stacks of pixel bars.</canvas>
      </div>
      <Counter game={game} solverCount={plan.length} isSorted={isSorted} />
      <OperationButtons disabled={game.playing} onMove={actions.move} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PlayControls game={game} canUndo={canUndo(game)} onShowMe={actions.showMe} onUndo={actions.undo} onShuffle={actions.shuffle} />
        <SizeChoice size={size} disabled={game.playing} onChoose={(choice) => restartRound(round, seed, choice)} />
      </div>
      <Caption game={game} solverCount={plan.length} isSorted={isSorted} message={announcement(game, plan.length, isSorted)} />
    </figure>
  );
}
