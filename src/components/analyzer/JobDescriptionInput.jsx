import { FileText } from 'lucide-react'

const MAX_LENGTH = 10000

export default function JobDescriptionInput({ value, onChange, error }) {
  return (
    <div className="field job-description-field">
      <div className="field-label-row"><label htmlFor="job-description"><span className="field-icon"><FileText size={15} /></span>Job description</label><span className="field-optional">Required</span></div>
      <textarea aria-describedby={error ? 'job-description-error' : 'job-description-hint'} aria-invalid={Boolean(error)} id="job-description" maxLength={MAX_LENGTH} onChange={(event) => onChange(event.target.value)} placeholder="Paste the role description you’re interested in. Include responsibilities, qualifications, and skills…" rows={9} value={value} />
      <div className="textarea-meta">{error ? <span className="field-error" id="job-description-error">{error}</span> : <span className="field-hint" id="job-description-hint">A few paragraphs give the most useful comparison.</span>}<span>{value.length.toLocaleString()} / {MAX_LENGTH.toLocaleString()}</span></div>
    </div>
  )
}
