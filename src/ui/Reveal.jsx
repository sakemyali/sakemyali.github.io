const WORD_SPREAD = 0.2
const DELAY_SCALE = 0.5

function isBlank(part) {
  return !part || /^\s+$/.test(part)
}

function splitWords(text) {
  const words = []
  let charIndex = 0
  for (const part of text.split(/(\s+)/)) {
    if (isBlank(part)) {
      words.push(part)
      continue
    }
    const chars = [...part].map((char, offset) => ({ char, index: charIndex + offset }))
    charIndex += chars.length
    words.push(chars)
  }
  return words
}

function charDelay(base, index, count) {
  const progress = count > 1 ? index / (count - 1) : 0
  return `${(base + WORD_SPREAD * progress).toFixed(3)}s`
}

function renderWord(word, wordIndex, base, count) {
  if (typeof word === 'string') return word
  return (
    <span key={wordIndex} className="reveal-word">
      {word.map(({ char, index }, charOffset) => (
        <span key={charOffset} className="reveal-char" style={{ '--d': charDelay(base, index, count) }}>
          {char}
        </span>
      ))}
    </span>
  )
}

export function Reveal({ as = 'span', className, children, delay = 0 }) {
  const Tag = as
  const base = DELAY_SCALE * delay

  if (typeof children !== 'string' && typeof children !== 'number') {
    return (
      <Tag className={className}>
        <span className="reveal-char" style={{ '--d': `${base.toFixed(3)}s` }}>
          {children}
        </span>
      </Tag>
    )
  }

  const text = String(children)
  const count = Math.max(1, text.replace(/\s/g, '').length)

  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{splitWords(text).map((word, wordIndex) => renderWord(word, wordIndex, base, count))}</span>
    </Tag>
  )
}
