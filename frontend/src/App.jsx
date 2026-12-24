import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import Entry from "./Entry"
import FilmPage from "./FilmPage"
import Print from "./Print"
import { posterColors } from "./posterColors"

const API = "http://127.0.0.1:8000"
const MIN_LENGTH = 10
const MIN_WAIT = 1000 // long enough for the light to finish changing

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function findFilms(text) {
  const response = await fetch(`${API}/recommend`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  })
  if (!response.ok) throw new Error(`Request failed: ${response.status}`)
  const { recommendations } = await response.json()

  // Load the posters and read their colors before anything drops onto the page
  return Promise.all(
    recommendations.map(async (movie) => {
      const poster = movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : null
      const colors = await posterColors(poster)
      return { ...movie, poster, colors }
    })
  )
}

export default function App() {
  const [journal, setJournal] = useState("")
  const [phase, setPhase] = useState("write") // write, waiting, reply
  const [films, setFilms] = useState([])
  const [open, setOpen] = useState(null) // which film page is open
  const [near, setNear] = useState(null) // the poster being pointed at
  const [message, setMessage] = useState("")
  const [moreBelow, setMoreBelow] = useState(false)
  const page = useRef(null)
  const posters = useRef([])
  const reply = useRef(null)
  const scrolled = useRef(0)

  const checkScroll = useCallback(() => {
    const el = page.current
    if (!el) return
    scrolled.current = el.scrollTop
    setMoreBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 90)
  }, [])

  useEffect(() => {
    checkScroll()
    window.addEventListener("resize", checkScroll)
    return () => window.removeEventListener("resize", checkScroll)
  }, [journal, checkScroll])

  // The finished entry takes the place of the text box, so keep its scroll position.
  // On phones the films land below the page, so bring them into view.
  useLayoutEffect(() => {
    if (phase !== "reply") return
    page.current.scrollTop = scrolled.current
    if (!window.matchMedia("(max-width: 860px)").matches) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    reply.current.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" })
  }, [phase])

  const send = async () => {
    if (phase !== "write") return
    if (journal.trim().length < MIN_LENGTH) {
      setMessage("write a little more, and we’ll find you something.")
      page.current.focus()
      return
    }
    setMessage("")
    setPhase("waiting")
    try {
      const [found] = await Promise.all([findFilms(journal), wait(MIN_WAIT)])
      if (found.length === 0) {
        setMessage("we couldn’t find the right film for this one. try adding a little more.")
        setPhase("write")
        return
      }
      setFilms(found)
      setPhase("reply")
    } catch (error) {
      console.error(error)
      setMessage("something went wrong on our side. your words are still here, try sending again.")
      setPhase("write")
    }
  }

  const writeAnother = () => {
    setJournal("")
    setFilms([])
    setNear(null)
    setPhase("write")
    window.scrollTo(0, 0)
  }

  const closeFilm = useCallback(() => {
    flushSync(() => setOpen(null))
    posters.current[open]?.focus()
  }, [open])

  const getThumb = useCallback(() => posters.current[open], [open])

  const light = phase === "write" ? (journal ? "warm" : "dim") : "cool"
  const empty = journal.trim() === ""

  return (
    <div className="room" data-light={light}>
      <div className="glow glow-amber" aria-hidden="true" />
      <div className="glow glow-blue" aria-hidden="true" />

      <div className="desk" inert={open !== null}>
        <header className="brand">
          <h1>Cinefeels</h1>
          <p>films that you need.</p>
        </header>

        <main className="stage">
          <div className="paper" data-more={moreBelow}>
            {phase === "reply" ? (
              <Entry ref={page} text={journal} films={films} lit={films[near]?.quote} onScroll={checkScroll} />
            ) : (
              <textarea
                ref={page}
                className="journal"
                aria-label="Your journal entry"
                placeholder="start writing how you feel, we’ll find a film..."
                value={journal}
                readOnly={phase !== "write"}
                onScroll={checkScroll}
                onChange={(e) => {
                  setJournal(e.target.value)
                  setMessage("")
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) send()
                }}
              />
            )}
          </div>

          {phase === "reply" && (
            <div ref={reply} className="posters">
              {films.map((movie, index) => (
                <button
                  key={movie.title + index}
                  ref={(el) => {
                    posters.current[index] = el
                  }}
                  className={`poster poster-${index + 1}`}
                  aria-label={`Read about ${movie.title}`}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setNear(index)}
                  onPointerLeave={() => setNear(null)}
                  onFocus={(e) => e.target.matches(":focus-visible") && setNear(index)}
                  onBlur={() => setNear(null)}
                  onClick={() => {
                    setNear(null)
                    setOpen(index)
                  }}
                >
                  <span className="poster-inner" data-open={open === index}>
                    <Print movie={movie} />
                  </span>
                </button>
              ))}
              <p className="first-pick">start with this one.</p>
            </div>
          )}

          <div className="actions">
            {phase === "reply" ? (
              <button className="link" onClick={writeAnother}>
                write another <span className="arrow" aria-hidden="true">→</span>
              </button>
            ) : (
              <button className="link" onClick={send} disabled={phase === "waiting"} data-quiet={empty} data-waiting={phase === "waiting"}>
                {phase === "waiting" ? (
                  "finding your films..."
                ) : (
                  <>
                    send <span className="arrow" aria-hidden="true">→</span>
                  </>
                )}
              </button>
            )}
            <p className="message" role="status">
              {message}
              {phase === "reply" && <span className="sr-only">your films are here.</span>}
            </p>
          </div>
        </main>
      </div>

      {open !== null && <FilmPage movie={films[open]} getThumb={getThumb} onClose={closeFilm} />}
    </div>
  )
}
