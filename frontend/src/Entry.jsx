import { useEffect, useMemo } from "react"

// Cut the entry into pieces, so each film's quote can be lit up where it was written
function splitByQuotes(text, quotes) {
  const found = [...new Set(quotes)]
    .filter(Boolean)
    .map((quote) => ({ quote, start: text.indexOf(quote) }))
    .filter(({ start }) => start >= 0)
    .sort((a, b) => a.start - b.start)

  const pieces = []
  let at = 0
  for (const { quote, start } of found) {
    if (start < at) continue
    if (start > at) pieces.push({ text: text.slice(at, start) })
    pieces.push({ text: quote, quote })
    at = start + quote.length
  }
  if (at < text.length) pieces.push({ text: text.slice(at) })
  return pieces
}

// The finished entry. When `lit` is one of the quotes, the other words step back.
export default function Entry({ ref, text, films, lit, onScroll }) {
  const pieces = useMemo(() => splitByQuotes(text, films.map((film) => film.quote)), [text, films])
  const active = pieces.some((piece) => piece.quote && piece.quote === lit)

  // In a long entry, bring the quote into view
  useEffect(() => {
    if (!active) return
    const page = ref.current
    const quote = page.querySelector('[data-lit="true"]')
    const top = quote.offsetTop - page.scrollTop
    if (top >= 0 && top + quote.offsetHeight < page.clientHeight * 0.85) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    page.scrollTo({ top: quote.offsetTop - page.clientHeight / 3, behavior: still ? "auto" : "smooth" })
  }, [active, lit, ref])

  return (
    <div
      ref={ref}
      className="journal entry"
      role="region"
      aria-label="Your journal entry"
      tabIndex={0}
      data-reading={active}
      onScroll={onScroll}
    >
      {pieces.map((piece, index) => (
        <span key={index} data-lit={active && piece.quote === lit}>
          {piece.text}
        </span>
      ))}
    </div>
  )
}
