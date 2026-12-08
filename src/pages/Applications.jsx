import { useCallback, useEffect, useState } from 'react'
import { BriefcaseBusiness, Plus, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'
import EmptyState from '../components/common/EmptyState'
import Field from '../components/common/Field'
import Loader from '../components/common/Loader'
import PageHeader from '../components/common/PageHeader'
import { authApiEnabled } from '../services/authApi'
import { createApplication, deleteApplication, listApplications, updateApplication } from '../services/applicationApi'

const STATUSES = ['INTERESTED', 'SAVED', 'APPLIED', 'ASSESSMENT', 'INTERVIEW', 'SHORTLISTED', 'OFFER', 'REJECTED', 'WITHDRAWN']
const STATUS_LABELS = Object.fromEntries(STATUSES.map((status) => [status, status[0] + status.slice(1).toLowerCase()]))

function displayDate(value) {
  return value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'
}

export default function Applications() {
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [form, setForm] = useState({ company: '', title: '', location: '', jobUrl: '', status: 'INTERESTED', appliedAt: '', interviewAt: '', followUpAt: '', notes: '' })
  const [loading, setLoading] = useState(authApiEnabled)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async (page = 1, filters = {}) => {
    setLoading(true)
    setError('')
    try {
      const result = await listApplications({ page, status: filters.status ?? statusFilter, q: filters.q ?? query })
      setItems(result.items)
      setPagination(result.pagination)
    } catch (requestError) {
      setError(requestError.message || 'Unable to load applications.')
    } finally {
      setLoading(false)
    }
  }, [query, statusFilter])

  useEffect(() => {
    if (authApiEnabled) Promise.resolve().then(() => load(1))
  }, [load])

  async function submit(event) {
    event.preventDefault()
    if (form.company.trim().length < 1 || form.title.trim().length < 1) {
      toast.error('Enter a company and job title.')
      return
    }
    setSaving(true)
    try {
      const payload = { ...form, appliedAt: form.appliedAt || null, interviewAt: form.interviewAt || null, followUpAt: form.followUpAt || null, jobUrl: form.jobUrl || null, location: form.location || null, notes: form.notes || null }
      await createApplication(payload)
      setForm({ company: '', title: '', location: '', jobUrl: '', status: 'INTERESTED', appliedAt: '', interviewAt: '', followUpAt: '', notes: '' })
      toast.success('Application added to your tracker.')
      await load(1)
    } catch (requestError) {
      toast.error(requestError.message || 'Unable to save this application.')
    } finally {
      setSaving(false)
    }
  }

  async function changeStatus(item, status) {
    setBusyId(item.id)
    try {
      const { application } = await updateApplication(item.id, { status })
      setItems((current) => current.map((entry) => entry.id === item.id ? application : entry))
    } catch (requestError) {
      toast.error(requestError.message || 'Unable to update application status.')
    } finally {
      setBusyId('')
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete the ${item.title} application at ${item.company}?`)) return
    setBusyId(item.id)
    try {
      await deleteApplication(item.id)
      toast.success('Application deleted.')
      await load(pagination.page)
    } catch (requestError) {
      toast.error(requestError.message || 'Unable to delete this application.')
    } finally {
      setBusyId('')
    }
  }

  function applyFilters(event) {
    event.preventDefault()
    load(1)
  }

  return (
    <div className="page-stack">
      <PageHeader description="Track application status and follow-up dates for opportunities you actually applied to." eyebrow="YOUR WORKSPACE" title="Application tracker" />
      {!authApiEnabled ? <section className="panel history-empty-panel"><EmptyState action={<Button onClick={() => window.location.assign('/login')} variant="secondary">Set up account API</Button>} description="Application records require the configured ResumeIQ API. No sample companies or jobs are shown here." title="Application tracking is not configured" /></section>
        : <>
          <section className="panel analyzer-panel application-form-panel">
            <div className="section-title-row"><span className="section-step"><Plus size={14} /></span><div><h2>Add an application</h2><p>Record a real opportunity you are pursuing.</p></div></div>
            <form className="application-form" onSubmit={submit}>
              <div className="application-fields"><Field autoComplete="organization" id="application-company" label="Company" onChange={(event) => setForm((current) => ({ ...current, company: event.target.value }))} required value={form.company} /><Field id="application-title" label="Job title" onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} required value={form.title} /><Field id="application-location" label="Location" onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))} value={form.location} /><Field id="application-url" label="Job URL" onChange={(event) => setForm((current) => ({ ...current, jobUrl: event.target.value }))} type="url" value={form.jobUrl} /><label className="field"><span>Status</span><select onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))} value={form.status}>{STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}</select></label><Field id="application-applied" label="Applied date" onChange={(event) => setForm((current) => ({ ...current, appliedAt: event.target.value }))} type="date" value={form.appliedAt} /><Field id="application-interview" label="Interview date" onChange={(event) => setForm((current) => ({ ...current, interviewAt: event.target.value }))} type="date" value={form.interviewAt} /><Field id="application-follow-up" label="Follow-up date" onChange={(event) => setForm((current) => ({ ...current, followUpAt: event.target.value }))} type="date" value={form.followUpAt} /></div>
              <label className="field application-notes"><span>Notes</span><textarea maxLength={10000} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} rows={3} value={form.notes} /></label>
              <div className="analyzer-actions"><span className="field-hint">Only details you enter are saved.</span><Button disabled={saving} type="submit"><Plus size={15} /> {saving ? 'Saving…' : 'Add application'}</Button></div>
            </form>
          </section>
          <section className="panel history-panel">
            <form className="history-toolbar application-toolbar" onSubmit={applyFilters}>
              <label className="history-search"><Search size={16} /><input onChange={(event) => setQuery(event.target.value)} placeholder="Search companies or job titles" type="search" value={query} /></label>
              <div className="history-filters"><label htmlFor="application-status-filter">Status</label><select id="application-status-filter" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}><option value="">All statuses</option>{STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}</select><Button size="sm" type="submit" variant="secondary">Search</Button></div>
            </form>
            {loading ? <Loader /> : error ? <div className="history-empty-panel"><EmptyState description={error} title="Could not load applications" /></div> : items.length ? <div className="application-list">{items.map((item) => <article className="application-row" key={item.id}>
              <span className="application-icon"><BriefcaseBusiness size={17} /></span><div className="application-details"><strong>{item.title}</strong><span>{item.company}{item.location ? ` · ${item.location}` : ''}</span><small>Applied {displayDate(item.appliedAt)} · Interview {displayDate(item.interviewAt)} · Follow up {displayDate(item.followUpAt)}</small>{item.jobUrl && <a href={item.jobUrl} rel="noreferrer" target="_blank">Open original job listing</a>}{item.notes && <p>{item.notes}</p>}</div>
              <div className="application-row-actions"><select aria-label={`Status for ${item.title} at ${item.company}`} disabled={busyId === item.id} onChange={(event) => changeStatus(item, event.target.value)} value={item.status}>{STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}</select><Button aria-label={`Delete ${item.title} at ${item.company}`} disabled={busyId === item.id} onClick={() => remove(item)} size="sm" variant="ghost"><Trash2 size={15} /></Button></div>
            </article>)}</div> : <div className="history-empty-panel"><EmptyState description="Add an opportunity you are actually pursuing. The tracker does not fill in sample job data." title="No applications found" /></div>}
            {!loading && !error && pagination.pages > 1 && <div className="history-pagination"><Button disabled={pagination.page <= 1} onClick={() => load(pagination.page - 1)} size="sm" variant="secondary">Previous</Button><span>Page {pagination.page} of {pagination.pages} · {pagination.total} total</span><Button disabled={pagination.page >= pagination.pages} onClick={() => load(pagination.page + 1)} size="sm" variant="secondary">Next</Button></div>}
          </section>
        </>}
    </div>
  )
}
