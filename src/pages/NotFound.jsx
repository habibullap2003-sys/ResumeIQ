import { Link } from 'react-router-dom'
import { ArrowLeft, FileQuestion } from 'lucide-react'

export default function NotFound() {
  return (
    <main className="not-found-page">
      <div className="not-found-card"><span><FileQuestion size={25} /></span><p className="eyebrow">404 · PAGE NOT FOUND</p><h1>This page isn’t part of the picture.</h1><p>We couldn’t find the page you were looking for.</p><Link className="button button-primary" to="/"><ArrowLeft size={16} /> Back to ResumeIQ</Link></div>
    </main>
  )
}
