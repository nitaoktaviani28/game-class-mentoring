import { supabase } from './supabase'
import type { Game, GameAnswer, GameSession, MemoryResult, Profile, Topic } from './types'

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

const SESSION_SELECT = '*, games(title,type), profiles(full_name,email), topics(name)'

export const api = {
  async listGames() {
    return check(await supabase.from('games').select('*, topics(name,slug)').order('sort_order')) as Game[]
  },
  async getGame(slug: string) {
    return check(await supabase.from('games').select('*, topics(name,slug)').eq('slug', slug).maybeSingle()) as Game | null
  },
  async listTopics() {
    return check(await supabase.from('topics').select('*').order('name')) as Topic[]
  },
  async createTopic(name: string, description: string) {
    const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    return check(await supabase.from('topics').insert({ name, slug, description }).select().single()) as Topic
  },
  async saveGame(g: Partial<Game> & { id?: string }) {
    const { topics: _t, ...row } = g
    void _t
    if (g.id) return check(await supabase.from('games').update(row).eq('id', g.id).select().single()) as Game
    return check(await supabase.from('games').insert(row).select().single()) as Game
  },

  /** Participant: own sessions only (also enforced by RLS). */
  async mySessions(userId: string) {
    return check(
      await supabase.from('game_sessions').select(SESSION_SELECT).eq('user_id', userId).order('started_at', { ascending: false }).limit(200),
    ) as GameSession[]
  },
  /** Admin: all sessions (RLS returns only own rows for non-admins). */
  async allSessions() {
    return check(await supabase.from('game_sessions').select(SESSION_SELECT).order('started_at', { ascending: false }).limit(1000)) as GameSession[]
  },
  async getSession(id: string) {
    return check(await supabase.from('game_sessions').select(SESSION_SELECT).eq('id', id).maybeSingle()) as GameSession | null
  },
  async sessionAnswers(id: string) {
    return check(await supabase.from('game_answers').select('*').eq('session_id', id).order('created_at')) as GameAnswer[]
  },
  async listProfiles() {
    return check(await supabase.from('profiles').select('*').order('created_at', { ascending: false })) as Profile[]
  },

  async startSession(userId: string, game: Game, difficulty: string) {
    return check(
      await supabase.from('game_sessions').insert({ user_id: userId, game_id: game.id, topic_id: game.topic_id, difficulty }).select().single(),
    ) as GameSession
  },
  async finishMemorySession(sessionId: string, r: MemoryResult) {
    const upd = await supabase.from('game_sessions').update({
      status: 'completed', completed_at: new Date().toISOString(), duration_seconds: r.durationSeconds,
      score: r.score, correct_count: r.correct, incorrect_count: r.incorrect, moves: r.moves,
      details: { pairs_total: r.pairs, pairs_completed: r.correct, difficulty: r.difficulty },
    }).eq('id', sessionId)
    if (upd.error) throw new Error(upd.error.message)
    const rows = r.attempts.map((a) => ({ session_id: sessionId, answer: { a: a.a, b: a.b }, is_correct: a.correct }))
    if (rows.length) {
      const ins = await supabase.from('game_answers').insert(rows)
      if (ins.error) throw new Error(ins.error.message)
    }
  },
  async abandonSession(sessionId: string, r: Partial<MemoryResult>) {
    await supabase.from('game_sessions').update({
      status: 'abandoned', completed_at: new Date().toISOString(), duration_seconds: r.durationSeconds ?? null,
      correct_count: r.correct ?? 0, incorrect_count: r.incorrect ?? 0, moves: r.moves ?? 0,
    }).eq('id', sessionId)
  },
}
