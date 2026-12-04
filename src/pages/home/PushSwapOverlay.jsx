import { WindowShell } from "../../ui/WindowShell.jsx";
import { gridTransition } from "../../ui/window/transitions/grid.js";
import { Figure } from "../../figures/index.jsx";

export default function PushSwapOverlay({ request, onClosed }) {
  return (
    <WindowShell request={request} transition={gridTransition} name="push_swap" panelClassName="md:w-[min(1180px,calc(100vw-112px))]" seams onClosed={onClosed}>
      <Figure slug="push-swap" size="hero" />
    </WindowShell>
  );
}
