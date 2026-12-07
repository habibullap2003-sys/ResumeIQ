import { Menu, Search, X } from 'lucide-react'
import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { useApp } from '../../hooks/useApp'
import Sidebar from './Sidebar'

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, settings } = useApp()
  const navigate = useNavigate()
  const name = user?.name || 'there'
  const initials = name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="app-shell" data-theme={settings.theme}>
      <Sidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} />
      <div className="app-main">
        <header className="topbar">
          <button aria-label={sidebarOpen ? 'Close menu' : 'Open menu'} className="mobile-menu icon-button" onClick={() => setSidebarOpen(!sidebarOpen)} type="button">
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="topbar-breadcrumb"><span>Workspace</span><span className="breadcrumb-divider">/</span><strong>Personal</strong></div>
          <div className="topbar-actions">
            <button aria-label="Go to analyzer" className="icon-button topbar-search" onClick={() => navigate('/analyzer')} title="Analyze a resume" type="button"><Search size={18} /></button>
            <button aria-label="Open settings" className="avatar-button" onClick={() => navigate('/settings')} title="Account settings" type="button">{initials}</button>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
        <footer className="app-footer">ResumeIQ <span>·</span> Your resume stays in this browser</footer>
      </div>
    </div>
  )
}
