import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import { initials } from '../lib/format'
import { Loading, Logo } from './ui'

const participantNav = [
  { to: '/', label: 'Home', end: true },
  { to: '/games', label: 'Games' },
  { to: '/results', label: 'My results' },
]
const adminNav = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/participants', label: 'Participants' },
  { to: '/admin/games', label: 'Games' },
  { to: '/admin/sessions', label: 'Sessions' },
  { to: '/admin/leaderboard', label: 'Leaderboard' },
]

export function Shell({ admin = false }: { admin?: boolean }) {
  const { profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const nav = admin ? adminNav : participantNav
  const link = ({ isActive }: { isActive: boolean }) =>
    `px-3 h-9 inline-flex items-center rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-black/5 text-ink' : 'text-ink-soft hover:text-ink hover:bg-black/[.03]'}`

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 bg-canvas/90 backdrop-blur border-b border-line">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
          <Link to={admin ? '/admin' : '/'}><Logo /></Link>
          {admin && <span className="text-xs font-medium text-grape-500 bg-grape-50 px-2 py-0.5 rounded-md">Instructor</span>}
          <nav className="hidden md:flex items-center gap-1 ml-4">
            {nav.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={link}>{n.label}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {profile?.role === 'admin' && (
              <Link to={admin ? '/' : '/admin'} className="hidden sm:inline text-sm text-ink-soft hover:text-ink">
                {admin ? 'Participant view' : 'Admin'}
              </Link>
            )}
            <div className="hidden sm:flex items-center gap-2">
              <span className="h-8 w-8 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold grid place-items-center">
                {initials(profile?.full_name ?? '', profile?.email)}
              </span>
              <button onClick={signOut} className="text-sm text-ink-soft hover:text-ink">Sign out</button>
            </div>
            <button className="md:hidden h-9 w-9 grid place-items-center rounded-lg hover:bg-black/5" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} /></svg>
            </button>
          </div>
        </div>
        {open && (
          <div className="md:hidden border-t border-line px-4 py-2 flex flex-col" onClick={() => setOpen(false)}>
            {nav.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={link}>{n.label}</NavLink>)}
            {profile?.role === 'admin' && <NavLink to={admin ? '/' : '/admin'} className={link}>{admin ? 'Participant view' : 'Admin'}</NavLink>}
            <button onClick={signOut} className="px-3 h-9 text-left text-sm text-ink-soft">Sign out ({profile?.email})</button>
          </div>
        )}
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8"><Outlet /></main>
    </div>
  )
}

/** Gate: requires sign-in; optionally requires admin. Authorization here is UX only; RLS is the real enforcement. */
export function RequireAuth({ role }: { role?: 'admin' }) {
  const { session, profile, loading } = useAuth()
  if (!isSupabaseConfigured) return <Navigate to="/login" replace />
  if (loading || (session && !profile)) return <Loading />
  if (!session) return <Navigate to="/login" replace />
  if (role === 'admin' && profile?.role !== 'admin') return <Navigate to="/" replace />
  return <Shell admin={role === 'admin'} />
}
