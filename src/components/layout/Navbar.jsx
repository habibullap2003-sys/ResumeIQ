import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, Sparkles, X } from 'lucide-react'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  return (
    <header className="marketing-nav">
      <div className="marketing-nav-inner">
        <Link aria-label="ResumeIQ home" className="brand-lockup" to="/">
          <span className="brand-mark"><Sparkles size={18} /></span>
          <span>Resume<span className="brand-iq">IQ</span></span>
        </Link>
        <button aria-expanded={open} aria-label={open ? 'Close navigation' : 'Open navigation'} className="mobile-menu icon-button" onClick={() => setOpen(!open)} type="button">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav aria-label="Main navigation" className={`marketing-links${open ? ' marketing-links-open' : ''}`}>
          <a href="/#features" onClick={() => setOpen(false)}>Features</a>
          <a href="/#how-it-works" onClick={() => setOpen(false)}>How it works</a>
          <a href="/#pricing" onClick={() => setOpen(false)}>Pricing</a>
          <div className="marketing-nav-actions">
            <Link className="nav-login" onClick={() => setOpen(false)} to="/login">Log in</Link>
            <Link className="button button-primary button-sm" onClick={() => setOpen(false)} to="/signup">Get started</Link>
          </div>
        </nav>
      </div>
    </header>
  )
}
