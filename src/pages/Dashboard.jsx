import { useMemo } from 'react'
import { Activity, ArrowRight, Award, FileSearch, Files, TrendingUp } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '../components/common/PageHeader'
import StatCard from '../components/dashboard/StatCard'
import ScoreChart from '../components/dashboard/ScoreChart'
import RecentAnalysis from '../components/dashboard/RecentAnalysis'
import { useApp } from '../hooks/useApp'

export default function Dashboard() {
  const { user, reports, openReport } = useApp()
  const navigate = useNavigate()
  const stats = useMemo(() => {
    const scores = reports.map((report) => report.score)
    return {
      count: reports.length,
      average: scores.length ? `${Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)}%` : '—',
      best: scores.length ? `${Math.max(...scores)}%` : '—',
    }
  }, [reports])
  const firstName = user?.name?.split(' ')[0] || 'there'
  const activities = reports.slice(0, 3)

  return (
    <div className="page-stack">
      <PageHeader description="A clear view of your resume-to-role reviews and next steps." eyebrow="YOUR WORKSPACE" title={`Good to see you, ${firstName}.`} action={<Link className="button button-primary button-md" to="/analyzer"><FileSearch size={17} /> New analysis</Link>} />
      <div className="stats-grid">
        <StatCard icon={Files} label="Total analyses" note="Saved in this browser" tone="blue" value={stats.count} />
        <StatCard icon={Activity} label="Average match score" note={reports.length ? 'Across your saved reports' : 'No reports to compare yet'} tone="violet" value={stats.average} />
        <StatCard icon={Award} label="Best match score" note="Your strongest role alignment" tone="green" value={stats.best} />
        <StatCard icon={TrendingUp} label="Resume improvement" note={reports.length > 1 ? 'Compare saved reports over time' : 'Build a trend with more reviews'} tone="amber" value={reports.length > 1 ? `${reports[0].score - reports[reports.length - 1].score >= 0 ? '+' : ''}${reports[0].score - reports[reports.length - 1].score} pts` : 'Getting started'} />
      </div>
      <div className="dashboard-main-grid">
        <ScoreChart reports={reports} />
        <section className="panel activity-panel">
          <div className="card-heading"><div><h2>Recent activity</h2><p>What you’ve been working on</p></div><span className="activity-live"><i /> LIVE</span></div>
          {activities.length ? <div className="activity-list">{activities.map((report) => <div className="activity-item" key={report.id}><span className="activity-dot" /><div><strong>Analyzed a resume</strong><p>{report.fileName}</p><small>{new Date(report.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></div></div>)}</div> : <div className="activity-empty"><span className="activity-empty-icon"><Activity size={18} /></span><strong>Nothing to report yet</strong><p>Once you complete an analysis, you’ll find it here.</p></div>}
          <Link className="activity-link" to="/history">All activity <ArrowRight size={14} /></Link>
        </section>
      </div>
      <RecentAnalysis onOpen={(report) => { openReport(report); navigate(`/results/${report.id}`) }} reports={reports} />
      <section className="dashboard-note"><span className="dashboard-note-icon"><TrendingUp size={18} /></span><div><strong>Improvement is a process, not a score.</strong><p>Use your reports as prompts for a thoughtful edit. Results are simulated and are not an actual ATS score.</p></div><Link className="inline-link" to="/settings">Privacy details <ArrowRight size={14} /></Link></section>
    </div>
  )
}
