import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'
import Field from '../components/common/Field'
import Modal from '../components/common/Modal'
import { useApp } from '../hooks/useApp'
import { authApiEnabled, loginWithApi } from '../services/authApi'

export default function Login() {
  const { user, signIn } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState({ email: '', password: '', remember: true })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  if (user) return <Navigate replace to="/dashboard" />

  function update(event) {
    const { name, value, checked, type } = event.target
    setValues((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
  }

  async function submit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) nextErrors.email = 'Enter a valid email address.'
    if (values.password.length < 8) nextErrors.password = 'Password must be at least 8 characters.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setLoading(true)
    try {
      if (authApiEnabled) {
        const { user: authenticatedUser } = await loginWithApi(values)
        signIn(authenticatedUser, values.remember)
      } else {
        await new Promise((resolve) => setTimeout(resolve, 550))
        signIn({ name: values.email.split('@')[0].replace(/[._-]/g, ' '), email: values.email }, values.remember)
      }
      toast.success('Welcome back to ResumeIQ.')
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (error) {
      toast.error(error.message || 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }

  function demoLogin() {
    signIn({ name: 'Jordan Lee', email: 'jordan.lee@example.com' })
    toast.success('Demo workspace opened.')
    navigate('/dashboard', { replace: true })
  }

  return (
    <main className="auth-page">
      <div className="auth-brand-row">
        <Link aria-label="Back to ResumeIQ home" className="auth-back" to="/"><ArrowLeft size={17} /> Back to home</Link>
        <Link className="brand-lockup" to="/"><span className="brand-mark"><Sparkles size={18} /></span><span>Resume<span className="brand-iq">IQ</span></span></Link>
      </div>
      <section className="auth-card">
        <div className="auth-card-heading">
          <div className="auth-icon"><Sparkles size={20} /></div>
          <p className="eyebrow">WELCOME BACK</p>
          <h1>Sign in to your workspace</h1>
          <p>Pick up where you left off and keep making progress.</p>
        </div>
        <form className="auth-form" noValidate onSubmit={submit}>
          <Field autoComplete="email" error={errors.email} id="email" label="Email address" name="email" onChange={update} placeholder="you@example.com" type="email" value={values.email} />
          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password-wrap">
              <input aria-invalid={Boolean(errors.password)} autoComplete="current-password" id="password" name="password" onChange={update} placeholder="Enter your password" type={showPassword ? 'text' : 'password'} value={values.password} />
              <button aria-label={showPassword ? 'Hide password' : 'Show password'} className="password-toggle" onClick={() => setShowPassword(!showPassword)} type="button">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </div>
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>
          <div className="auth-options">
            <label className="checkbox-label"><input checked={values.remember} name="remember" onChange={update} type="checkbox" /> Remember me</label>
            <button className="text-button" onClick={() => setForgotOpen(true)} type="button">Forgot password?</button>
          </div>
          <Button className="auth-submit" disabled={loading} type="submit">{loading ? 'Signing in…' : 'Sign in'}</Button>
        </form>
        <div className="auth-divider"><span>or</span></div>
        {!authApiEnabled && <Button className="auth-submit" onClick={demoLogin} variant="secondary">Continue with a demo account</Button>}
        <p className="auth-switch">New to ResumeIQ? <Link to="/signup">Create an account</Link></p>
        <p className="auth-disclaimer">{authApiEnabled ? 'Your session is secured by an HTTP-only server cookie.' : 'Demo authentication only. This is not secure production authentication.'}</p>
      </section>
      <Modal onClose={() => setForgotOpen(false)} open={forgotOpen} title="Password recovery">
        <p className="modal-copy">Password recovery is a demo interaction. No reset email will be sent.</p>
        <Button onClick={() => { setForgotOpen(false); toast.success('Demo: password reset flow complete.') }}>Got it</Button>
      </Modal>
    </main>
  )
}
