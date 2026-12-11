import type { MemoryDifficulty } from '../../lib/types'

export const DIFFICULTIES: Record<MemoryDifficulty, { label: string; pairs: number; multiplier: number; hint: string }> = {
  easy: { label: 'Mudah', pairs: 4, multiplier: 1, hint: '4 pasang · 8 kartu' },
  medium: { label: 'Sedang', pairs: 6, multiplier: 1.25, hint: '6 pasang · 12 kartu' },
  hard: { label: 'Sulit', pairs: 8, multiplier: 1.5, hint: '8 pasang · 16 kartu' },
}

export const SCORING = { perPair: 100, mistakePenalty: 10, parSecondsPerPair: 10, bonusPerSecond: 2 }

/** Pure function so the rules are easy to test and tweak. */
export function computeScore(args: { pairs: number; mistakes: number; durationSeconds: number; difficulty: MemoryDifficulty }) {
  const { pairs, mistakes, durationSeconds, difficulty } = args
  const base = pairs * SCORING.perPair
  const penalty = mistakes * SCORING.mistakePenalty
  const par = pairs * SCORING.parSecondsPerPair
  const bonus = Math.max(0, par - durationSeconds) * SCORING.bonusPerSecond
  return Math.round(Math.max(0, base - penalty + bonus) * DIFFICULTIES[difficulty].multiplier)
}
