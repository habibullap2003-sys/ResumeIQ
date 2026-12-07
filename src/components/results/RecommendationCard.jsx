import { Check, Copy, Lightbulb, Sparkles } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'

export default function RecommendationCard({ report }) {
  const [copied, setCopied] = useState(false)
  async function copySummary() {
    try {
      await navigator.clipboard.writeText(report.summary)
      setCopied(true)
      toast.success('Summary copied.')
      window.setTimeout(() => setCopied(false), 1800)
    } catch (error) {
      console.error('Unable to copy the suggested summary.', error)
      toast.error('Clipboard access is unavailable in this browser.')
    }
  }

  return (
    <div className="recommendation-stack">
      <section className="panel result-card recommendation-card"><div className="card-heading"><div className="recommendation-title"><span className="recommendation-icon"><Lightbulb size={18} /></span><div><h2>Suggestions to explore</h2><p>Practical prompts, not instructions</p></div></div></div><ul className="recommendation-list">{report.suggestions.map((suggestion, index) => <li key={suggestion}><span>{String(index + 1).padStart(2, '0')}</span><p>{suggestion}</p></li>)}</ul></section>
      <section className="panel result-card summary-card"><div className="card-heading"><div className="recommendation-title"><span className="recommendation-icon recommendation-icon-violet"><Sparkles size={18} /></span><div><h2>Suggested professional summary</h2><p>A starting point to adapt in your own voice</p></div></div><button aria-label="Copy suggested summary" className="icon-button copy-button" onClick={copySummary} title="Copy summary" type="button">{copied ? <Check size={17} /> : <Copy size={17} />}</button></div><blockquote>{report.summary}</blockquote><div className="summary-notice"><Sparkles size={14} /> Edit for accuracy and make the wording your own.</div></section>
      <section className="panel result-card bullets-card"><div className="card-heading"><div><h2>Sample achievement bullets</h2><p>Example structures—replace with your real outcomes</p></div></div><ul className="bullet-suggestions">{report.improvedBullets.map((bullet) => <li key={bullet}><span><Check size={14} /></span><p>{bullet}</p></li>)}</ul></section>
    </div>
  )
}
