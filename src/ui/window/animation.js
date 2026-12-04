const MS_PER_SECOND = 1000

function playFrames(duration, draw) {
  let cancel
  const finished = new Promise((resolve, reject) => {
    const start = performance.now()
    let frame
    cancel = () => {
      if (frame !== undefined) cancelAnimationFrame(frame)
      resolve()
    }
    function tick(now) {
      const elapsed = Math.max(0, (now - start) / MS_PER_SECOND)
      try {
        draw(Math.min(duration, elapsed))
        if (elapsed >= duration) resolve()
        else frame = requestAnimationFrame(tick)
      } catch (error) {
        reject(error)
      }
    }
    if (duration) frame = requestAnimationFrame(tick)
    else resolve()
  })
  return { finished, cancel }
}

export function animate(draw, from, to) {
  let position = from
  const direction = Math.sign(to - from)
  const run = playFrames(Math.abs(to - from), (elapsed) => {
    position = from + direction * elapsed
    draw(position)
  })
  function reverse() {
    run.cancel()
    return animate(draw, position, from)
  }
  return { ...run, reverse }
}
