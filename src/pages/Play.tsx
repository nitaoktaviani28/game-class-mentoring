import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge, Button, EmptyState, ErrorState, Loading } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDuration } from '../lib/format'
import type { Game, MemoryResult } from '../lib/types'
import { useAsync } from '../lib/useAsync'
import { MemoryMatch } from '../games/memory/MemoryMatch'
import { DOCKER_PAIRS } from '../games/memory/seed'
import { DIFFICULTIES } from '../games/memory/scoring'

export default function Play() {
  const { slug } = useParams()
  const { data: game, loading, error, reload } = useAsync(() => api.getGame(slug!), [slug])
  if (loading) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!game) return <EmptyState title="Game not found" action={<Link to="/games" className="text-brand-600 underline">Back to games</Link>} />
  return <GameStage game={game} />
}

/** Unauthenticated, non-persisted route for trying the game before a backend exists. */
export function Preview() {
  const game = { title: 'Docker Memory Match', description: 'Preview mode', type: 'memory_match', status: 'available', duration_min: 5, difficulty: 'Beginner', config: { pairs: DOCKER_PAIRS } } as unknown as Game
  return <div className="max-w-6xl mx-auto px-4 py-8"><GameStage game={game} preview /></div>
}

function GameStage({ game, preview = false }: { game: Game; preview?: boolean }) {
  const { profile } = useAuth()
  const [result, setResult] = useState<MemoryResult | null>(null)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [saveErr, setSaveErr] = useState('')
  const [round, setRound] = useState(0)
  const sessionId = useRef<string | null>(null)
  const back = preview ? '/login' : '/games'

  if (game.status !== 'available' || game.type !== 'memory_match') {
    return <EmptyState title={`${game.title} is coming soon`} body="This game isn't playable yet. Check back after your instructor enables it." action={<Link to={back} className="text-brand-600 underline text-sm">Back to games</Link>} />
  }
  const pairs = game.config.pairs ?? []
  if (pairs.length < 4) return <EmptyState title="Not enough content" body="This game needs at least 4 pairs. An instructor can add more in the game editor." />

  async function onStart(difficulty: string) {
    if (preview) return
    const s = await api.startSession(profile!.id, game, difficulty)
    sessionId.current = s.id
  }
  async function persist(r: MemoryResult) {
    if (preview || !sessionId.current) return
    setSaveState('saving')
    try { await api.finishMemorySession(sessionId.current, r); setSaveState('saved') }
    catch (e) { setSaveErr((e as Error).message); setSaveState('error') }
  }
  function onComplete(r: MemoryResult) { setResult(r); void persist(r) }

  if (result) {
    const d = DIFFICULTIES[result.difficulty]
    const accuracy = Math.round((result.correct / Math.max(1, result.moves)) * 100)
    return (
      <div className="card max-w-xl mx-auto p-6 sm:p-8 text-center">
        <Badge tone="ok">Completed · {d.label}</Badge>
        <h2 className="mt-3 text-2xl font-semibold">Nice work!</h2>
        <div className="mt-5 text-5xl font-semibold tabular-nums text-brand-600">{result.score}</div>
        <div className="text-sm text-ink-mute">points</div>
        <dl className="mt-6 grid grid-cols-4 gap-2 text-center">
          {[['Time', fmtDuration(result.durationSeconds)], ['Moves', result.moves], ['Misses', result.incorrect], ['Accuracy', `${accuracy}%`]].map(([k, v]) => (
            <div key={k as string} className="rounded-lg bg-canvas border border-line py-3">
              <dt className="text-xs text-ink-mute">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 text-sm min-h-5" aria-live="polite">
          {preview ? <span className="text-ink-mute">Preview mode — this result was not saved.</span> :
            saveState === 'saving' ? <span className="text-ink-mute">Saving result…</span> :
            saveState === 'saved' ? <span className="text-ok-700">Result saved to your history.</span> :
            saveState === 'error' ? <span className="text-bad-700">Could not save: {saveErr} <button className="underline" onClick={() => persist(result)}>Retry</button></span> : null}
        </div>
        <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
          <Button onClick={() => { setResult(null); setSaveState('idle'); setRound(round + 1) }}>Play again</Button>
          <Link to={back} className="h-10 px-4 inline-flex items-center justify-center rounded-lg border border-line-strong text-sm font-medium hover:bg-canvas">{preview ? 'Back to sign in' : 'Back to games'}</Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="mb-6 max-w-3xl mx-auto">
        <Link to={back} className="text-sm text-ink-soft hover:text-ink">← {preview ? 'Sign in' : 'All games'}</Link>
        <h1 className="mt-2 text-2xl font-semibold">{game.title}</h1>
        <p className="text-ink-soft">{game.description}</p>
        {preview && <p className="mt-3 text-sm rounded-lg bg-warn-50 text-warn-700 px-3 py-2">Preview mode: no account, no saved results.</p>}
      </div>
      <MemoryMatch key={round} pairs={pairs} onStart={onStart} onComplete={onComplete}
        onAbandon={(p) => { if (!preview && sessionId.current) void api.abandonSession(sessionId.current, p) }} />
    </>
  )
}
