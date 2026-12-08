import { useCallback, useEffect, useState } from 'react'
import { Bookmark, BriefcaseBusiness, ExternalLink, MapPin, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'
import EmptyState from '../components/common/EmptyState'
import Field from '../components/common/Field'
import Loader from '../components/common/Loader'
import PageHeader from '../components/common/PageHeader'
import { authApiEnabled } from '../services/authApi'
import { getSavedJobs, removeSavedJob, saveJob, searchJobs } from '../services/jobApi'

function formatSalary(job) {
  if (job.salaryMin == null && job.salaryMax == null) return 'Salary not provided'
  const format = (value) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)
  if (job.salaryMin != null && job.salaryMax != null) return `${format(job.salaryMin)}–${format(job.salaryMax)}`
  return job.salaryMin != null ? `From ${format(job.salaryMin)}` : `Up to ${format(job.salaryMax)}`
}

function JobCard({ job, savedJob, onSave, onRemove, busy }) {
  return <article className="panel job-card">
    <div className="job-card-icon"><BriefcaseBusiness size={19} /></div>
    <div className="job-card-main"><div className="job-card-heading"><div><h2>{job.title}</h2><strong>{job.company}</strong></div><a className="job-source" href={job.sourceUrl || 'https://www.adzuna.com'} rel="noopener noreferrer" target="_blank">{job.source || 'Adzuna'}</a></div>
      <div className="job-card-meta"><span><MapPin size={13} />{job.location || 'Location not provided'}</span><span>{formatSalary(job)}</span>{job.jobType && <span>{job.jobType.replaceAll('_', ' ')}</span>}{job.publishedAt && <span>Posted {new Date(job.publishedAt).toLocaleDateString()}</span>}</div>
      <p>{job.description || 'Description not supplied by the provider.'}</p>
      <div className="job-card-actions"><a className="button button-secondary button-sm" href={job.originalUrl} rel="noopener noreferrer" target="_blank">View original listing <ExternalLink size={13} /></a>{savedJob ? <Button disabled={busy} onClick={() => onRemove(savedJob.id)} size="sm" variant="ghost"><Trash2 size={14} /> Remove saved job</Button> : <Button disabled={busy} onClick={() => onSave(job.id)} size="sm" variant="secondary"><Bookmark size={14} /> Save job</Button>}</div>
    </div>
  </article>
}

export default function Jobs({ savedOnly = false }) {
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')
  const [sort, setSort] = useState('relevance')
  const [maxDaysOld, setMaxDaysOld] = useState('')
  const [fullTime, setFullTime] = useState(false)
  const [page, setPage] = useState(1)
  const [items, setItems] = useState([])
  const [savedJobs, setSavedJobs] = useState([])
  const [attribution, setAttribution] = useState(null)
  const [loading, setLoading] = useState(authApiEnabled)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const savedByProviderId = new Map(savedJobs.map((saved) => [saved.job.providerJobId, saved]))

  const loadSaved = useCallback(async () => {
    const { items: saved } = await getSavedJobs()
    setSavedJobs(saved)
    return saved
  }, [])

  useEffect(() => {
    if (!authApiEnabled) return undefined
    let active = true
    Promise.resolve().then(() => {
      if (!active) return
      return loadSaved()
        .catch((requestError) => { if (active) setError(requestError.message || 'Unable to load saved jobs.') })
        .finally(() => { if (active) setLoading(false) })
    })
    return () => { active = false }
  }, [loadSaved])

  const runSearch = useCallback(async (event, requestedPage = 1) => {
    event?.preventDefault()
    if (query.trim().length < 2) {
      setError('Enter at least two characters to search live job listings.')
      return
    }
    setLoading(true)
    setError('')
    setPage(requestedPage)
    setSearched(true)
    try {
      const result = await searchJobs({ q: query.trim(), location: location.trim(), sort, maxDaysOld, fullTime, page: requestedPage })
      setItems(result.items)
      setAttribution({ ...result.attribution, fetchedAt: result.fetchedAt, cached: result.cached, source: result.source, total: result.total, page: result.page, pageSize: result.pageSize })
    } catch (requestError) {
      setItems([])
      setAttribution(null)
      setError(requestError.message || 'Live job search failed.')
    } finally {
      setLoading(false)
    }
  }, [fullTime, location, maxDaysOld, query, sort])

  async function save(providerJobId) {
    setBusyId(providerJobId)
    try {
      await saveJob(providerJobId)
      await loadSaved()
      toast.success('Job saved to your account.')
    } catch (requestError) {
      toast.error(requestError.message || 'Unable to save this job.')
    } finally {
      setBusyId('')
    }
  }

  async function remove(id) {
    setBusyId(id)
    try {
      await removeSavedJob(id)
      setSavedJobs((current) => current.filter((item) => item.id !== id))
      toast.success('Saved job removed.')
    } catch (requestError) {
      toast.error(requestError.message || 'Unable to remove this saved job.')
    } finally {
      setBusyId('')
    }
  }

  if (!authApiEnabled) return <div className="page-stack"><PageHeader description="Search authorized live job listings and save opportunities to your account." eyebrow="CAREER INTELLIGENCE" title={savedOnly ? 'Saved jobs' : 'Job search'} /><section className="panel history-empty-panel"><EmptyState description="Live job search needs a signed-in account and configured Adzuna credentials. ResumeIQ will not substitute example listings." title="Live job search is not configured" /></section></div>

  return <div className="page-stack">
    <PageHeader description={savedOnly ? 'Review the real job listings you saved from a live provider search.' : 'Search live listings from the configured authorized job provider.'} eyebrow="CAREER INTELLIGENCE" title={savedOnly ? 'Saved jobs' : 'Find your next opportunity'} />
    {!savedOnly && <section className="panel job-search-panel"><form className="job-search-form" onSubmit={(event) => runSearch(event, 1)}>
      <Field id="job-query" label="Job title or skills" onChange={(event) => setQuery(event.target.value)} placeholder="e.g. frontend engineer, React" value={query} />
      <Field id="job-location" label="Location" onChange={(event) => setLocation(event.target.value)} placeholder="City, region, or country" value={location} />
      <label className="field"><span>Sort by</span><select onChange={(event) => setSort(event.target.value)} value={sort}><option value="relevance">Relevance</option><option value="date">Latest</option><option value="salary_min">Salary: low to high</option><option value="salary_max">Salary: high to low</option></select></label>
      <label className="field"><span>Posted within</span><select onChange={(event) => setMaxDaysOld(event.target.value)} value={maxDaysOld}><option value="">Any time</option><option value="1">24 hours</option><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></label>
      <label className="checkbox-label job-filter-checkbox"><input checked={fullTime} onChange={(event) => setFullTime(event.target.checked)} type="checkbox" />Full-time</label>
      <Button disabled={loading} type="submit"><Search size={15} /> Search live jobs</Button>
    </form></section>}

    {error && <section className="panel job-error"><EmptyState description={error} title="Job data unavailable" /></section>}
    {loading ? <Loader /> : savedOnly ? savedJobs.length ? <div className="job-list">{savedJobs.map((saved) => <JobCard busy={busyId === saved.id} job={{ ...saved.job, ...saved.job.rawData, id: saved.job.providerJobId, source: saved.job.provider }} key={saved.id} onRemove={remove} onSave={save} savedJob={saved} />)}</div> : <section className="panel history-empty-panel"><EmptyState description="Save a listing from a live search and it will appear here." title="No saved jobs" /></section>
      : searched && items.length ? <><p className="job-results-meta">{attribution?.total.toLocaleString()} results · {attribution?.cached ? 'Cached provider results' : 'Freshly retrieved'} · Retrieved {new Date(attribution?.fetchedAt).toLocaleString()}</p><div className="job-list">{items.map((job) => <JobCard busy={busyId === job.id} job={job} key={job.id} onRemove={remove} onSave={save} savedJob={savedByProviderId.get(job.id)} />)}</div><div className="job-attribution"><a href={attribution.href} rel="noopener noreferrer" target="_blank">{attribution.label}</a> · Live results from {attribution.source}</div>{attribution.total > attribution.page * attribution.pageSize && <div className="history-pagination"><Button disabled={page <= 1} onClick={() => runSearch(null, page - 1)} size="sm" variant="secondary">Previous</Button><span>Page {page}</span><Button onClick={() => runSearch(null, page + 1)} size="sm" variant="secondary">Next</Button></div>}</>
        : searched && !error ? <section className="panel history-empty-panel"><EmptyState description="The provider returned no listings for these search terms." title="No matching jobs" /></section> : null}
  </div>
}
