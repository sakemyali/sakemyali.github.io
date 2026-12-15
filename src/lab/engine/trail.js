export const TRAIL_ATTRIBUTE = 'data-trail'

export function isTrailOff() {
  return globalThis.document?.documentElement?.getAttribute(TRAIL_ATTRIBUTE) === 'off'
}
