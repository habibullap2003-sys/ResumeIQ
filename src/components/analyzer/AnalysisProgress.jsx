import { Check, LoaderCircle, Sparkles } from 'lucide-react'

export default function AnalysisProgress() {
  return (
    <div aria-live="polite" className="analysis-progress">
      <div className="progress-orbit"><Sparkles size={25} /></div>
      <h2>Putting your report together</h2>
      <p>Comparing resume text with the job description locally in your browser.</p>
      <div className="progress-steps"><span><Check size={15} /> Reading your resume</span><span><Check size={15} /> Comparing role keywords</span><span><LoaderCircle className="spin" size={15} /> Preparing suggestions</span></div>
      <small>Demo analysis · No external AI service is used</small>
    </div>
  )
}
