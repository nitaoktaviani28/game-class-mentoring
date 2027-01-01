export type Role = 'participant' | 'admin'
export type GameType = 'memory_match' | 'whats_missing' | 'odd_one_out' | 'bingo' | 'scenario_cards' | 'cluster_builder' | 'yaml_builder' | 'traffic_router' | 'deploy_commander'
export type GameStatus = 'available' | 'coming_soon'
export type GameLevel = 'Beginner' | 'Intermediate' | 'Advanced'
export type SessionStatus = 'in_progress' | 'completed' | 'abandoned'
export type MemoryDifficulty = 'sesi1' | 'sesi2'

export interface Profile { id: string; full_name: string; email: string; role: Role; created_at: string }
export interface Topic { id: string; slug: string; name: string; description: string }

export interface MemoryPair { id: string; term: string; match: string }
export interface MemoryConfig { levels: Record<MemoryDifficulty, { pairs: MemoryPair[] }> }

export interface Game {
  id: string; topic_id: string; slug: string; title: string; description: string
  type: GameType; difficulty: GameLevel; duration_min: number; status: GameStatus
  config: Partial<MemoryConfig> & Record<string, unknown>; sort_order: number
  topics?: Pick<Topic, 'name' | 'slug'> | null
}

export interface GameSession {
  id: string; user_id: string; game_id: string; topic_id: string; difficulty: string | null
  started_at: string; completed_at: string | null; duration_seconds: number | null
  score: number; correct_count: number; incorrect_count: number; moves: number | null
  status: SessionStatus; details: Record<string, unknown>
  games?: Pick<Game, 'title' | 'type'> | null
  profiles?: Pick<Profile, 'full_name' | 'email'> | null
  topics?: Pick<Topic, 'name'> | null
}

export interface GameAnswer {
  id: string; session_id: string; question_id: string | null
  answer: Record<string, unknown>; is_correct: boolean; created_at: string
}

export interface MemoryResult {
  difficulty: MemoryDifficulty; durationSeconds: number; moves: number
  correct: number; incorrect: number; score: number; pairs: number
  attempts: { a: string; b: string; correct: boolean }[]
}

/** Question-based games: the server never sends the answers up front. */
export interface RoundQuestion { id: string; prompt: string; sequence: (string | null)[]; choices: string[] }
export interface AnswerFeedback { correct: boolean; expected: string[]; explanation: string; points: number; score: number }

export interface BingoRoundState { id: string; level: MemoryDifficulty; status: 'active' | 'finished'; called: number; total: number; clues: { index: number; text: string }[] }
export interface BingoCardState { session_id: string; cells: { id: string; term: string }[]; marked: string[]; lines: number; score: number; correct: number; incorrect: number; status: SessionStatus }
export interface BingoMarkResult { correct: boolean; points?: number; newLines?: number; lines?: number; score?: number }
export interface BingoAdminState {
  round: { id: string; game_id: string; level: MemoryDifficulty; status: 'active' | 'finished'; called: number; total: number }
  clues: { index: number; text: string; term: string; called: boolean }[]
  players: { id: string; name: string; score: number; status: SessionStatus; marked: number; incorrect: number; lines: number }[]
}
