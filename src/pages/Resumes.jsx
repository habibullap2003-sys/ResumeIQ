import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, FileSearch, FileText, RefreshCw, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'
import EmptyState from '../components/common/EmptyState'
import Loader from '../components/common/Loader'
import PageHeader from '../components/common/PageHeader'
import { authApiEnabled } from '../services/authApi'
import { deleteResumeWithApi, downloadResumeWithApi, getResumesWithApi } from '../services/resumeApi'

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function Resumes() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1 })
  const [loading, setLoading] = useState(authApiEnabled)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async (page = 1, showLoading = true) => {
    if (showLoading) setLoading(true)
    setError('')
    try {
      const result = await getResumesWithApi(page)
      setItems(result.items)
      setPagination(result.pagination)
    } catch (requestError) {
      setError(requestError.message || 'Unable to load resumes.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authApiEnabled) Promise.resolve().then(() => load(1, false))
  }, [load])

  async function download(resume) {
    setBusyId(resume.id)
    try {
      const blob = await downloadResumeWithApi(resume.id)
      const href = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = href
      anchor.download = resume.originalName || `${resume.name}.pdf`
      anchor.click()
      URL.revokeObjectURL(href)
    } catch (requestError) {
      toast.error(requestError.message || 'Unable to download this resume.')
    } finally {
      setBusyId('')
    }
  }

  async function remove(resume) {
    if (!window.confirm(`Delete “${resume.name}” and its stored original file?`)) return
    setBusyId(resume.id)
    try {
      await deleteResumeWithApi(resume.id)
      toast.success('Resume and stored file deleted.')
      await load(pagination.page)
    } catch (requestError) {
      toast.error(requestError.message || 'Unable to delete this resume.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="page-stack">
      <PageHeader description="Review the resume files and extracted text you chose to keep in your account." eyebrow="YOUR WORKSPACE" title="Resume library" action={authApiEnabled && <Button onClick={() => navigate('/analyzer')}><FileSearch size={16} /> Upload resume</Button>} />
      {!authApiEnabled ? <section className="panel history-empty-panel"><EmptyState action={<Button onClick={() => navigate('/analyzer')} variant="secondary"><FileSearch size={15} /> Analyze a resume</Button>} description="The browser-only demo does not store original resume files in an account library. Configure the ResumeIQ API to enable file storage." title="Account storage is not configured" /></section>
        : loading ? <Loader />
          : error ? <section className="panel history-empty-panel"><EmptyState action={<Button onClick={() => load(pagination.page)} variant="secondary"><RefreshCw size={15} /> Retry</Button>} description={error} title="Could not load your resumes" /></section>
            : items.length ? <>
              <section className="panel history-panel">
                <div className="history-toolbar"><div><strong>{pagination.total} resume{pagination.total === 1 ? '' : 's'}</strong><p>Original files are stored only after your consent.</p></div></div>
                <div className="history-list">{items.map((resume) => <article className="history-row" key={resume.id}>
                  <div className="history-file-icon"><FileText size={18} /></div>
                  <div className="history-row-main"><strong>{resume.name}</strong><span>{resume.originalName} · {formatBytes(resume.fileSize)} · {resume.mimeType === 'application/pdf' ? 'PDF' : 'DOCX'}</span><small>{resume.latestVersion?.content?.email || 'No email address detected'} · Added {new Date(resume.createdAt).toLocaleDateString()}</small></div>
                  <div className="history-row-actions"><Button disabled={busyId === resume.id} onClick={() => download(resume)} size="sm" variant="secondary"><Download size={15} /> Download</Button><Button aria-label={`Delete ${resume.name}`} disabled={busyId === resume.id} onClick={() => remove(resume)} size="sm" variant="ghost"><Trash2 size={15} /></Button></div>
                </article>)}</div>
              </section>
              {pagination.pages > 1 && <div className="history-pagination"><Button disabled={pagination.page <= 1} onClick={() => load(pagination.page - 1)} size="sm" variant="secondary">Previous</Button><span>Page {pagination.page} of {pagination.pages}</span><Button disabled={pagination.page >= pagination.pages} onClick={() => load(pagination.page + 1)} size="sm" variant="secondary">Next</Button></div>}
            </> : <section className="panel history-empty-panel"><EmptyState action={<Button onClick={() => navigate('/analyzer')}><FileSearch size={16} /> Upload your first resume</Button>} description="Upload a PDF or DOCX with storage consent to see it here." title="Your resume library is empty" /></section>}
    </div>
  )
}
