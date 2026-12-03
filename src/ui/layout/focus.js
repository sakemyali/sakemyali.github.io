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

function linkTo(pathname) {
  return document.querySelector(`#content a[href="${CSS.escape(pathname)}"]`)
}

export function focusRowLink(box, fromPath) {
  const link = rowLink(box) || linkTo(fromPath)
  if (link) link.focus({ preventScroll: true })
}
