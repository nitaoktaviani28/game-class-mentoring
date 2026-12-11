import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Button } from '../../components/ui'
import { fmtDuration } from '../../lib/format'
import type { MemoryDifficulty, MemoryPair, MemoryResult } from '../../lib/types'
import { computeScore, DIFFICULTIES, SCORING } from './scoring'

interface Card { key: string; pairId: string; text: string; kind: 'term' | 'match' }

const shuffle = <T,>(xs: T[]) => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

function buildDeck(pairs: MemoryPair[], count: number): Card[] {
  return shuffle(
    shuffle(pairs).slice(0, count).flatMap((p) => [
      { key: p.id + 't', pairId: p.id, text: p.term, kind: 'term' as const },
      { key: p.id + 'm', pairId: p.id, text: p.match, kind: 'match' as const },
    ]),
  )
}

const MISMATCH_DELAY = 900

interface Props {
  pairs: MemoryPair[]
  /** Called when the player presses Start; reject to block the game (e.g. session could not be created). */
  onStart?: (difficulty: MemoryDifficulty) => Promise<void>
  onComplete: (r: MemoryResult) => void
  onAbandon?: (partial: Partial<MemoryResult>) => void
}

export function MemoryMatch({ pairs, onStart, onComplete, onAbandon }: Props) {
  const maxPairs = pairs.length
  const available = (Object.keys(DIFFICULTIES) as MemoryDifficulty[]).filter((d) => DIFFICULTIES[d].pairs <= maxPairs || d === 'easy')
  const [difficulty, setDifficulty] = useState<MemoryDifficulty>(available.includes('medium') ? 'medium' : 'easy')
  const [phase, setPhase] = useState<'intro' | 'playing'>('intro')
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState<string | null>(null)

  const [deck, setDeck] = useState<Card[]>([])
  const [flipped, setFlipped] = useState<number[]>([])
  const [matched, setMatched] = useState<string[]>([])
  const [wrong, setWrong] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const attempts = useRef<MemoryResult['attempts']>([])
  const startedAt = useRef<number | null>(null)
  const locked = useRef(false)
  const timeout = useRef<number | undefined>(undefined)
  const done = useRef(false)
  const active = useRef(false) // true while a session exists on the server and is not finished
  const stats = useRef<Partial<MemoryResult>>({})
  const abandonCb = useRef(onAbandon)
  abandonCb.current = onAbandon
  stats.current = { durationSeconds: elapsed, moves, correct: matched.length, incorrect: mistakes }

  const totalPairs = Math.min(DIFFICULTIES[difficulty].pairs, maxPairs)

  const reset = useCallback(() => {
    window.clearTimeout(timeout.current)
    setDeck(buildDeck(pairs, totalPairs)); setFlipped([]); setMatched([]); setWrong([])
    setMoves(0); setMistakes(0); setElapsed(0)
    attempts.current = []; startedAt.current = null; locked.current = false; done.current = false
  }, [pairs, totalPairs])

  // Live timer (starts on first flip)
  useEffect(() => {
    if (phase !== 'playing') return
    const id = window.setInterval(() => {
      if (startedAt.current && !done.current) setElapsed(Math.round((Date.now() - startedAt.current) / 1000))
    }, 250)
    return () => window.clearInterval(id)
  }, [phase])

  useEffect(() => () => window.clearTimeout(timeout.current), [])

  // Close the server-side session when the player leaves mid-game (navigate away, refresh, close tab).
  useEffect(() => {
    const leave = () => { if (active.current) { active.current = false; abandonCb.current?.(stats.current) } }
    window.addEventListener('pagehide', leave)
    return () => { window.removeEventListener('pagehide', leave); leave() }
  }, [])

  const liveScore = useMemo(
    () => matched.length * SCORING.perPair - mistakes * SCORING.mistakePenalty,
    [matched.length, mistakes],
  )

  async function start() {
    setStarting(true); setStartError(null)
    try {
      await onStart?.(difficulty)
      active.current = true
      reset(); setPhase('playing')
    } catch (e) {
      setStartError((e as Error).message)
    } finally { setStarting(false) }
  }

  function flip(i: number) {
    if (locked.current || done.current || flipped.includes(i) || matched.includes(deck[i].pairId)) return
    if (!startedAt.current) startedAt.current = Date.now()
    const next = [...flipped, i]
    setFlipped(next)
    if (next.length < 2) return

    const [a, b] = next.map((n) => deck[n])
    const ok = a.pairId === b.pairId
    const nMoves = moves + 1
    setMoves(nMoves)
    attempts.current.push({ a: a.text, b: b.text, correct: ok })

    if (ok) {
      const nMatched = [...matched, a.pairId]
      setMatched(nMatched); setFlipped([])
      if (nMatched.length === totalPairs) {
        done.current = true
        active.current = false
        const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt.current!) / 1000))
        setElapsed(durationSeconds)
        const score = computeScore({ pairs: totalPairs, mistakes, durationSeconds, difficulty })
        window.setTimeout(() => onComplete({
          difficulty, durationSeconds, moves: nMoves, correct: totalPairs, incorrect: mistakes,
          score, pairs: totalPairs, attempts: attempts.current,
        }), 600)
      }
    } else {
      locked.current = true
      setMistakes(mistakes + 1); setWrong(next)
      timeout.current = window.setTimeout(() => { setFlipped([]); setWrong([]); locked.current = false }, MISMATCH_DELAY)
    }
  }

  function restart() {
    if (active.current) { active.current = false; onAbandon?.(stats.current) }
    // New session row for the restarted attempt
    setStarting(true)
    Promise.resolve(onStart?.(difficulty)).then(() => { active.current = true; reset() }).catch((e: Error) => { setStartError(e.message); setPhase('intro') }).finally(() => setStarting(false))
  }

  if (phase === 'intro') {
    return (
      <div className="card p-6 sm:p-8 max-w-2xl mx-auto">
        <h2 className="text-lg font-semibold">Cara bermain</h2>
        <ol className="mt-3 space-y-2 text-sm text-ink-soft">
          <li className="flex gap-3"><Step n={1} />Balik dua kartu. Setiap istilah punya arti yang cocok.</li>
          <li className="flex gap-3"><Step n={2} />Kartu yang cocok tetap terbuka. Yang tidak cocok akan terbalik lagi.</li>
          <li className="flex gap-3"><Step n={3} />Selesaikan papan dengan sedikit salah dan secepat mungkin untuk skor lebih tinggi.</li>
        </ol>
        <div className="mt-6">
          <div className="label mb-2">Tingkat kesulitan</div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tingkat kesulitan">
            {available.map((d) => (
              <button key={d} role="radio" aria-checked={difficulty === d} onClick={() => setDifficulty(d)}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${difficulty === d ? 'border-brand-500 bg-brand-50' : 'border-line-strong bg-white hover:border-ink-mute'}`}>
                <div className="text-sm font-medium">{DIFFICULTIES[d].label}</div>
                <div className="text-xs text-ink-mute">{DIFFICULTIES[d].hint}</div>
              </button>
            ))}
          </div>
        </div>
        <details className="mt-5 text-sm text-ink-soft">
          <summary className="cursor-pointer hover:text-ink">Cara penilaian</summary>
          <p className="mt-2">
            +{SCORING.perPair} per pasangan, −{SCORING.mistakePenalty} per salah, +{SCORING.bonusPerSecond} per detik di bawah {SCORING.parSecondsPerPair}s × jumlah pasangan.
            Dikalikan ×{DIFFICULTIES[difficulty].multiplier} pada tingkat {DIFFICULTIES[difficulty].label}.
          </p>
        </details>
        {startError && <p className="mt-4 text-sm text-bad-700" role="alert">Gagal memulai: {startError}</p>}
        <Button className="mt-6 w-full sm:w-auto" onClick={start} loading={starting}>Mulai game</Button>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-4">
        <Metric label="Waktu" value={fmtDuration(elapsed)} />
        <Metric label="Langkah" value={moves} />
        <Metric label="Skor" value={Math.max(0, liveScore)} />
        <div className="flex-1 min-w-[140px]">
          <div className="flex justify-between text-xs text-ink-mute mb-1"><span>Pasangan</span><span className="tabular-nums">{matched.length} / {totalPairs}</span></div>
          <div className="h-1.5 rounded-full bg-black/10 overflow-hidden" role="progressbar" aria-valuenow={matched.length} aria-valuemax={totalPairs}>
            <div className="h-full bg-brand-500 transition-all duration-300" style={{ width: `${(matched.length / totalPairs) * 100}%` }} />
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={restart} loading={starting}>Ulangi</Button>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {deck.map((c, i) => {
          const isMatched = matched.includes(c.pairId)
          const open = isMatched || flipped.includes(i)
          const isWrong = wrong.includes(i)
          return (
            <button key={c.key} onClick={() => flip(i)} disabled={isMatched}
              aria-label={open ? `${c.kind === 'term' ? 'Istilah' : 'Arti'}: ${c.text}` : 'Kartu tertutup'}
              className="flip aspect-[4/5] sm:aspect-[5/4] w-full rounded-xl focus-visible:ring-offset-2">
              <div className={`flip-inner h-full w-full ${open ? 'is-open' : ''} ${isWrong ? 'shake' : ''}`}>
                <div className="flip-face rounded-xl bg-ink grid place-items-center border border-ink hover:bg-[#2a2a30] transition-colors">
                  <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden className="opacity-70"><path d="M7 15h4v4H7zm5 0h4v4h-4zm5 0h4v4h-4zm-5-5h4v4h-4zm5 0h4v4h-4zm5 5h3v4h-3z" fill="#fff" /></svg>
                </div>
                <div className={`flip-face flip-back rounded-xl border-2 p-1.5 sm:p-2 flex flex-col items-center justify-center text-center transition-colors
                  ${isMatched ? 'bg-ok-50 border-ok-500' : isWrong ? 'bg-bad-50 border-bad-500' : c.kind === 'term' ? 'bg-white border-brand-500' : 'bg-brand-50 border-brand-100'}`}>
                  <span className={`text-[9px] sm:text-[10px] uppercase tracking-wider font-medium mb-0.5 ${isMatched ? 'text-ok-700' : 'text-ink-mute'}`}>{c.kind === 'term' ? 'Istilah' : 'Arti'}</span>
                  <span className="text-[11px] sm:text-sm font-medium leading-tight break-words hyphens-auto">{c.text}</span>
                </div>
              </div>
            </button>
          )
        })}
      </div>
      <p className="mt-4 text-xs text-ink-mute text-center" aria-live="polite">
        {wrong.length ? 'Tidak cocok — coba lagi' : matched.length === totalPairs ? 'Semua pasangan cocok!' : <><Badge tone="neutral">Tips</Badge> <span className="ml-1">Waktu mulai berjalan saat kartu pertama dibalik.</span></>}
      </p>
    </div>
  )
}

const Step = ({ n }: { n: number }) => (
  <span className="h-5 w-5 shrink-0 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold grid place-items-center mt-0.5">{n}</span>
)
const Metric = ({ label, value }: { label: string; value: string | number }) => (
  <div><div className="text-xs text-ink-mute">{label}</div><div className="text-lg font-semibold tabular-nums leading-tight">{value}</div></div>
)
