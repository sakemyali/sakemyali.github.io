export const CV_SOURCES = '/cv-816.avif 816w, /cv.avif 1632w'
export const CV_SIZES = { fit: '(max-width: 767px) 100vw, 816px', actual: '816px' }

export function preloadCv() {
  const image = new Image()
  image.sizes = CV_SIZES.fit
  image.srcset = CV_SOURCES
}
