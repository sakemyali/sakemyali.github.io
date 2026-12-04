import { blockById, unwait } from '../../lib/plan.js'
import { settle } from './build.js'
import { GRID, ROUTE } from './constants.js'
import { paint } from './draw/paint.js'
import { isOnScreen } from './geometry.js'
import { clearStage, createStage, disposeStage } from './stage.js'

export function startRouteRun({ canvas, ids, after, done }) {
  const stage = createStage(canvas)
  const tracks = claimRouteTracks(ids, stage)
  spaceRouteTracks(tracks)
  const session = {
    stage,
    tracks,
    done,
    run: { tracks, types: [], pens: [], floods: [], snaps: [], crew: [], fade: ROUTE.fade },
    end: routeEnd(tracks),
    filled: new Set(),
    born: 0,
    raf: 0,
    live: true,
  }
  Promise.resolve(after)
    .catch(() => {})
    .then(() => beginRouteFrames(session))
  return () => stopRouteRun(session)
}

function stopRouteRun(session) {
  session.live = false
  cancelAnimationFrame(session.raf)
  disposeStage(session.stage)
  session.tracks.forEach((track) => unwait(track.el))
}

function claimRouteTracks(ids, stage) {
  const tracks = []
  for (const id of ids) {
    const block = blockById(id)
    if (!block) continue
    if (!isOnScreen(block.el.getBoundingClientRect(), stage.width, stage.height)) {
      unwait(block.el)
      continue
    }
    block.el.dataset.build = 'wait'
    if (block.el.matches(GRID) || block.el.querySelector(GRID)) block.el.dataset.gridWait = ''
    tracks.push({ id, el: block.el, name: block.name })
  }
  return tracks
}

function routeGap(gap, spread, count) {
  if (count <= 1) return 0
  return Math.min(gap, spread / (count - 1))
}

function spaceRouteTracks(tracks) {
  const selfGap = routeGap(ROUTE.selfGap, ROUTE.selfSpread, tracks.length)
  const fillGap = routeGap(ROUTE.fillGap, ROUTE.fillSpread, tracks.length)
  tracks.forEach((track, index) => {
    track.start = index * selfGap
    track.dur = ROUTE.self
    track.fillAt = ROUTE.fillAt + index * fillGap
  })
}

function routeEnd(tracks) {
  const lastFill = tracks.length ? tracks[tracks.length - 1].fillAt : 0
  return lastFill + ROUTE.fill + 0.05
}

function beginRouteFrames(session) {
  if (session.live) session.raf = requestAnimationFrame((now) => onRouteFrame(session, now))
}

function fillDueRouteTracks(session, t) {
  for (const track of session.tracks) {
    if (session.filled.has(track.id) || t < track.fillAt) continue
    session.filled.add(track.id)
    if (track.el.isConnected) settle(track.el, 'fill-quick', ROUTE.fill * 1000 + 1300)
  }
}

function onRouteFrame(session, now) {
  if (!session.born) session.born = now
  const t = (now - session.born) / 1000
  paint(session.stage, session.run, t)
  fillDueRouteTracks(session, t)
  if (t >= session.end) {
    clearStage(session.stage)
    session.done()
    return
  }
  session.raf = requestAnimationFrame((next) => onRouteFrame(session, next))
}
