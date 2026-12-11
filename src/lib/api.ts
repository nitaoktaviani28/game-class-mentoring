import type { AnswerFeedback, BingoAdminState, BingoCardState, BingoMarkResult, BingoRoundState, Game, GameAnswer, GameSession, MemoryResult, Profile, RoundQuestion, Topic } from './types'

const TOKEN_KEY = 'dp_token'
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

async function req<T>(method: string, path: string, body?: unknown, keepalive = false): Promise<T> {
  const token = tokenStore.get()
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    keepalive, // lets the request finish while the tab is closing
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`)
  return data as T
}

export const api = {
  register: (full_name: string, email: string, password: string) => req<{ token: string; profile: Profile }>('POST', '/auth/register', { full_name, email, password }),
  login: (email: string, password: string) => req<{ token: string; profile: Profile }>('POST', '/auth/login', { email, password }),
  me: () => req<Profile>('GET', '/me'),

  listGames: () => req<Game[]>('GET', '/games'),
  getGame: (slug: string) => req<Game | null>('GET', `/games/${encodeURIComponent(slug)}`),
  listTopics: () => req<Topic[]>('GET', '/topics'),
  createTopic: (name: string, description: string) => req<Topic>('POST', '/topics', { name, description }),
  saveGame(g: Partial<Game> & { id?: string }) {
    return g.id ? req<Game>('PUT', `/games/${g.id}`, g) : req<Game>('POST', '/games', g)
  },

  /** Participant: own sessions only (enforced by the API). */
  mySessions: (_userId?: string) => req<GameSession[]>('GET', '/sessions/mine'),
  /** Admin only. */
  allSessions: () => req<GameSession[]>('GET', '/sessions'),
  getSession: (id: string) => req<GameSession | null>('GET', `/sessions/${id}`),
  sessionAnswers: (id: string) => req<GameAnswer[]>('GET', `/sessions/${id}/answers`),
  listProfiles: () => req<Profile[]>('GET', '/profiles'),

  getQuestions: (gameId: string, level: string) => req<RoundQuestion[]>('GET', `/games/${gameId}/questions?level=${level}`),
  answerQuestion: (sessionId: string, questionId: string, answer: string[], seconds: number) =>
    req<AnswerFeedback>('POST', `/sessions/${sessionId}/answer`, { question_id: questionId, answer, seconds }),
  completeSession: (sessionId: string) => req<GameSession>('POST', `/sessions/${sessionId}/complete`, {}),

  bingoActive: (gameId: string) => req<{ id: string; level: string; called: number; total: number } | null>('GET', `/bingo/active?game_id=${gameId}`),
  bingoStart: (gameId: string, level: string) => req<{ id: string }>('POST', '/bingo/rounds', { game_id: gameId, level }),
  bingoAdmin: (roundId: string) => req<BingoAdminState>('GET', `/bingo/rounds/${roundId}/admin`),
  bingoCall: (roundId: string) => req<{ called: number }>('POST', `/bingo/rounds/${roundId}/call`, {}),
  bingoFinish: (roundId: string) => req<{ ok: boolean }>('POST', `/bingo/rounds/${roundId}/finish`, {}),
  bingoJoin: (roundId: string) => req<{ session_id: string }>('POST', `/bingo/rounds/${roundId}/join`, {}),
  bingoPlay: (roundId: string) => req<{ round: BingoRoundState; card: BingoCardState | null }>('GET', `/bingo/play/${roundId}`),
  bingoMark: (sessionId: string, questionId: string) => req<BingoMarkResult>('POST', `/bingo/cards/${sessionId}/mark`, { question_id: questionId }),

  startSession: (_userId: string, game: Game, difficulty?: string) => req<GameSession>('POST', '/sessions', { game_id: game.id, difficulty }),
  /** The server recomputes the score and returns the saved session. */
  finishMemorySession: (sessionId: string, r: MemoryResult) =>
    req<GameSession>('POST', `/sessions/${sessionId}/finish`, { durationSeconds: r.durationSeconds, attempts: r.attempts }),
  async abandonSession(sessionId: string, r: Partial<MemoryResult>) {
    await req('POST', `/sessions/${sessionId}/abandon`, r, true).catch(() => undefined)
  },
}
