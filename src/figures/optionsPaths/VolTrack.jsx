const SIGMA_MIN = 0.05;
const SIGMA_STEP = 0.05;
const SIGMA_CELLS = 18;

function sigmaAt(index) {
  return SIGMA_MIN + Math.min(SIGMA_CELLS - 1, Math.max(0, index)) * SIGMA_STEP;
}

function pointerIndex(event) {
  const box = event.currentTarget.getBoundingClientRect();
  return Math.floor(((event.clientX - box.left) / box.width) * SIGMA_CELLS);
}

function keyStep(key) {
  if (key === "ArrowRight" || key === "ArrowUp") return 1;
  if (key === "ArrowLeft" || key === "ArrowDown") return -1;
  return 0;
}

function cellClass(cell, index) {
  if (cell === index) return "bg-accent";
  if (cell < index) return "bg-ink";
  return "bg-pale";
}

export function VolTrack({ value, onChange }) {
  const index = Math.round((value - SIGMA_MIN) / SIGMA_STEP);

  const handleKeyDown = (event) => {
    const step = keyStep(event.key);
    if (!step) return;
    event.preventDefault();
    onChange(sigmaAt(index + step));
  };

  const handlePointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    onChange(sigmaAt(pointerIndex(event)));
  };

  const handlePointerMove = (event) => {
    if (event.buttons) onChange(sigmaAt(pointerIndex(event)));
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Volatility"
      aria-valuemin={SIGMA_MIN}
      aria-valuemax={SIGMA_MIN + (SIGMA_CELLS - 1) * SIGMA_STEP}
      aria-valuenow={Number(value.toFixed(2))}
      aria-valuetext={value.toFixed(2)}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      className="flex cursor-pointer touch-none gap-[2px] py-1 outline-offset-2 focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink"
    >
      {Array.from({ length: SIGMA_CELLS }, (_, cell) => (
        <span key={cell} className={`block h-[10px] w-[6px] ${cellClass(cell, index)}`} />
      ))}
    </div>
  );
}
