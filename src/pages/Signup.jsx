import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'
import Field from '../components/common/Field'
import { useApp } from '../hooks/useApp'
import { authApiEnabled, registerWithApi } from '../services/authApi'

export default function Signup() {
  const { user, signIn } = useApp()
  const navigate = useNavigate()
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  if (user) return <Navigate replace to="/dashboard" />

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (values.name.trim().length < 2) nextErrors.name = 'Enter your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) nextErrors.email = 'Enter a valid email address.'
    const minimumPassword = authApiEnabled ? 12 : 8
    const passwordPattern = authApiEnabled ? /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,}$/ : /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/
    if (!passwordPattern.test(values.password)) nextErrors.password = `Use ${minimumPassword}+ characters with uppercase, lowercase, and a number.`
    if (values.confirm !== values.password) nextErrors.confirm = 'Passwords do not match.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setLoading(true)
    try {
      if (authApiEnabled) {
        const { user: authenticatedUser } = await registerWithApi(values)
        signIn(authenticatedUser)
      } else {
        await new Promise((resolve) => setTimeout(resolve, 550))
        signIn({ name: values.name.trim(), email: values.email })
      }
      toast.success(authApiEnabled ? 'Your account is ready.' : 'Your demo workspace is ready.')
      navigate('/dashboard')
    } catch (error) {
      toast.error(error.message || 'Unable to create your account.')
    } finally {
      setLoading(false)
    }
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
          <p className="eyebrow">START FOR FREE</p>
          <h1>Create your workspace</h1>
          <p>Get a clearer view of how your resume fits each opportunity.</p>
        </div>
        <form className="auth-form" noValidate onSubmit={submit}>
          <Field autoComplete="name" error={errors.name} id="name" label="Full name" name="name" onChange={update} placeholder="Jordan Lee" value={values.name} />
          <Field autoComplete="email" error={errors.email} id="email" label="Email address" name="email" onChange={update} placeholder="you@example.com" type="email" value={values.email} />
          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password-wrap"><input aria-invalid={Boolean(errors.password)} autoComplete="new-password" id="password" name="password" onChange={update} placeholder="Create a secure password" type={showPassword ? 'text' : 'password'} value={values.password} /><button aria-label={showPassword ? 'Hide password' : 'Show password'} className="password-toggle" onClick={() => setShowPassword(!showPassword)} type="button">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
            {errors.password && <span className="field-error">{errors.password}</span>}
            <span className="field-hint">At least {authApiEnabled ? 12 : 8} characters, including upper- and lowercase letters and a number.</span>
          </div>
          <Field autoComplete="new-password" error={errors.confirm} id="confirm" label="Confirm password" name="confirm" onChange={update} placeholder="Re-enter your password" type={showPassword ? 'text' : 'password'} value={values.confirm} />
          <Button className="auth-submit" disabled={loading} type="submit">{loading ? 'Creating workspace…' : 'Create account'}</Button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        <p className="auth-disclaimer">{authApiEnabled ? 'Account details are sent securely to the configured ResumeIQ API.' : 'Demo authentication only. Your details stay in this browser and are not sent to a server.'}</p>
      </section>
    </main>
  )
}
