import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'
import PageHeader from '../components/common/PageHeader'
import AnalysisProgress from '../components/analyzer/AnalysisProgress'
import FilePreview from '../components/analyzer/FilePreview'
import JobDescriptionInput from '../components/analyzer/JobDescriptionInput'
import ResumeUploader from '../components/analyzer/ResumeUploader'
import { useApp } from '../hooks/useApp'
import { createAnalysis } from '../utils/analysis'
import { extractPdfText } from '../utils/pdf'
import { authApiEnabled } from '../services/authApi'
import { analyzeResumeWithApi, uploadResumeWithApi } from '../services/resumeApi'

export default function Analyzer() {
  const [file, setFile] = useState(null)
  const [resumeText, setResumeText] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [fileError, setFileError] = useState('')
  const [jobError, setJobError] = useState('')
  const [parsing, setParsing] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [consentToStore, setConsentToStore] = useState(false)
  const [savedResumeId, setSavedResumeId] = useState(null)
  const { saveAnalysis } = useApp()
  const navigate = useNavigate()

  const selectFile = useCallback(async (selectedFile) => {
    setFile(selectedFile)
    setResumeText('')
    setSavedResumeId(null)
    setConsentToStore(false)
    setParsing(true)
    if (authApiEnabled) {
      setParsing(false)
      return
    }
    try {
      const text = await extractPdfText(selectedFile)
      if (text.length < 30) {
        throw new Error('No selectable text was found. Try a text-based PDF instead of a scanned image.')
      }
      setResumeText(text)
      toast.success('Resume text extracted locally.')
    } catch (error) {
      console.error('Unable to extract resume text from this PDF.', error)
      setFile(null)
      setFileError(error.message || 'This PDF could not be read. Please try another file.')
      toast.error(error.message || 'This PDF could not be read.')
    } finally {
      setParsing(false)
    }
  }, [])

  function clearForm() {
    setFile(null)
    setResumeText('')
    setJobDescription('')
    setFileError('')
    setJobError('')
    setConsentToStore(false)
    setSavedResumeId(null)
  }

  async function analyze(event) {
    event.preventDefault()
    const nextJobError = jobDescription.trim().length < 40
      ? 'Add a little more detail (at least 40 characters) for a useful comparison.'
      : ''
    const nextFileError = authApiEnabled
      ? (!file ? 'Upload a PDF or DOCX resume first.' : !consentToStore ? 'Confirm that you want to store this resume in your account.' : '')
      : (file && resumeText.length >= 30 ? '' : 'Upload a readable PDF resume first.')
    setJobError(nextJobError)
    setFileError(nextFileError)
    if (nextJobError || nextFileError || parsing) return
    setAnalyzing(true)
    try {
      let report
      if (authApiEnabled) {
        let resumeId = savedResumeId
        if (!resumeId) {
          const resume = await uploadResumeWithApi(file, consentToStore)
          resumeId = resume.id
          setSavedResumeId(resumeId)
        }
        report = await analyzeResumeWithApi({ resumeId, jobDescription: jobDescription.trim() })
      } else {
        report = createAnalysis({ resumeText, jobDescription: jobDescription.trim(), fileName: file.name })
      }
      saveAnalysis(report)
      toast.success(authApiEnabled ? 'Your resume analysis is saved to your account.' : 'Your local analysis report is ready.')
      navigate(`/results/${report.id}`)
    } catch (error) {
      toast.error(error.message || 'Unable to analyze this resume.')
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div className="page-stack">
      <PageHeader description="Compare your resume with a role and find practical ways to make relevant experience easier to see." eyebrow="RESUME ANALYZER" title="A closer look at your fit." />
      <div className="privacy-banner"><span><ShieldCheck size={17} /></span><div><strong>{authApiEnabled ? 'Your resume is stored in your ResumeIQ account.' : 'Your resume stays on this device.'}</strong><p>{authApiEnabled ? 'With your consent, the API stores the original document and extracted text, then saves the deterministic analysis to your account. No AI provider is called.' : 'Text is extracted and compared locally. It is not uploaded to a server or sent to an AI service.'}</p></div><span className="privacy-badge">{authApiEnabled ? 'ACCOUNT STORAGE' : 'BROWSER ONLY'}</span></div>
      {analyzing ? <AnalysisProgress /> : (
        <form className="analyzer-layout" noValidate onSubmit={analyze}>
          <div className="analyzer-form-column">
            <section className="panel analyzer-panel">
              <div className="section-title-row"><span className="section-step">01</span><div><h2>Upload your resume</h2><p>{authApiEnabled ? 'Choose a PDF or DOCX document.' : 'Choose a PDF with selectable text.'}</p></div></div>
              {file ? <FilePreview file={file} onRemove={() => { setFile(null); setResumeText(''); setSavedResumeId(null); setFileError('') }} parsing={parsing} text={resumeText} /> : <ResumeUploader allowDocx={authApiEnabled} disabled={parsing} error={setFileError} onSelect={selectFile} />}
              {fileError && !file && <p className="field-error upload-error" role="alert">{fileError}</p>}
              {authApiEnabled && <label className="checkbox-label resume-consent"><input checked={consentToStore} onChange={(event) => setConsentToStore(event.target.checked)} type="checkbox" /><span>I agree to store this resume and its extracted text in my account until I delete it.</span></label>}
              <p className="upload-footnote"><ShieldCheck size={14} /> {authApiEnabled ? 'PDF or DOCX · Maximum size 8 MB · Stored only with your consent' : 'PDF only · Maximum size 8 MB · File never leaves this browser'}</p>
            </section>
            <section className="panel analyzer-panel">
              <div className="section-title-row"><span className="section-step">02</span><div><h2>Add the job description</h2><p>Paste details from the opportunity you have in mind.</p></div></div>
              <JobDescriptionInput error={jobError} onChange={(value) => { setJobDescription(value); if (jobError) setJobError('') }} value={jobDescription} />
            </section>
            <div className="analyzer-actions"><Button onClick={clearForm} variant="ghost"><RotateCcw size={16} /> Clear form</Button><Button disabled={parsing} size="lg" type="submit"><Sparkles size={17} /> Analyze resume</Button></div>
            <p className="analysis-disclaimer"><Sparkles size={13} /> Deterministic {authApiEnabled ? 'server-side' : 'local'} analysis. It does not use AI and is not an employer ATS score or hiring prediction.</p>
          </div>
          <aside className="analyzer-side">
            <section className="analyzer-side-card"><div className="side-card-icon"><FileText size={19} /></div><h3>What you’ll see</h3><ul><li><span>01</span>Resume match overview</li><li><span>02</span>Matched and missing skills</li><li><span>03</span>Relevant keywords</li><li><span>04</span>Practical improvement ideas</li></ul></section>
            <section className="analyzer-side-note"><span><ShieldCheck size={16} /></span><div><strong>Keep it authentic</strong><p>Only add skills and achievements that genuinely reflect your experience.</p></div></section>
            <button className="text-button analyzer-sample" onClick={() => { setJobDescription('We are looking for a product-minded frontend engineer with experience building accessible React applications, collaborating with design teams, writing maintainable JavaScript, and improving web performance. Familiarity with TypeScript, REST APIs, testing, and agile delivery is a plus.'); toast('Sample job description added.') }} type="button">Use a sample job description</button>
          </aside>
        </form>
      )}
    </div>
  )
}
