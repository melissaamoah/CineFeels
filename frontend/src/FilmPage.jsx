import { useEffect, useRef } from "react"
import Print from "./Print"

export default function FilmPage({ movie, onClose }) {
  const back = useRef(null)

  useEffect(() => {
    back.current?.focus()
    const onKey = (e) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div
      className="film"
      role="dialog"
      aria-modal="true"
      aria-labelledby="film-title"
      style={{ "--tint": movie.colors.tint, "--accent": movie.colors.accent }}
    >
      <button ref={back} className="link film-back" onClick={onClose}>
        <span aria-hidden="true">←</span> back
      </button>

      <div className="film-body">
        <div className="film-poster">
          <Print movie={movie} />
        </div>
        <div className="film-details">
          <h2 id="film-title" data-long={movie.title.length > 24}>{movie.title}</h2>
          {movie.quote && (
            <figure className="film-quote">
              <figcaption>you wrote</figcaption>
              <blockquote>“{movie.quote}”</blockquote>
            </figure>
          )}
          <p className="film-synopsis">{movie.overview}</p>
        </div>
      </div>
    </div>
  )
}
