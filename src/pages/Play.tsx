import { useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { GameArt } from '../components/GameArt'
import { Badge, Button, Crumbs, EmptyState, ErrorState, Loading } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDuration } from '../lib/format'
import type { Game, MemoryResult } from '../lib/types'
import { useAsync } from '../lib/useAsync'
import { MemoryMatch } from '../games/memory/MemoryMatch'
import { DIFFICULTIES } from '../games/memory/scoring'
import { WhatsMissing, type MissingSummary } from '../games/missing/WhatsMissing'

const PLAYABLE = ['memory_match', 'whats_missing']

export default function Play() {
  const { slug } = useParams()
  const { data: game, loading, error, reload } = useAsync(() => api.getGame(slug!), [slug])
  if (loading) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!game) return <EmptyState title="Game not found" action={<Link to="/games" className="text-brand-600 underline">Back to games</Link>} />
  return <GameStage game={game} />
}

interface Outcome { badge: string; score: number; stats: [string, ReactNode][] }

function GameStage({ game }: { game: Game }) {
  const { profile } = useAuth()
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [saveErr, setSaveErr] = useState('')
  const [round, setRound] = useState(0)
  const sessionId = useRef<string | null>(null)
  const retry = useRef<(() => Promise<void>) | null>(null)

  if (game.status !== 'available' || !PLAYABLE.includes(game.type)) {
    return <EmptyState title={`${game.title} is coming soon`} body="This game isn't playable yet. Check back after your instructor enables it." action={<Link to="/games" className="text-brand-600 underline text-sm">Back to games</Link>} />
  }

  async function startSession(difficulty?: string) {
    const s = await api.startSession(profile!.id, game, difficulty)
    sessionId.current = s.id
  }
  const abandon = (partial: Partial<MemoryResult> = {}) => { if (sessionId.current) void api.abandonSession(sessionId.current, partial) }

  /** Runs a save operation, with a retry button on failure. */
  async function persist(fn: () => Promise<void>) {
    retry.current = fn
    setSaveState('saving')
    try { await fn(); setSaveState('saved') } catch (e) { setSaveErr((e as Error).message); setSaveState('error') }
  }

  function completeMemory(r: MemoryResult) {
    const d = DIFFICULTIES[r.difficulty]
    setOutcome({
      badge: `Completed · ${d.label}`, score: r.score,
      stats: [['Time', fmtDuration(r.durationSeconds)], ['Moves', r.moves], ['Misses', r.incorrect], ['Accuracy', `${Math.round((r.correct / Math.max(1, r.moves)) * 100)}%`]],
    })
    void persist(async () => {
      const saved = await api.finishMemorySession(sessionId.current!, r)
      setOutcome((cur) => (cur ? { ...cur, score: saved.score } : cur))
    })
  }

  function completeMissing(s: MissingSummary) {
    setOutcome({
      badge: 'Completed', score: s.score,
      stats: [['Time', fmtDuration(s.durationSeconds)], ['Correct', s.correct], ['Missed', s.incorrect], ['Accuracy', `${Math.round((s.correct / Math.max(1, s.correct + s.incorrect)) * 100)}%`]],
    })
    void persist(async () => { await api.completeSession(sessionId.current!) })
  }

  if (outcome) {
    return (
      <div className="card max-w-xl mx-auto p-6 sm:p-8 text-center">
        <Badge tone="ok">{outcome.badge}</Badge>
        <h2 className="mt-3 text-2xl font-semibold">Nice work!</h2>
        <div className="mt-5 text-5xl font-semibold tabular-nums text-brand-600">{outcome.score}</div>
        <div className="text-sm text-ink-mute">points</div>
        <dl className="mt-6 grid grid-cols-4 gap-2 text-center">
          {outcome.stats.map(([k, v]) => (
            <div key={k} className="rounded-lg bg-canvas border border-line py-3">
              <dt className="text-xs text-ink-mute">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 text-sm min-h-5" aria-live="polite">
          {saveState === 'saving' ? <span className="text-ink-mute">Saving result…</span> :
            saveState === 'saved' ? <span className="text-ok-700">Result saved to your history.</span> :
            saveState === 'error' ? <span className="text-bad-700">Could not save: {saveErr} <button className="underline" onClick={() => retry.current && persist(retry.current)}>Retry</button></span> : null}
        </div>
        <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
          <Button onClick={() => { setOutcome(null); setSaveState('idle'); setRound(round + 1) }}>Play again</Button>
          <Link to="/games" className="h-10 px-4 inline-flex items-center justify-center rounded-lg border border-line-strong text-sm font-medium hover:bg-canvas">Back to games</Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="mb-6 max-w-3xl mx-auto">
        <Crumbs items={[{ label: 'Games', to: '/games' }, { label: game.title }]} />
        <div className="flex items-center gap-4">
          <GameArt type={game.type} className="hidden sm:block w-28 h-16 rounded-lg border border-line shrink-0" />
          <div>
            <h1 className="text-2xl font-semibold">{game.title}</h1>
            <p className="text-ink-soft">{game.description}</p>
          </div>
        </div>
      </div>
      {game.type === 'memory_match'
        ? <MemoryStage key={round} game={game} onStart={startSession} onComplete={completeMemory} onAbandon={abandon} />
        : <MissingStage key={round} game={game} onStart={() => startSession()} onComplete={completeMissing} onAbandon={() => abandon()} sessionId={sessionId} />}
    </>
  )
}

function MemoryStage({ game, onStart, onComplete, onAbandon }: {
  game: Game; onStart: (d: string) => Promise<void>; onComplete: (r: MemoryResult) => void; onAbandon: (p: Partial<MemoryResult>) => void
}) {
  const pairs = game.config.pairs ?? []
  if (pairs.length < 4) return <EmptyState title="Not enough content" body="This game needs at least 4 pairs. An instructor can add more in the game editor." />
  return <MemoryMatch pairs={pairs} onStart={onStart} onComplete={onComplete} onAbandon={onAbandon} />
}

function MissingStage({ game, onStart, onComplete, onAbandon, sessionId }: {
  game: Game; onStart: () => Promise<void>; onComplete: (s: MissingSummary) => void; onAbandon: () => void; sessionId: { current: string | null }
}) {
  const qs = useAsync(() => api.getQuestions(game.id), [game.id])
  if (qs.loading) return <Loading />
  if (qs.error) return <ErrorState message={qs.error} onRetry={qs.reload} />
  if (!qs.data?.length) return <EmptyState title="No rounds yet" body="This game has no questions. An instructor needs to add some first." />
  return (
    <WhatsMissing questions={qs.data} onStart={onStart} onComplete={onComplete} onAbandon={onAbandon}
      onAnswer={(qid, answer, seconds) => api.answerQuestion(sessionId.current!, qid, answer, seconds)} />
  )
}
