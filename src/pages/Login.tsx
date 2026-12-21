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
    if (mode === 'register' && name.trim().length < 2) errs.name = 'Masukkan nama lengkapmu'
    if (!emailRe.test(email)) errs.email = 'Masukkan alamat email yang valid'
    if (password.length < 6) errs.password = 'Gunakan minimal 6 karakter'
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
      <aside className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white p-12">
        <Logo className="text-white" />
        <div>
          <h1 className="text-4xl font-semibold leading-tight">Learn, Play, Explore!</h1>
          <p className="mt-4 text-white/60 max-w-md">Game interaktif untuk belajar sambil bermain. Cocokkan konsep, uji instingmu, dan lihat posisimu di papan skor!</p>
          <div className="mt-10 grid grid-cols-4 gap-2 max-w-xs" aria-hidden>
            {['Bingo', 'Memory', 'Puzzle', 'Skor', 'Tantangan', 'Kartu', 'Kuis', 'Level'].map((t, i) => (
              <div key={t} className={`aspect-square rounded-lg grid place-items-center text-[10px] font-medium ${i % 3 === 0 ? 'bg-emerald-500 text-white' : 'bg-white/10 text-white/50'}`}>{t}</div>
            ))}
          </div>
        </div>
        <p className="text-xs text-white/40">Untuk peserta dan instruktur</p>
      </aside>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Logo className="lg:hidden mb-8" />
          <h2 className="text-2xl font-semibold">{mode === 'login' ? 'Selamat datang kembali' : 'Buat akunmu'}</h2>
          <p className="text-ink-soft mt-1 text-sm">
            {mode === 'login' ? 'Masuk sebagai peserta atau instruktur.' : 'Daftar sebagai peserta untuk bermain dan memantau skormu.'}
          </p>


          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            {mode === 'register' && (
              <Field label="Nama lengkap" error={errors.name}>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </Field>
            )}
            <Field label="Email" error={errors.email}>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
            <Field label="Kata sandi" error={errors.password} hint={mode === 'register' ? 'Minimal 6 karakter' : undefined}>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            </Field>
            {formError && <p className="text-sm text-bad-700" role="alert">{formError}</p>}
            <Button type="submit" className="w-full" loading={busy}>{mode === 'login' ? 'Masuk' : 'Buat akun'}</Button>
          </form>

          <p className="mt-6 text-sm text-ink-soft">
            {mode === 'login' ? 'Belum punya akun? ' : 'Sudah terdaftar? '}
            <button className="font-medium text-brand-600 hover:underline" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErrors({}); setFormError(null) }}>
              {mode === 'login' ? 'Buat akun' : 'Masuk'}
            </button>
          </p>
          <p className="mt-3 text-xs text-ink-mute">Instruktur masuk lewat form yang sama; akses admin diberikan oleh administrator yang sudah ada.</p>
        </div>
      </section>
    </div>
  )
}
