import { ArrowRight, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'
import EmptyState from '../common/EmptyState'

export default function RecentAnalysis({ reports, onOpen }) {
  const recent = reports.slice(0, 4)
  return (
    <section className="panel recent-panel">
      <div className="card-heading">
        <div><h2>Recent analyses</h2><p>Your latest resume-to-role reviews</p></div>
        <Link className="inline-link small-link" to="/history">View history <ArrowRight size={14} /></Link>
      </div>
      {recent.length ? (
        <div className="recent-list">
          {recent.map((report) => <button className="recent-row" key={report.id} onClick={() => onOpen(report)} type="button"><span className="recent-file-icon"><FileText size={17} /></span><span className="recent-file-copy"><strong>{report.fileName}</strong><small>{new Date(report.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</small></span><span className={`score-pill ${report.score >= 75 ? 'score-pill-good' : 'score-pill-mid'}`}>{report.score}%</span><ArrowRight className="recent-arrow" size={15} /></button>)}
        </div>
      ) : (
        <EmptyState action={<Link className="inline-link" to="/analyzer">Start your first analysis <ArrowRight size={15} /></Link>} description="Your saved reports will appear here, ready to revisit." title="No analyses yet" />
      )}
    </section>
  )
}
