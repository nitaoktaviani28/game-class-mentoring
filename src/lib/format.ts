export const fmtDuration = (s: number | null | undefined) => {
  if (s == null) return '–'
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}
export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('id-ID', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '–'
export const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0)
export const initials = (name: string, email = '') =>
  (name || email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?'

export const levelLabel = (l: string) => ({ Beginner: 'Pemula', Intermediate: 'Menengah', Advanced: 'Lanjutan' } as Record<string, string>)[l] ?? l
export const statusLabel = (s: string) => ({ completed: 'selesai', in_progress: 'berlangsung', abandoned: 'ditinggalkan' } as Record<string, string>)[s] ?? s
export const typeLabel = (t: string) => ({ memory_match: 'Kartu Pasangan', whats_missing: 'Apa yang Hilang?', odd_one_out: 'Cari yang Beda', bingo: 'Bingo', scenario_cards: 'Kartu Skenario', cluster_builder: 'Cluster Builder', yaml_builder: 'YAML Builder', traffic_router: 'Traffic Router', deploy_commander: 'Deploy Commander' } as Record<string, string>)[t] ?? t
export const diffLabel = (d: string | null | undefined) => (d ? ({ sesi1: '–', sesi2: '–', easy: 'Mudah', medium: 'Sedang', hard: 'Sulit' } as Record<string, string>)[d] ?? d : '–')
