import { useState } from 'react'
import { Check, Copy, Sparkles, X } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../common/Button'
import { requestResumeImprovement } from '../../services/aiApi'

export default function AIImprovement({ resumeId }) {
  const [consent, setConsent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [dismissed, setDismissed] = useState([])
  const [copiedId, setCopiedId] = useState('')

  async function generate() {
    setLoading(true)
    try {
      const result = await requestResumeImprovement({ resumeId, focus: 'experience' })
      setSuggestions(result)
      setDismissed([])
      if (!result.length) toast('The provider found no safe edits it could support with resume evidence.')
    } catch (error) {
      toast.error(error.message || 'AI improvement is unavailable.')
    } finally {
      setLoading(false)
    }
  }

  async function copy(id, text) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      toast.success('Proposal copied. Your resume was not changed.')
    } catch {
      toast.error('Clipboard access is unavailable in this browser.')
    }
  }

  return <section className="panel result-card ai-improvement-card">
    <div className="card-heading"><div className="recommendation-title"><span className="recommendation-icon recommendation-icon-violet"><Sparkles size={18} /></span><div><h2>AI wording proposals</h2><p>Optional provider feedback grounded in your saved resume</p></div></div></div>
    <label className="checkbox-label ai-consent"><input checked={consent} onChange={(event) => setConsent(event.target.checked)} type="checkbox" /><span>I agree to send this resume’s extracted text to the configured AI provider for this request.</span></label>
    <p className="ai-privacy-note">The provider key stays on the server. Proposals include source quotes and are checked against your resume. Nothing is applied automatically.</p>
    <Button disabled={!consent || loading} onClick={generate} size="sm"><Sparkles size={15} /> {loading ? 'Generating…' : 'Generate proposals'}</Button>
    {!!suggestions.length && <div className="ai-suggestions">{suggestions.map((suggestion, index) => dismissed.includes(index) ? null : <article className="ai-suggestion" key={`${suggestion.section}-${suggestion.originalText}`}><div className="ai-suggestion-heading"><strong>{suggestion.section}</strong><span>Proposal</span></div><p className="ai-original"><span>Original</span>{suggestion.originalText}</p><p className="ai-proposed"><span>Suggested</span>{suggestion.suggestedText}</p><blockquote>Evidence: “{suggestion.evidenceQuote}”</blockquote><small>{suggestion.rationale}</small><div className="job-card-actions"><Button onClick={() => copy(`${suggestion.section}-${index}`, suggestion.suggestedText)} size="sm" variant="secondary">{copiedId === `${suggestion.section}-${index}` ? <Check size={14} /> : <Copy size={14} />} Copy proposal</Button><Button aria-label="Dismiss suggestion" onClick={() => setDismissed((current) => [...current, index])} size="sm" variant="ghost"><X size={14} /> Dismiss</Button></div></article>)}</div>}
  </section>
}
