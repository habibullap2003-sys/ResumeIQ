import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'

const CURRENT_YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="marketing-footer">
      <div className="marketing-footer-main">
        <div>
          <Link className="brand-lockup" to="/"><span className="brand-mark"><Sparkles size={18} /></span><span>Resume<span className="brand-iq">IQ</span></span></Link>
          <p>Make your next application a little more intentional.</p>
        </div>
        <div className="footer-links">
          <Link to="/signup">Get started</Link>
          <Link to="/login">Log in</Link>
          <a href="/#features">Features</a>
          <a href="/#faq">FAQ</a>
        </div>
      </div>
      <div className="marketing-footer-bottom">
        <span>© {CURRENT_YEAR} ResumeIQ · Demo product</span>
        <span>Analysis runs locally in your browser. No real AI service is connected.</span>
      </div>
    </footer>
  )
}
