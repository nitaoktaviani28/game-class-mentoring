import type { MemoryDifficulty } from '../../lib/types'

import { LEVELS } from '../../lib/levels'

export const DIFFICULTIES: Record<MemoryDifficulty, { label: string; pairs: number; multiplier: number; hint: string }> = {
  sesi1: { label: LEVELS.sesi1.label, pairs: 11, multiplier: LEVELS.sesi1.multiplier, hint: '11 pasang · 22 kartu' },
  sesi2: { label: LEVELS.sesi2.label, pairs: 8, multiplier: LEVELS.sesi2.multiplier, hint: '8 pasang · 16 kartu' },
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
