import { useCallback, useEffect, useRef, useState } from 'react';
import { reducedMotion, usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { PresetChoice } from './PresetChoice.jsx';
import { CommandForm } from './shellPipeline/CommandLine.jsx';
import { describeRun } from './shellPipeline/describe.js';
import { paintLabels, paintRing, paintScene, terminalAt } from './shellPipeline/paint.js';
import { PRESETS } from './shellPipeline/presets.js';
import { regionAt, regionsOf } from './shellPipeline/regions.js';
import { planScene, sceneRows, STEP_MS } from './shellPipeline/scene.js';
import { simulate } from './shellPipeline/simulate.js';
import { useShellRun } from './shellPipeline/useShellRun.js';

const HERO_CELL = 10;
const MINI = { card: { cell: 6, height: 200 }, row: { cell: 5, height: 126 } };
const OPTIONS = PRESETS.map((preset) => ({ label: preset.label, value: preset.label }));
const LOOP_RUNS = PRESETS.map((preset) => simulate(preset.line, preset.heredoc));
const KEYS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

function gridOf(frame, cell) {
  return { cols: Math.floor(frame.width / cell), rows: Math.floor(frame.height / cell) };
}

function sceneFor(cache, run, frame, cell, size) {
  const { cols, rows } = gridOf(frame, cell);
  const key = `${cols}:${rows}`;
  const found = cache.get(run);
  if (found?.key === key) return found.scene;
  const scene = planScene(run, cols, rows, size);
  scene.regions = regionsOf(scene);
  cache.set(run, { key, scene });
  return scene;
}

function Caption() {
  return (
    <figcaption className="mt-3 flex flex-wrap justify-between gap-2 font-mono text-xs uppercase tracking-wider text-ink-soft">
      <span>Point at a block · arrow keys too</span>
      <span>One block per forked process · only the last exit status reaches the shell</span>
    </figcaption>
  );
}

function useCanvasPointer(sceneRef, setHovered) {
  const move = (event) => {
    const regions = sceneRef.current?.regions;
    if (!regions) return;
    const { left, top } = event.currentTarget.getBoundingClientRect();
    setHovered(regionAt(regions, Math.floor((event.clientX - left) / HERO_CELL), Math.floor((event.clientY - top) / HERO_CELL)));
  };
  return { onPointerMove: move, onPointerLeave: () => setHovered(-1) };
}

function Hero() {
  const shell = useShellRun();
  const { run } = shell;
  const [hovered, setHovered] = useState(-1);
  const [selected, setSelected] = useState(-1);
  const cache = useRef(new WeakMap());
  const timing = useRef({ run: null, at: 0 });
  const sceneRef = useRef(null);
  const terminalRef = useRef(null);
  const active = hovered >= 0 ? hovered : selected;
  useEffect(() => setSelected(-1), [run]);

  const draw = useCallback((context, frame) => {
    const scene = sceneFor(cache.current, run, frame, HERO_CELL, 'hero');
    if (timing.current.run !== run) timing.current = { run, at: performance.now() };
    const step = reducedMotion() ? scene.end : Math.floor((performance.now() - timing.current.at) / STEP_MS);
    context.clearRect(0, 0, frame.width, frame.height);
    paintScene(context, HERO_CELL, scene, step);
    const region = scene.regions[active];
    if (region) paintRing(context, HERO_CELL, region.ring ?? region.rect);
    paintLabels(context, HERO_CELL, scene, step);
    sceneRef.current = scene;
    const text = terminalAt(scene, step);
    if (terminalRef.current && terminalRef.current.textContent !== text) terminalRef.current.textContent = text;
  }, [run, active]);
  const { ref, pointer } = usePixelCanvas(draw, { cell: HERO_CELL });
  useStillRepaint(ref, draw, pointer);
  const pointing = useCanvasPointer(sceneRef, setHovered);

  const pick = (event) => {
    const regions = sceneRef.current?.regions ?? [];
    if (event.key === 'Escape') setSelected(-1);
    if (!KEYS[event.key] || !regions.length) return;
    event.preventDefault();
    setSelected((current) => (current < 0 ? (KEYS[event.key] > 0 ? 0 : regions.length - 1) : (current + KEYS[event.key] + regions.length) % regions.length));
  };
  const note = sceneRef.current?.regions[active]?.text ?? '';

  return (
    <figure className="m-0 w-full text-ink">
      <CommandForm line={shell.line} onChange={shell.setLine} onRun={shell.commit} />
      <div className="mt-3">
        <PresetChoice name="Example" presets={OPTIONS} value={shell.preset} onChoose={shell.choose} />
      </div>
      <canvas
        ref={ref}
        className="mt-4 block w-full focus-visible:outline-2 focus-visible:outline-ink"
        style={{ height: sceneRows(run, 'hero') * HERO_CELL }}
        tabIndex={0}
        role="img"
        aria-label={`minishell running ${run.line}. ${describeRun(run)}`}
        onKeyDown={pick}
        {...pointing}
      />
      <pre ref={terminalRef} className="mt-1 min-h-[1.5em] whitespace-pre-wrap break-words font-mono text-xs" style={{ paddingLeft: HERO_CELL }} aria-hidden="true" />
      <p className="min-h-[1.5em] font-mono text-[11px] text-ink-soft" aria-live="polite">{note}</p>
      <Caption />
    </figure>
  );
}

function loopPosition(scenes, time) {
  const total = scenes.reduce((sum, scene) => sum + scene.end, 0);
  let step = Math.floor((time * 1000) / STEP_MS) % total;
  for (const scene of scenes) {
    if (step < scene.end) return { scene, step };
    step -= scene.end;
  }
  return { scene: scenes[0], step: 0 };
}

function Mini({ size }) {
  const spec = MINI[size] ?? MINI.card;
  const cache = useRef(new WeakMap());
  const draw = useCallback((context, frame) => {
    const scenes = LOOP_RUNS.map((run) => sceneFor(cache.current, run, frame, spec.cell, 'mini'));
    const still = reducedMotion() || frame.time === undefined;
    const { scene, step } = still ? { scene: scenes[0], step: scenes[0].end } : loopPosition(scenes, frame.time);
    context.clearRect(0, 0, frame.width, frame.height);
    paintScene(context, spec.cell, scene, step);
  }, [spec.cell]);
  const { ref, pointer } = usePixelCanvas(draw, { cell: spec.cell });
  useStillRepaint(ref, draw, pointer);
  return <canvas ref={ref} className="block w-full" style={{ height: spec.height }} role="img" aria-label="minishell forking one block per command, with bytes moving through the pipes between them and each exit status lighting up" />;
}

export default function ShellPipeline({ size = 'hero' }) {
  return size === 'hero' ? <Hero /> : <Mini size={size} />;
}
