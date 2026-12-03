import { ACCENT, BUTTONS, FIGURES, INK } from '../constants.js'
import { areaOf } from '../geometry.js'

export function trackName(el) {
  if (el.dataset.part) return el.dataset.part
  if (el.matches(FIGURES)) return 'Figure'
  const label = el.querySelector('.sr-only')?.textContent || el.getAttribute('aria-label') || el.textContent || ''
  const text = label.trim().replace(/\s+/g, ' ')
  if (text.length > 22) return `${text.slice(0, 21)}…`
  return text || el.tagName.toLowerCase()
}

function solidBackground(el) {
  const background = getComputedStyle(el).backgroundColor
  if (!background || background === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(background)) return null
  return background
}

export function collectParts(elements, limit) {
  const parts = []
  for (const el of elements) {
    if (parts.some((part) => part.contains(el))) continue
    parts.push(el)
    if (parts.length >= limit) break
  }
  return parts
}

export function collectCandidates(block, elements) {
  const candidates = []
  const heading = elements.find((el) => el.matches('h1'))
  if (heading) candidates.push({ kind: 'typebox', el: heading })
  const subheading = elements.find((el) => el.matches('h2, h3'))
  if (subheading) candidates.push({ kind: 'typeclick', el: subheading })
  addFigureCandidates(candidates, elements)
  for (const button of elements.filter((el) => el.matches(BUTTONS))) candidates.push({ kind: 'paint', el: button, colour: solidBackground(button) || INK, alpha: 1, pick: false })
  for (const rule of elements.filter((el) => el.tagName === 'HR' && el.offsetWidth >= 40)) candidates.push({ kind: 'pen', el: rule })
  if (block.el.hasAttribute('data-topbar')) addTopbarCandidates(candidates, elements)
  return candidates
}

function addFigureCandidates(candidates, elements) {
  for (const figure of elements.filter((el) => el.matches(FIGURES) && areaOf(el) >= 4000)) {
    if (candidates.some((candidate) => candidate.el.contains(figure) || figure.contains(candidate.el))) continue
    candidates.push({ kind: 'paint', el: figure, colour: ACCENT, alpha: 0.32, pick: true })
  }
}

function addTopbarCandidates(candidates, elements) {
  const named = elements.filter((el) => el.dataset.part)
  if (named[1]) candidates.push({ kind: 'nudge', el: named[1] })
  if (named[0]) candidates.push({ kind: 'frame', el: named[0] })
}

export function trimCandidates(candidates, members, limit) {
  let extra = 0
  for (const candidate of [...candidates]) {
    if (members.includes(candidate.el)) continue
    if (extra >= limit) {
      candidates.splice(candidates.indexOf(candidate), 1)
      continue
    }
    members.push(candidate.el)
    extra++
  }
}
