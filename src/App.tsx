import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { RequireAuth } from './components/Layout'
import Login from './pages/Login'
import Home from './pages/Home'
import Play, { Preview } from './pages/Play'
import Results, { SessionDetail } from './pages/Results'
import Dashboard from './pages/admin/Dashboard'
import Participants from './pages/admin/Participants'
import AdminGames from './pages/admin/Games'
import GameEditor from './pages/admin/GameEditor'
import Sessions from './pages/admin/Sessions'
import Leaderboard from './pages/admin/Leaderboard'
import { isSupabaseConfigured } from './lib/supabase'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          {!isSupabaseConfigured && <Route path="/preview/memory" element={<Preview />} />}
          <Route element={<RequireAuth />}>
            <Route path="/" element={<Home />} />
            <Route path="/games" element={<Home gamesOnly />} />
            <Route path="/play/:slug" element={<Play />} />
            <Route path="/results" element={<Results />} />
            <Route path="/results/:id" element={<SessionDetail backTo="/results" />} />
          </Route>
          <Route element={<RequireAuth role="admin" />}>
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/participants" element={<Participants />} />
            <Route path="/admin/games" element={<AdminGames />} />
            <Route path="/admin/games/:id" element={<GameEditor />} />
            <Route path="/admin/sessions" element={<Sessions />} />
            <Route path="/admin/sessions/:id" element={<SessionDetail backTo="/admin/sessions" />} />
            <Route path="/admin/leaderboard" element={<Leaderboard />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
