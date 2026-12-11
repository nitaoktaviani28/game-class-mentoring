import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, tokenStore } from './api'
import type { Profile } from './types'

interface AuthState {
  profile: Profile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  signOut: () => void
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(!!tokenStore.get())

  useEffect(() => {
    if (!tokenStore.get()) return
    api.me().then(setProfile).catch(() => tokenStore.clear()).finally(() => setLoading(false))
  }, [])

  const value: AuthState = {
    profile, loading,
    async signIn(email, password) { const r = await api.login(email, password); tokenStore.set(r.token); setProfile(r.profile) },
    async signUp(name, email, password) { const r = await api.register(name, email, password); tokenStore.set(r.token); setProfile(r.profile) },
    signOut() { tokenStore.clear(); setProfile(null) },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth outside AuthProvider')
  return v
}
