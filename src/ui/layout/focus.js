export function focusHeading() {
  const heading = document.querySelector('#content h1')
  if (!heading) return
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
  heading.focus({ preventScroll: true })
}

function rowLink(box) {
  if (!box) return null
  return box.matches('a[href]') ? box : box.querySelector('a[href]')
}

export function focusRowLink(box) {
  const link = rowLink(box)
  if (link) link.focus({ preventScroll: true })
}
