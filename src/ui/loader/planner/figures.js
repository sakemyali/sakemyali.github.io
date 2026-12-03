import { GRID } from '../constants.js'

function innermostTrack(tracks, figure) {
  let holder = null
  for (const track of tracks) {
    if (track.el.contains(figure) && (!holder || holder.el.contains(track.el))) holder = track
  }
  return holder
}

function isFreedByFlood(floods, el) {
  return floods.some((flood) => flood.el === el && flood.freed)
}

export function holdFigures(plan, t) {
  for (const figure of document.querySelectorAll(GRID)) {
    if (plan.heldFigures.has(figure)) continue
    plan.heldFigures.add(figure)
    const holder = innermostTrack(plan.tracks, figure)
    if (holder && holder.fillAt > t && !isFreedByFlood(plan.run.floods, holder.el)) holder.el.dataset.gridWait = ''
  }
}
