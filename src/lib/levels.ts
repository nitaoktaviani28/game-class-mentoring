import type { MemoryDifficulty } from './types'

/** Levels map to the workshop sessions. */
export const LEVEL_IDS: MemoryDifficulty[] = ['sesi1', 'sesi2']
export const LEVELS: Record<MemoryDifficulty, { label: string; short: string; topics: string; multiplier: number }> = {
  sesi1: { label: 'Sesi 1 · Dasar', short: 'Sesi 1', topics: 'Container, Docker, perintah dasar, jaringan, dan Compose', multiplier: 1 },
  sesi2: { label: 'Sesi 2 · Lanjutan', short: 'Sesi 2', topics: 'Dockerfile, registry, dan Docker Compose', multiplier: 1.5 },
}
