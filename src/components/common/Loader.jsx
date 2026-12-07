import { LoaderCircle, Sparkles } from 'lucide-react'

export default function Loader() {
  return <main aria-live="polite" className="route-loader"><span><Sparkles size={18} /></span><LoaderCircle className="spin" size={17} /><p>Preparing your workspace…</p></main>
}
