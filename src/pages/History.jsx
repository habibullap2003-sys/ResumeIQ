import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, CalendarDays, Eye, FileSearch, Search, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import Badge from '../components/common/Badge'
import Button from '../components/common/Button'
import EmptyState from '../components/common/EmptyState'
import Modal from '../components/common/Modal'
import PageHeader from '../components/common/PageHeader'
import { useApp } from '../hooks/useApp'

const PAGE_SIZE = 6

export default function History() {
  const { reports, deleteAnalysis, openReport } = useApp()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [scoreFilter, setScoreFilter] = useState('all')
  const [sortNewest, setSortNewest] = useState(true)
  const [page, setPage] = useState(1)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filtered = useMemo(() => {
    const results = reports.filter((report) => {
      const matchesQuery = report.fileName.toLowerCase().includes(query.trim().toLowerCase())
      const matchesScore = scoreFilter === 'all'
        || (scoreFilter === 'high' && report.score >= 75)
        || (scoreFilter === 'medium' && report.score >= 55 && report.score < 75)
        || (scoreFilter === 'low' && report.score < 55)
      return matchesQuery && matchesScore
    })
    return results.sort((a, b) => sortNewest
      ? new Date(b.createdAt) - new Date(a.createdAt)
      : new Date(a.createdAt) - new Date(b.createdAt))
  }, [query, reports, scoreFilter, sortNewest])
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  function updateQuery(value) {
    setQuery(value)
    setPage(1)
  }

  function confirmDelete() {
    if (!deleteTarget) return
    deleteAnalysis(deleteTarget.id)
    setDeleteTarget(null)
    toast.success('Report deleted.')
  }

  return (
    <div className="page-stack">
      <PageHeader description="Find and revisit reports saved in this browser." eyebrow="YOUR WORKSPACE" title="Analysis history" action={<Button onClick={() => navigate('/analyzer')}><FileSearch size={16} /> New analysis</Button>} />
      {reports.length ? <>
        <section className="panel history-panel">
          <div className="history-toolbar">
            <label className="history-search"><Search size={17} /><input aria-label="Search analysis history" onChange={(event) => updateQuery(event.target.value)} placeholder="Search resume files…" type="search" value={query} /></label>
            <div className="history-filters"><label htmlFor="score-filter">Match score</label><select id="score-filter" onChange={(event) => { setScoreFilter(event.target.value); setPage(1) }} value={scoreFilter}><option value="all">All scores</option><option value="high">Strong · 75+</option><option value="medium">Developing · 55–74</option><option value="low">Early · below 55</option></select><button className="sort-button" onClick={() => setSortNewest(!sortNewest)} type="button"><CalendarDays size={15} />{sortNewest ? 'Newest first' : 'Oldest first'}{sortNewest ? <ArrowDown size={14} /> : <ArrowUp size={14} />}</button></div>
          </div>
          {pageItems.length ? <>
            <div className="table-scroll"><table className="history-table"><thead><tr><th>Resume</th><th>Analyzed</th><th>Match score</th><th><span className="visually-hidden">Actions</span></th></tr></thead><tbody>{pageItems.map((report) => <tr key={report.id}><td><span className="table-file"><span><FileSearch size={17} /></span><strong title={report.fileName}>{report.fileName}</strong></span></td><td>{new Date(report.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</td><td><Badge tone={report.score >= 75 ? 'green' : report.score >= 55 ? 'amber' : 'violet'}>{report.score}% · Demo</Badge></td><td><div className="table-actions"><button aria-label={`View report for ${report.fileName}`} className="icon-button" onClick={() => { openReport(report); navigate(`/results/${report.id}`) }} title="View report" type="button"><Eye size={16} /></button><button aria-label={`Delete report for ${report.fileName}`} className="icon-button icon-button-danger" onClick={() => setDeleteTarget(report)} title="Delete report" type="button"><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div>
            <div className="history-pagination"><span>Showing {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} reports</span><div><button aria-label="Previous page" className="pagination-button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} type="button">Previous</button><span className="pagination-current">{currentPage} / {pageCount}</span><button aria-label="Next page" className="pagination-button" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} type="button">Next</button></div></div>
          </> : <EmptyState description="Try a different search term or score range." title="No reports match your filters" />}
        </section>
        <p className="history-note"><ArrowUpDown size={14} /> Your reports are stored locally in this browser only.</p>
      </> : <section className="panel history-empty-panel"><EmptyState action={<Button onClick={() => navigate('/analyzer')}><FileSearch size={16} /> Start your first analysis</Button>} description="Once you analyze a resume, your simulated reports will be saved here for you to revisit." title="Your history starts here" /></section>}
      <Modal onClose={() => setDeleteTarget(null)} open={Boolean(deleteTarget)} title="Delete this report?">
        <p className="modal-copy">This removes the report for <strong>{deleteTarget?.fileName}</strong> from this browser. You can’t undo this action.</p>
        <div className="modal-actions"><Button onClick={() => setDeleteTarget(null)} variant="secondary">Keep report</Button><Button onClick={confirmDelete} variant="danger"><Trash2 size={15} /> Delete report</Button></div>
      </Modal>
    </div>
  )
}
