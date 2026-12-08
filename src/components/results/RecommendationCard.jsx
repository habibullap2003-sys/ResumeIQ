import { Lightbulb } from 'lucide-react'

export default function RecommendationCard({ report }) {
  return (
    <div className="recommendation-stack">
      <section className="panel result-card recommendation-card"><div className="card-heading"><div className="recommendation-title"><span className="recommendation-icon"><Lightbulb size={18} /></span><div><h2>Suggestions to explore</h2><p>Evidence-based prompts; no candidate claims are generated</p></div></div></div><ul className="recommendation-list">{report.suggestions.map((suggestion, index) => <li key={suggestion}><span>{String(index + 1).padStart(2, '0')}</span><p>{suggestion}</p></li>)}</ul></section>
    </div>
  )
}
