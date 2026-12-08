import { NavLink } from 'react-router-dom'
import { BarChart3, Bookmark, BriefcaseBusiness, FileSearch, Files, History, Settings, Sparkles } from 'lucide-react'

const links = [
  { to: '/dashboard', label: 'Overview', icon: BarChart3 },
  { to: '/analyzer', label: 'Resume analyzer', icon: FileSearch },
  { to: '/resumes', label: 'Resume library', icon: Files },
  { to: '/applications', label: 'Applications', icon: BriefcaseBusiness },
  { to: '/jobs', label: 'Job search', icon: BriefcaseBusiness },
  { to: '/saved-jobs', label: 'Saved jobs', icon: Bookmark },
  { to: '/history', label: 'Analysis history', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar({ open, onNavigate }) {
  return (
    <>
      {open && <button aria-label="Close navigation" className="sidebar-backdrop" onClick={onNavigate} type="button" />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <NavLink aria-label="ResumeIQ home" className="brand-lockup" onClick={onNavigate} to="/dashboard">
          <span className="brand-mark"><Sparkles size={18} /></span>
          <span>Resume<span className="brand-iq">IQ</span></span>
        </NavLink>
        <p className="sidebar-label">WORKSPACE</p>
        <nav aria-label="Main navigation" className="sidebar-nav">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink className={({ isActive }) => `sidebar-link${isActive ? ' sidebar-link-active' : ''}`} key={to} onClick={onNavigate} to={to}>
              <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-tip">
          <div className="tip-icon"><Sparkles size={16} /></div>
          <strong>A little more tailored</strong>
          <p>Small resume adjustments can make your experience easier to spot.</p>
          <NavLink onClick={onNavigate} to="/analyzer">Analyze a role <span aria-hidden="true">→</span></NavLink>
        </div>
        <div className="sidebar-bottom">
          <span className="sidebar-status-dot" />
          <span>Private by design</span>
        </div>
      </aside>
    </>
  )
}
