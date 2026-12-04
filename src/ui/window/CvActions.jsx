const CV_PDF = '/cv.pdf'

const VIEWS = [
  { key: 'fit', name: 'Fit' },
  { key: 'actual', name: 'Actual size' },
]

function ViewButton({ view, chosen, onView }) {
  const on = view.key === chosen
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onView(view.key)}
      className={`h-8 cursor-pointer border px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${on ? 'border-ink bg-ink text-page' : 'border-line bg-page text-ink hover:border-ink'}`}
    >
      {view.name}
    </button>
  )
}

export function CvActions({ view, onView }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 font-mono text-xs md:w-44 md:flex-col md:items-start">
      <a href={CV_PDF} download className="notch relative inline-flex h-10 items-center justify-center bg-ink px-5 whitespace-nowrap text-page hover:bg-ink-soft">
        Download PDF ↓
      </a>
      <a href={CV_PDF} target="_blank" rel="noreferrer" className="whitespace-nowrap text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
        Open in a new tab ↗
      </a>
      <div role="group" aria-label="Page size" className="flex gap-1 md:mt-2">
        {VIEWS.map((item) => (
          <ViewButton key={item.key} view={item} chosen={view} onView={onView} />
        ))}
      </div>
    </div>
  )
}
