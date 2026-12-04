import { useEffect } from 'react';
import { playStep } from './game.js';

const STEP_MS = 280;

export function usePlayback(playing, plan, setGame) {
  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => setGame((game) => playStep(game, plan)), STEP_MS);
    return () => window.clearInterval(timer);
  }, [playing, plan, setGame]);
}
