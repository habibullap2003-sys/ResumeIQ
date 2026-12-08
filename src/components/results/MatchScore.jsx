export default function MatchScore({ score }) {
  const circumference = 2 * Math.PI * 43
  const offset = circumference - (score / 100) * circumference
  return (
    <div aria-label={`Deterministic match score ${score} out of 100`} className="match-score-ring" role="img">
      <svg aria-hidden="true" viewBox="0 0 100 100">
        <circle className="score-track" cx="50" cy="50" r="43" />
        <circle className="score-progress" cx="50" cy="50" r="43" style={{ strokeDasharray: circumference, strokeDashoffset: offset }} />
      </svg>
      <div className="score-center"><strong>{score}</strong><span>out of 100</span></div>
    </div>
  )
}
