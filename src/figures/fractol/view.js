export const ZOOM_STEP = 1.42;
export const LIMIT_START = 42;
export const LIMIT_MIN = 42;
export const LIMIT_MAX = 4200;
export const LIMIT_STEP = 10;
export const LAUNCH = { x: -1.21, y: -1.21, span: 700 / 300 };

export function fitView(width, height, box) {
  const side = Math.min(width, height);
  const span = Math.max((box.w * side) / width, (box.h * side) / height);
  return { x: box.x + box.w / 2 - (span * width) / side / 2, y: box.y + box.h / 2 - (span * height) / side / 2, span };
}

export function toPlane(view, fx, fy) {
  return { x: view.x + fx * view.span, y: view.y + fy * view.span };
}

export function zoomAt(view, fx, fy, direction) {
  const span = direction > 0 ? view.span / ZOOM_STEP : view.span * ZOOM_STEP;
  const fixed = toPlane(view, fx, fy);
  return { x: fixed.x - fx * span, y: fixed.y - fy * span, span };
}

export function nextLimit(limit, direction) {
  if (direction > 0) return limit <= LIMIT_MAX - LIMIT_STEP ? limit + LIMIT_STEP : limit;
  return limit >= LIMIT_MIN + LIMIT_STEP ? limit - LIMIT_STEP : limit;
}

export function zoomState(state, fx, fy, direction) {
  return { ...state, view: zoomAt(state.view, fx, fy, direction), limit: nextLimit(state.limit, direction), depth: state.depth + Math.sign(direction) };
}

export function launchState() {
  return { view: LAUNCH, limit: LIMIT_START, depth: 0 };
}
