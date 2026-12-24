import { useCallback, useEffect, useLayoutEffect, useRef } from "react"
import Print from "./Print"

const OPEN = { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
const CLOSE = { duration: 320, easing: "cubic-bezier(0.3, 0, 0.2, 1)", fill: "forwards" }

const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

// Where the big poster has to sit to cover the small one on the desk
function placeOver(thumb, poster) {
  const small = thumb.firstElementChild.getBoundingClientRect()
  const big = poster.getBoundingClientRect()
  const x = small.left + small.width / 2 - big.left - big.width / 2
  const y = small.top + small.height / 2 - big.top - big.height / 2
  return {
    translate: `${x}px ${y}px`,
    rotate: getComputedStyle(thumb).rotate,
    scale: `${thumb.offsetWidth / poster.offsetWidth}`,
  }
}

// The poster grows out of its spot on the desk, and shrinks back into it.
// Only position, rotation, scale and opacity move, which browsers draw cheaply.
export default function FilmPage({ movie, getThumb, onClose }) {
  const back = useRef(null)
  const light = useRef(null)
  const poster = useRef(null)
  const details = useRef(null)
  const leaving = useRef(false)
  const pressed = useRef(false) // did the click start on the background

  useLayoutEffect(() => {
    const thumb = getThumb()
    if (!thumb || isStill()) return
    const { rotate } = getComputedStyle(poster.current)
    const animations = [
      poster.current.animate([placeOver(thumb, poster.current), { translate: "0px 0px", rotate, scale: "1" }], OPEN),
      light.current.animate({ opacity: [0, 1] }, { duration: 300, easing: "ease-out" }),
      ...[details, back].map((el) =>
        el.current.animate({ opacity: [0, 1] }, { duration: 300, delay: 140, easing: "ease-out", fill: "backwards" })
      ),
    ]
    return () => animations.forEach((animation) => animation.cancel())
  }, [getThumb])

  const leave = useCallback(async () => {
    if (leaving.current) return
    leaving.current = true
    const thumb = getThumb()
    if (thumb && !isStill()) {
      // Start from wherever things are now, in case the page is still opening
      const parts = [light, details, back].map((el) => [el.current, getComputedStyle(el.current).opacity])
      const { translate, rotate, scale } = getComputedStyle(poster.current)
      const from = {
        translate: translate === "none" ? "0px 0px" : translate,
        rotate,
        scale: scale === "none" ? "1" : scale,
      }
      poster.current.getAnimations().forEach((animation) => animation.cancel())
      const landing = poster.current.animate([from, placeOver(thumb, poster.current)], CLOSE)
      parts.forEach(([el, opacity], i) =>
        el.animate({ opacity: [opacity, 0] }, { ...CLOSE, duration: i === 0 ? CLOSE.duration : 140 })
      )
      await landing.finished.catch(() => {})
    }
    onClose()
  }, [getThumb, onClose])

  useEffect(() => {
    back.current?.focus()
    const onKey = (e) => e.key === "Escape" && leave()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [leave])

  // Clicking around the poster and text goes back. The press has to start on the
  // background too, so dragging to select text doesn't close the page.
  const isBackground = (e) => ![poster, details].some((el) => el.current.contains(e.target))
  const onPress = (e) => {
    pressed.current = isBackground(e)
  }
  const onBackgroundClick = (e) => {
    if (pressed.current && isBackground(e)) leave()
  }

  return (
    <div
      className="film"
      role="dialog"
      aria-modal="true"
      aria-labelledby="film-title"
      onPointerDown={onPress}
      onClick={onBackgroundClick}
      style={{ "--tint": movie.colors.tint, "--accent": movie.colors.accent }}
    >
      <div ref={light} className="film-light" aria-hidden="true" />
      <button ref={back} className="link film-back" onClick={leave}>
        <span className="arrow" aria-hidden="true">←</span> back
      </button>

      <div className="film-body">
        <div ref={poster} className="film-poster">
          <Print movie={movie} />
        </div>
        <div ref={details} className="film-details">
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
