import { useState } from 'react'
import { Bell, Check, LogOut, Moon, Shield, Sun, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'
import Field from '../components/common/Field'
import Modal from '../components/common/Modal'
import PageHeader from '../components/common/PageHeader'
import { useApp } from '../hooks/useApp'

export default function Settings() {
  const { user, reports, settings, updateProfile, updateSettings, signOut } = useApp()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [profileError, setProfileError] = useState('')
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordValues, setPasswordValues] = useState({ current: '', next: '', confirm: '' })
  const [passwordError, setPasswordError] = useState('')

  function saveProfile(event) {
    event.preventDefault()
    if (name.trim().length < 2) {
      setProfileError('Enter a name with at least 2 characters.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setProfileError('Enter a valid email address.')
      return
    }
    updateProfile({ name: name.trim(), email: email.trim() })
    setEditing(false)
    setProfileError('')
    toast.success('Profile updated in this browser.')
  }

  function changePassword(event) {
    event.preventDefault()
    if (passwordValues.current.length < 8) {
      setPasswordError('Enter a current password with at least 8 characters.')
      return
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(passwordValues.next)) {
      setPasswordError('Use 8+ characters with uppercase, lowercase, and a number.')
      return
    }
    if (passwordValues.next !== passwordValues.confirm) {
      setPasswordError('New passwords do not match.')
      return
    }
    setPasswordOpen(false)
    setPasswordValues({ current: '', next: '', confirm: '' })
    setPasswordError('')
    toast.success('Demo password change complete. No password is stored.')
  }

  function logout() {
    signOut()
    toast.success('You have been signed out.')
    navigate('/')
  }

  return (
    <div className="page-stack">
      <PageHeader description="Manage your profile, privacy, and browser preferences." eyebrow="YOUR WORKSPACE" title="Settings" />
      <div className="settings-layout">
        <div className="settings-main">
          <section className="panel settings-card">
            <div className="settings-card-heading"><span className="settings-icon"><UserRound size={18} /></span><div><h2>Profile information</h2><p>Your demo account details are stored in this browser.</p></div>{!editing && <Button onClick={() => setEditing(true)} size="sm" variant="secondary">Edit profile</Button>}</div>
            {editing ? <form className="settings-profile-form" noValidate onSubmit={saveProfile}><Field autoComplete="name" id="profile-name" label="Full name" onChange={(event) => setName(event.target.value)} value={name} /><Field autoComplete="email" id="profile-email" label="Email address" onChange={(event) => setEmail(event.target.value)} type="email" value={email} />{profileError && <p className="field-error" role="alert">{profileError}</p>}<div className="settings-form-actions"><Button onClick={() => { setEditing(false); setName(user?.name || ''); setEmail(user?.email || ''); setProfileError('') }} variant="ghost">Cancel</Button><Button type="submit">Save changes</Button></div></form> : <div className="profile-details"><div><span>Full name</span><strong>{user?.name}</strong></div><div><span>Email address</span><strong>{user?.email}</strong></div></div>}
          </section>

          <section className="panel settings-card">
            <div className="settings-card-heading"><span className="settings-icon settings-icon-violet"><Shield size={18} /></span><div><h2>Security & privacy</h2><p>Important details about this frontend-only demo.</p></div></div>
            <div className="settings-row"><div><strong>Authentication</strong><p>Simulated in browser storage—not secure production authentication.</p></div><span className="settings-status">DEMO ONLY</span></div>
            <div className="settings-row"><div><strong>Resume documents</strong><p>Text extraction runs locally. Files are not uploaded or saved to a server.</p></div><span className="settings-status settings-status-green">LOCAL ONLY</span></div>
            <div className="settings-row settings-row-last"><div><strong>Password</strong><p>A demo change flow is available. No password is stored.</p></div><Button onClick={() => setPasswordOpen(true)} size="sm" variant="secondary">Change password</Button></div>
          </section>

          <section className="panel settings-card">
            <div className="settings-card-heading"><span className="settings-icon settings-icon-amber"><Bell size={18} /></span><div><h2>Notification preferences</h2><p>These preferences are saved in this browser.</p></div></div>
            <label className="toggle-row"><span><strong>Product tips</strong><small>Show helpful prompts in the demo workspace.</small></span><input checked={settings.productUpdates} onChange={(event) => updateSettings({ productUpdates: event.target.checked })} type="checkbox" /><i /></label>
            <label className="toggle-row"><span><strong>Email updates</strong><small>Demo preference only. No emails will be sent.</small></span><input checked={settings.emailUpdates} onChange={(event) => updateSettings({ emailUpdates: event.target.checked })} type="checkbox" /><i /></label>
          </section>
        </div>
        <aside className="settings-aside">
          <section className="panel settings-card theme-card"><div className="settings-card-heading"><span className="settings-icon"><Sun size={18} /></span><div><h2>Appearance</h2><p>Choose your workspace theme.</p></div></div><div className="theme-options"><button aria-pressed={settings.theme === 'light'} className={`theme-option${settings.theme === 'light' ? ' theme-option-active' : ''}`} onClick={() => updateSettings({ theme: 'light' })} type="button"><span className="theme-preview theme-preview-light"><i /><i /><i /></span><span><Sun size={15} /> Light</span>{settings.theme === 'light' && <Check className="theme-check" size={15} />}</button><button aria-pressed={settings.theme === 'dark'} className={`theme-option${settings.theme === 'dark' ? ' theme-option-active' : ''}`} onClick={() => updateSettings({ theme: 'dark' })} type="button"><span className="theme-preview theme-preview-dark"><i /><i /><i /></span><span><Moon size={15} /> Dark</span>{settings.theme === 'dark' && <Check className="theme-check" size={15} />}</button></div></section>
          <section className="panel settings-card account-card"><div className="settings-card-heading"><span className="settings-icon settings-icon-rose"><LogOut size={18} /></span><div><h2>Account</h2><p>{reports.length} saved report{reports.length === 1 ? '' : 's'} in this browser.</p></div></div><Button className="button-full" onClick={logout} variant="secondary"><LogOut size={16} /> Sign out</Button><p className="account-footnote">Signing out removes this demo session. Saved reports stay in this browser.</p></section>
          <div className="settings-demo-note"><Shield size={16} /><p><strong>Portfolio demo</strong><br />No backend, real AI, or payment processing is connected.</p></div>
        </aside>
      </div>
      <Modal onClose={() => { setPasswordOpen(false); setPasswordError('') }} open={passwordOpen} title="Change demo password"><form className="modal-form" onSubmit={changePassword}><Field autoComplete="current-password" id="current-password" label="Current password" onChange={(event) => setPasswordValues((current) => ({ ...current, current: event.target.value }))} type="password" value={passwordValues.current} /><Field autoComplete="new-password" id="new-password" label="New password" onChange={(event) => setPasswordValues((current) => ({ ...current, next: event.target.value }))} type="password" value={passwordValues.next} /><Field autoComplete="new-password" id="confirm-password" label="Confirm new password" onChange={(event) => setPasswordValues((current) => ({ ...current, confirm: event.target.value }))} type="password" value={passwordValues.confirm} />{passwordError && <p className="field-error" role="alert">{passwordError}</p>}<p className="field-hint">This demo validates your input but does not store or change any password.</p><div className="modal-actions"><Button onClick={() => setPasswordOpen(false)} variant="secondary">Cancel</Button><Button type="submit">Confirm change</Button></div></form></Modal>
    </div>
  )
}
