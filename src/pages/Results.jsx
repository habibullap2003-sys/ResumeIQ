import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Download, FileSearch, Info, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'
import Badge from '../components/common/Badge'
import PageHeader from '../components/common/PageHeader'
import MatchScore from '../components/results/MatchScore'
import SkillComparison from '../components/results/SkillComparison'
import KeywordAnalysis from '../components/results/KeywordAnalysis'
import RecommendationCard from '../components/results/RecommendationCard'
import EmptyState from '../components/common/EmptyState'
import { useApp } from '../hooks/useApp'
import { authApiEnabled } from '../services/authApi'
import { getAnalysisByIdWithApi } from '../services/resumeApi'
import Loader from '../components/common/Loader'
import AIImprovement from '../components/results/AIImprovement'

function RelevanceBar({ label, score, detail }) {
  return <div className="relevance-item"><div className="relevance-label"><span>{label}</span><strong>{score}%</strong></div><div aria-label={`${label} relevance ${score}%`} className="relevance-track" role="img"><span style={{ width: `${score}%` }} /></div><small>{detail}</small></div>
}

export default function Results() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { reports, reportsLoading, activeReport } = useApp()
  const [remoteState, setRemoteState] = useState({ id: null, status: 'idle', report: null })
  const report = useMemo(() => reports.find((item) => item.id === id) || (activeReport?.id === id ? activeReport : null) || (remoteState.status === 'loaded' && remoteState.id === id ? remoteState.report : null), [activeReport, id, remoteState, reports])
  const remoteLoading = authApiEnabled && !reportsLoading && !report && remoteState.id !== id

  useEffect(() => {
    if (!authApiEnabled || reportsLoading || report) return undefined
    let active = true
    getAnalysisByIdWithApi(id)
      .then((result) => { if (active) setRemoteState({ id, status: 'loaded', report: result }) })
      .catch(() => { if (active) setRemoteState({ id, status: 'failed', report: null }) })
    return () => { active = false }
  }, [id, report, reportsLoading])

  if (reportsLoading || remoteLoading) return <Loader />
  if (!report) return <div className="page-stack"><EmptyState action={<Button onClick={() => navigate('/analyzer')}><FileSearch size={16} /> Start an analysis</Button>} description={`This report may have been removed or is no longer available ${authApiEnabled ? 'in your account' : 'in this browser'}.`} title="Report not found" /></div>

  const scoreTone = report.score >= 75 ? 'green' : report.score >= 55 ? 'amber' : 'violet'
  function printReport() {
    window.print()
    toast('Use your browser’s print dialog to save this report.')
  }

  return (
    <div className="page-stack results-page">
      <div className="results-toolbar"><button className="back-link" onClick={() => navigate('/history')} type="button"><ArrowLeft size={16} /> Back to history</button><Button onClick={printReport} variant="secondary"><Download size={16} /> Export report</Button></div>
      <PageHeader description={`${report.fileName} · ${new Date(report.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}`} eyebrow={authApiEnabled ? 'SAVED ANALYSIS REPORT' : 'LOCAL ANALYSIS REPORT'} title="Your role alignment, at a glance." />
      <div className="report-disclaimer"><Info size={16} /><span><strong>ResumeIQ estimated compatibility score</strong> — {report.disclaimer}</span></div>
      <section className="report-hero panel">
        <div className="report-score-block"><MatchScore score={report.score} /><div className="score-summary"><Badge tone={scoreTone}>{authApiEnabled ? 'RESUMEIQ ESTIMATE' : 'LOCAL ESTIMATE'}</Badge><h2>{report.score >= 75 ? 'A strong starting point' : report.score >= 55 ? 'Room to make your fit clearer' : 'A chance to tailor your story'}</h2><p>Your resume and this role share some useful signals. Treat the score as a prompt to review details—not a verdict.</p></div></div>
        <div className="report-relevance"><RelevanceBar detail="Based on experience terms in the extracted text" label="Experience relevance" score={report.experienceRelevance} /><RelevanceBar detail="Based on education terms in the extracted text" label="Education relevance" score={report.educationRelevance} /></div>
      </section>
      {report.categories && <section className="panel result-card"><div className="card-heading"><div><h2>Transparent score breakdown</h2><p>Each category uses a fixed weight; the score is the sum of these points.</p></div></div><div className="relevance-grid">{report.categories.map((category) => <RelevanceBar detail={`${category.score} of ${category.max} points · ${category.explanation || category.detail}${category.evidence?.length ? ` Evidence: ${category.evidence.join(' · ')}.` : ''}${category.missingRequirements?.length ? ` Missing terms: ${category.missingRequirements.join(', ')}.` : ''}`} key={category.name} label={`${category.name} (${category.max}%)`} score={category.max ? Math.round(100 * category.score / category.max) : 0} />)}</div></section>}
      <div className="results-two-column"><SkillComparison matched={report.matchedSkills} missing={report.missingSkills} /><section className="panel result-card strengths-card"><div className="card-heading"><div><h2>Resume strengths</h2><p>Signals worth keeping prominent</p></div></div><ul className="insight-list">{report.strengths.map((item) => <li key={item}><span className="insight-check"><Sparkles size={14} /></span><p>{item}</p></li>)}</ul><div className="weakness-divider" /><h3 className="small-section-heading">Areas to strengthen</h3><ul className="insight-list weakness-list">{report.weaknesses.map((item) => <li key={item}><span className="insight-warning"><Info size={14} /></span><p>{item}</p></li>)}</ul></section></div>
      <KeywordAnalysis matched={report.matchedKeywords} missing={report.missingKeywords} />
      <RecommendationCard report={report} />
      {authApiEnabled && report.resumeId && <AIImprovement resumeId={report.resumeId} />}
      <div className="results-bottom-actions"><span><Sparkles size={14} /> Recommendations are prompts. Keep every detail honest and specific.</span><Button onClick={() => navigate('/analyzer')}><FileSearch size={16} /> Analyze another role</Button></div>
    </div>
  )
}
