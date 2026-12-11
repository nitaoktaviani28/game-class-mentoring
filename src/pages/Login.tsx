import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Button, Field, Logo } from '../components/ui'
import { useAuth } from '../lib/auth'

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const { signIn, signUp, profile } = useAuth()
  const nav = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (profile) return <Navigate to={profile.role === 'admin' ? '/admin' : '/'} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (mode === 'register' && name.trim().length < 2) errs.name = 'Enter your full name'
    if (!emailRe.test(email)) errs.email = 'Enter a valid email address'
    if (password.length < 6) errs.password = 'Use at least 6 characters'
    setErrors(errs); setFormError(null)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      if (mode === 'login') { await signIn(email, password); nav('/') }
      else {
        await signUp(name.trim(), email, password)
        nav('/')
      }
    } catch (err) { setFormError((err as Error).message) }
    finally { setBusy(false) }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.1fr_1fr]">
      <aside className="hidden lg:flex flex-col justify-between bg-ink text-white p-12">
        <Logo className="text-white" />
        <div>
          <h1 className="text-4xl font-semibold leading-tight">Learn, Play, Explore!</h1>
          <p className="mt-4 text-white/60 max-w-md">Hands-on games for technical workshops. Match concepts, test your instincts and see how you stack up — starting with Docker fundamentals.</p>
          <div className="mt-10 grid grid-cols-4 gap-2 max-w-xs" aria-hidden>
            {['Image', 'Volume', 'Bridge', 'Registry', 'Template', 'Storage', 'Network', 'Repository'].map((t, i) => (
              <div key={t} className={`aspect-square rounded-lg grid place-items-center text-[9px] ${i % 3 === 0 ? 'bg-brand-500 text-white' : 'bg-white/10 text-white/50'}`}>{t}</div>
            ))}
          </div>
        </div>
        <p className="text-xs text-white/40">For participants and instructors</p>
      </aside>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Logo className="lg:hidden mb-8" />
          <h2 className="text-2xl font-semibold">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="text-ink-soft mt-1 text-sm">
            {mode === 'login' ? 'Sign in as a participant or instructor.' : 'Join as a participant to play and track your scores.'}
          </p>


          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            {mode === 'register' && (
              <Field label="Full name" error={errors.name}>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </Field>
            )}
            <Field label="Email" error={errors.email}>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
            <Field label="Password" error={errors.password} hint={mode === 'register' ? 'At least 6 characters' : undefined}>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            </Field>
            {formError && <p className="text-sm text-bad-700" role="alert">{formError}</p>}
            <Button type="submit" className="w-full" loading={busy}>{mode === 'login' ? 'Sign in' : 'Create account'}</Button>
          </form>

          <p className="mt-6 text-sm text-ink-soft">
            {mode === 'login' ? 'New here? ' : 'Already registered? '}
            <button className="font-medium text-brand-600 hover:underline" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErrors({}); setFormError(null) }}>
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
          <p className="mt-3 text-xs text-ink-mute">Instructors use the same sign-in; admin access is granted by an existing administrator.</p>
        </div>
      </section>
    </div>
  )
}
