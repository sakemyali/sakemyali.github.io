import { CONTROL_KEYS } from './keys.js';
import { Button } from './Button.jsx';
import { watchName } from './words.js';

const SHOW = `${CONTROL_KEYS.showMe.toUpperCase()} Space`;
const STEP = CONTROL_KEYS.step;
const ROW = 'flex flex-wrap items-center gap-1 max-sm:w-full';

function solverLabel(game, done) {
  if (!game.program) return 'Show me';
  if (done) return 'Watch again';
  return game.playing ? 'Pause' : 'Play';
}

export function PlayControls({ game, done, ready, finished, target, control, actions }) {
  if (finished && target) {
    return (
      <div className={ROW}>
        <Button ref={control} name={watchName(target)} tone="ink" onClick={actions.showMe} />
        <Button name="Try a new shuffle" onClick={actions.shuffle} />
      </div>
    );
  }
  return (
    <div className={ROW}>
      <Button ref={control} name={solverLabel(game, done)} shortcut={SHOW} tone="ink" disabled={!ready} onClick={actions.showMe} />
      {game.program && !done && <Button name="Step" shortcut={STEP} onClick={actions.step} />}
      {game.program && !done && <Button name="Stop" onClick={actions.stop} />}
      {done && <Button name="Back to my game" onClick={actions.stop} />}
    </div>
  );
}
