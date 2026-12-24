// A movie poster shown as a photo print: paper border, soft light, shadow.
export default function Print({ movie }) {
  return (
    <span className="print">
      <span className="print-photo">
        {movie.poster ? <img src={movie.poster} alt="" /> : <span className="print-title">{movie.title}</span>}
      </span>
    </span>
  )
}
