import { useEffect, useRef } from "react";
import { Notch } from "../../ui/index.js";
import { Figure } from "../../figures/index.jsx";

function syncDialog(dialog, open) {
  if (open && !dialog.open) dialog.showModal();
  if (!open && dialog.open) dialog.close();
}

export default function PushSwapOverlay({ open, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current) syncDialog(ref.current, open);
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label="push_swap"
      className="m-auto w-[min(1280px,calc(100vw-40px))] max-w-none translate-y-0 bg-page p-6 text-ink opacity-100 transition-[opacity,translate] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] backdrop:bg-ink/60 starting:open:translate-y-4 starting:open:opacity-0 md:p-10"
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <span className="font-mono text-sm text-ink-soft">push_swap: sort it yourself, then see how the solver does it</span>
        <Notch size="sm" tone="pale" onClick={onClose}>
          Close
        </Notch>
      </div>
      {open && <Figure slug="push-swap" size="hero" />}
    </dialog>
  );
}
