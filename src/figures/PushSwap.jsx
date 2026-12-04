import { useCallback, useState } from 'react';
import { usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { changes, outOfPlace, sorted } from './pushSwap/stacks.js';
import { useTarget } from './pushSwap/useTarget.js';
import { canUndo, newGame, playerMove, shuffled, solverDone, undoMove } from './pushSwap/game.js';
import { restartRound, showMeUpdate, shuffleRound, stepUpdate, stopUpdate } from './pushSwap/round.js';
import { GOAL, announcement, describeStacks } from './pushSwap/words.js';
import { drawStacks } from './pushSwap/drawStacks.js';
import { createMotion } from './pushSwap/motion.js';
import { CELL, topHit } from './pushSwap/geometry.js';
import { CONTROL_KEYS } from './pushSwap/keys.js';
import { usePlayback } from './pushSwap/usePlayback.js';
import { useGameKeys } from './pushSwap/useGameKeys.js';
import { useControlFocus } from './pushSwap/useControlFocus.js';
import { Stage } from './pushSwap/Stage.jsx';
import { Readout } from './pushSwap/Readout.jsx';
import { Verdict } from './pushSwap/Verdict.jsx';
import { MoveLog } from './pushSwap/MoveLog.jsx';
import { PlayControls } from './pushSwap/PlayControls.jsx';
import { SizeChoice } from './pushSwap/SizeChoice.jsx';
import { Button } from './pushSwap/Button.jsx';

const FIRST_SEED = 4242;
const FIRST_SIZE = 8;
const NONE = [];
const UNDO_KEYS = `${CONTROL_KEYS.undo.toUpperCase()} Backspace Control+Z Meta+Z`;

function pressedTop(event, game) {
  const rect = event.currentTarget.getBoundingClientRect();
  const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  return topHit(point, rect.width, game.initial.length, game);
}

export default function PushSwap() {
  const [seed, setSeed] = useState(FIRST_SEED);
  const [game, setGame] = useState(() => newGame(shuffled(FIRST_SEED, FIRST_SIZE)));
  const size = game.initial.length;
  const target = useTarget(game.initial);
  const plan = target ? target.moves : NONE;
  const [hovered, setPreview] = useState(null);
  const [motion, setMotion] = useState(createMotion);
  const [landed, setLanded] = useState(false);
  const isSorted = sorted(game.a, game.b);
  const finished = isSorted && landed && !game.program;
  const done = solverDone(game, plan);
  const preview = game.program || isSorted || !hovered || !changes(game.a, game.b, hovered) ? null : hovered;
  const focus = useControlFocus(game.program, done);
  const draw = useCallback(
    (context, frame) => drawStacks(context, frame, { a: game.a, b: game.b, size: game.initial.length, isSorted, preview, motion, locked: game.program, landed, onLand: setLanded }),
    [game.a, game.b, game.initial, game.program, isSorted, preview, motion, landed],
  );
  const { ref, pointer } = usePixelCanvas(draw, { cell: CELL });
  useStillRepaint(ref, draw, pointer);
  usePlayback(game.playing, plan, setGame);

  const round = { setSeed, setGame, setMotion };
  const startSolver = (update) => {
    if (!target) return;
    focus.hold();
    setGame(update(plan));
  };
  const actions = {
    move: (command) => setGame((current) => playerMove(current, command)),
    undo: () => setGame(undoMove),
    shuffle: () => shuffleRound(round, game, seed, size),
    showMe: () => startSolver(showMeUpdate),
    step: () => startSolver(stepUpdate),
    stop: () => {
      focus.hold();
      setGame(stopUpdate);
    },
    pause: () => game.program && !done && setGame(showMeUpdate(plan)),
  };
  useGameKeys({ ...actions, move: (command) => { setPreview(null); actions.move(command); } }, focus.figure);

  const pushTop = (event) => {
    const command = pressedTop(event, game);
    if (command) actions.move(command);
  };

  const canvas = (
    <canvas ref={ref} onClick={pushTop} className="block h-full w-full" role="img" aria-label={describeStacks(game.a, game.b)}>
      Two stacks of bars.
    </canvas>
  );

  return (
    <figure ref={focus.figure} className="m-0 flex w-full min-w-0 flex-col gap-4 text-ink" aria-label="push_swap puzzle">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
        <figcaption className="max-w-[44ch] text-lg leading-snug text-balance sm:text-xl">{GOAL}</figcaption>
        <div className="flex flex-wrap items-center gap-2">
          <SizeChoice size={size} disabled={game.playing} onChoose={(choice) => restartRound(round, seed, choice)} />
          <Button name="New shuffle" shortcut={CONTROL_KEYS.shuffle.toUpperCase()} disabled={game.playing} onClick={actions.shuffle} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
        <Readout count={game.count} target={target} away={outOfPlace(game.a, game.initial.length)} size={game.initial.length} finished={finished} />
        <PlayControls game={game} done={done} ready={Boolean(target)} finished={finished} target={target} control={focus.control} actions={actions} />
      </div>
      <Verdict game={game} done={done} finished={finished} target={target} preview={preview} />
      <Stage size={game.initial.length} stacks={game} canvas={canvas} locked={game.program} onMove={actions.move} onPreview={setPreview} />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <MoveLog moves={game.moves} solver={game.program} />
        <Button name="Undo" shortcut={UNDO_KEYS} disabled={!canUndo(game)} onClick={actions.undo} />
      </div>
      <p role="status" className="sr-only">{announcement(game, target, isSorted)}</p>
    </figure>
  );
}
