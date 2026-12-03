import { flushSync } from 'react-dom'
import { armRoute } from '../../lib/plan.js'
import { dedupeNames, namedElements, setMorphKey } from '../../lib/morph.js'
import { focusHeading, focusRowLink } from './focus.js'
import { centreOn, isOnScreen } from './scroll.js'

const MORPH_PARTS = ['box', 'figure', 'title']

function scrollAfterSwap(transition, box) {
  if (transition.saved != null) {
    window.scrollTo(0, transition.saved)
    return
  }
  if (transition.location.hash) {
    window.scrollTo(0, window.scrollY)
    return
  }
  if (box) {
    centreOn(box)
    return
  }
  window.scrollTo(0, 0)
}

function fadeOffscreenMorph(transition) {
  transition.root.dataset.morph = 'fade'
  for (const part of MORPH_PARTS) {
    for (const element of namedElements(transition.fromKey, part)) {
      transition.restore.push([element, element.style.viewTransitionName])
      element.style.viewTransitionName = 'none'
    }
  }
}

function focusAfterSwap(transition, box) {
  if (transition.mode === 'back') focusRowLink(box, transition.fromPath)
  else focusHeading()
}

function armBuild(transition) {
  const opening = transition.mode === 'open' && transition.viewTransition
  armRoute(opening ? transition.viewTransition.finished : null)
}

export function swapView(transition) {
  if (transition.build) armBuild(transition)
  flushSync(() => {
    setMorphKey(transition.key)
    transition.setView(transition.next)
  })
  const box = transition.mode === 'back' ? namedElements(transition.fromKey, 'box')[0] : null
  scrollAfterSwap(transition, box)
  if (transition.viewTransition) {
    if (box && !isOnScreen(box)) fadeOffscreenMorph(transition)
    transition.restore = transition.restore.concat(dedupeNames())
  }
  focusAfterSwap(transition, box)
}

function restoreNames(pairs) {
  pairs.forEach(([element, name]) => {
    element.style.viewTransitionName = name
  })
}

function endViewTransition(transition, stripped) {
  delete transition.root.dataset.morph
  restoreNames(stripped.concat(transition.restore))
}

export function runViewTransition(transition) {
  const stripped = dedupeNames()
  transition.root.dataset.morph = transition.mode
  transition.viewTransition = document.startViewTransition(() => swapView(transition))
  transition.next.settled = transition.viewTransition.finished
  transition.viewTransition.ready.catch(() => {})
  transition.viewTransition.finished
    .finally(() => endViewTransition(transition, stripped))
    .catch(() => {})
}
