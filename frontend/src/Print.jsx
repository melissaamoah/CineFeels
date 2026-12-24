// A movie poster shown as a photo print: paper border, soft light, shadow.
// crossOrigin matches posterColors.js, so the poster is only downloaded once.
export default function Print({ movie }) {
  return (
    <span className="print">
      <span className="print-photo">
        {movie.poster ? <img src={movie.poster} crossOrigin="anonymous" alt="" /> : <span className="print-title">{movie.title}</span>}
      </span>
    </span>
  )
}
