import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowRight, Award, FileSearch, Files, TrendingUp } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '../components/common/PageHeader'
import StatCard from '../components/dashboard/StatCard'
import ScoreChart from '../components/dashboard/ScoreChart'
import RecentAnalysis from '../components/dashboard/RecentAnalysis'
import { useApp } from '../hooks/useApp'
import { authApiEnabled } from '../services/authApi'
import { getDashboardWithApi } from '../services/resumeApi'

export default function Dashboard() {
  const { user, reports, openReport, reportsLoading } = useApp()
  const [accountDashboard, setAccountDashboard] = useState(null)
  const navigate = useNavigate()
  useEffect(() => {
    if (!authApiEnabled) return undefined
    let active = true
    getDashboardWithApi()
      .then((summary) => { if (active) setAccountDashboard(summary) })
      .catch((error) => { if (active) { console.error('Unable to load account dashboard data.', error); setAccountDashboard(null) } })
    return () => { active = false }
  }, [])
  const stats = useMemo(() => {
    const scores = reports.map((report) => report.score)
    return {
      count: authApiEnabled ? accountDashboard?.analyses.total ?? null : reports.length,
      resumeCount: authApiEnabled ? accountDashboard?.resumes ?? null : new Set(reports.map((report) => report.fileName)).size,
      average: authApiEnabled
        ? (accountDashboard?.analyses.averageScore == null ? '—' : `${accountDashboard.analyses.averageScore}%`)
        : (scores.length ? `${Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)}%` : '—'),
      best: authApiEnabled
        ? accountDashboard?.analyses.bestScore == null ? '—' : `${accountDashboard.analyses.bestScore}%`
        : scores.length ? `${Math.max(...scores)}%` : '—',
    }
  }, [accountDashboard, reports])
  const firstName = user?.name?.split(' ')[0] || 'there'
  const activities = authApiEnabled ? accountDashboard?.recentActivity ?? [] : reports.slice(0, 3)

  return (
    <div className="page-stack">
      <PageHeader description="A clear view of your resume-to-role reviews and next steps." eyebrow="YOUR WORKSPACE" title={`Good to see you, ${firstName}.`} action={<Link className="button button-primary button-md" to="/analyzer"><FileSearch size={17} /> New analysis</Link>} />
      <div className="stats-grid">
        <StatCard icon={Files} label="Resumes stored" note={authApiEnabled ? 'Files saved to your account' : 'Distinct files in saved reports'} tone="blue" value={reportsLoading || (authApiEnabled && !accountDashboard) ? '…' : stats.resumeCount ?? '—'} />
        <StatCard icon={Activity} label="Completed analyses" note={reportsLoading ? 'Loading account records' : 'Saved ResumeIQ reports'} tone="violet" value={reportsLoading ? '…' : stats.count ?? '—'} />
        <StatCard icon={Award} label="Average score" note={reportsLoading ? 'Loading account records' : 'Across completed analyses'} tone="green" value={reportsLoading ? '…' : stats.average} />
        <StatCard icon={TrendingUp} label="Applications" note={authApiEnabled && accountDashboard ? `${accountDashboard.savedJobs} saved jobs · ${accountDashboard.applications.interviews} interviews` : 'Job tracking is not connected'} tone="amber" value={reportsLoading || (authApiEnabled && !accountDashboard) ? '…' : authApiEnabled ? accountDashboard.applications.total : '—'} />
      </div>
      <div className="dashboard-main-grid">
        <ScoreChart reports={reports} />
        <section className="panel activity-panel">
          <div className="card-heading"><div><h2>Recent activity</h2><p>What you’ve been working on</p></div></div>
          {activities.length ? <div className="activity-list">{activities.map((report) => <div className="activity-item" key={report.id}><span className="activity-dot" /><div><strong>{authApiEnabled ? report.title : 'Analyzed a resume'}</strong><p>{authApiEnabled ? report.name : report.fileName}</p><small>{new Date(report.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></div></div>)}</div> : <div className="activity-empty"><span className="activity-empty-icon"><Activity size={18} /></span><strong>Nothing to report yet</strong><p>Once you complete an analysis, you’ll find it here.</p></div>}
          <Link className="activity-link" to="/history">All activity <ArrowRight size={14} /></Link>
        </section>
      </div>
      <RecentAnalysis onOpen={(report) => { openReport(report); navigate(`/results/${report.id}`) }} reports={reports} />
      <section className="dashboard-note"><span className="dashboard-note-icon"><TrendingUp size={18} /></span><div><strong>Improvement is a process, not a score.</strong><p>Use your reports as prompts for a thoughtful edit. ResumeIQ estimates are not proprietary employer ATS scores.</p></div><Link className="inline-link" to="/settings">Privacy details <ArrowRight size={14} /></Link></section>
    </div>
  )
}
