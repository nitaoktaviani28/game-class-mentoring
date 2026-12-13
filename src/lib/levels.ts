import type { MemoryDifficulty } from './types'

/** Levels map to the workshop sessions. */
export const LEVEL_IDS: MemoryDifficulty[] = ['sesi1']
export const LEVELS: Record<MemoryDifficulty, { label: string; short: string; topics: string; multiplier: number }> = {
  sesi1: { label: 'Semua materi', short: 'Kartu', topics: 'Docker, network, Dockerfile, dan Compose', multiplier: 1 },
  sesi2: { label: 'Sesi 2 · Lanjutan', short: 'Sesi 2', topics: 'Dockerfile, registry, dan Docker Compose', multiplier: 1.5 },
}
