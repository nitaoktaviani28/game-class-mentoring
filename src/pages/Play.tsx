import { useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { GameArt } from '../components/GameArt'
import { Badge, Button, Crumbs, EmptyState, ErrorState, Loading } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDuration } from '../lib/format'
import type { Game, MemoryDifficulty, MemoryResult } from '../lib/types'
import { useAsync } from '../lib/useAsync'
import { MemoryMatch } from '../games/memory/MemoryMatch'
import { Bingo } from '../games/bingo/Bingo'
import { WhatsMissing, type MissingSummary } from '../games/missing/WhatsMissing'
import { ClusterBuilder, type ClusterResult } from '../games/cluster/ClusterBuilder'
import { YamlBuilder, type YamlResult } from '../games/yaml/YamlBuilder'
import { TrafficRouter, type IngressResult } from '../games/ingress/TrafficRouter'
import { DeployCommander, type DeployResult } from '../games/deploy/DeployCommander'

const PLAYABLE = ['memory_match', 'whats_missing', 'bingo', 'scenario_cards', 'cluster_builder', 'yaml_builder', 'traffic_router', 'deploy_commander']

export default function Play() {
  const { slug } = useParams()
  const { data: game, loading, error, reload } = useAsync(() => api.getGame(slug!), [slug])
  if (loading) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!game) return <EmptyState title="Game tidak ditemukan" action={<Link to="/games" className="text-brand-600 underline">Kembali ke game</Link>} />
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
    return <EmptyState title={`${game.title} segera hadir`} body="Game ini belum bisa dimainkan. Cek lagi setelah instrukturmu mengaktifkannya." action={<Link to="/games" className="text-brand-600 underline text-sm">Kembali ke game</Link>} />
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
    setOutcome({
      badge: 'Selesai', score: r.score,
      stats: [['Waktu', fmtDuration(r.durationSeconds)], ['Langkah', r.moves], ['Salah', r.incorrect], ['Akurasi', `${Math.round((r.correct / Math.max(1, r.moves)) * 100)}%`]],
    })
    void persist(async () => {
      const saved = await api.finishMemorySession(sessionId.current!, r)
      setOutcome((cur) => (cur ? { ...cur, score: saved.score } : cur))
    })
  }

  function completeYaml(r: YamlResult) {
    setOutcome({
      badge: 'Selesai', score: r.score,
      stats: [['Waktu', fmtDuration(r.durationSeconds)], ['Ronde', r.correct], ['Salah', r.incorrect], ['Ronde', `${r.rounds.length}`]],
    })
    void persist(async () => { await api.completeSession(sessionId.current!) })
  }

  function completeIngress(r: IngressResult) {
    setOutcome({
      badge: 'Selesai', score: r.score,
      stats: [['Waktu', fmtDuration(r.durationSeconds)], ['Benar', r.correct], ['Salah', r.incorrect], ['Ronde', `${r.rounds.length}`]],
    })
    void persist(async () => { await api.completeSession(sessionId.current!) })
  }

  function completeDeploy(r: DeployResult) {
    setOutcome({
      badge: 'Selesai', score: r.score,
      stats: [['Waktu', fmtDuration(r.durationSeconds)], ['Benar', r.correct], ['Salah', r.incorrect], ['Ronde', `${r.rounds.length}`]],
    })
    void persist(async () => { await api.completeSession(sessionId.current!) })
  }

  function completeCluster(r: ClusterResult) {
    setOutcome({
      badge: 'Selesai', score: r.score,
      stats: [['Waktu', fmtDuration(r.durationSeconds)], ['Benar', r.correct], ['Salah', r.incorrect], ['Akurasi', `${Math.round((r.correct / Math.max(1, r.correct + r.incorrect)) * 100)}%`]],
    })
    void persist(async () => { await api.completeSession(sessionId.current!) })
  }

  function completeMissing(s: MissingSummary) {
    setOutcome({
      badge: 'Selesai', score: s.score,
      stats: [['Waktu', fmtDuration(s.durationSeconds)], ['Benar', s.correct], ['Salah', s.incorrect], ['Akurasi', `${Math.round((s.correct / Math.max(1, s.correct + s.incorrect)) * 100)}%`]],
    })
    void persist(async () => { await api.completeSession(sessionId.current!) })
  }

  if (outcome) {
    return (
      <div className="card max-w-xl mx-auto p-6 sm:p-8 text-center">
        <Badge tone="ok">{outcome.badge}</Badge>
        <h2 className="mt-3 text-2xl font-semibold">Kerja bagus!</h2>
        <div className="mt-5 text-5xl font-semibold tabular-nums text-brand-600">{outcome.score}</div>
        <div className="text-sm text-ink-mute">poin</div>
        <dl className="mt-6 grid grid-cols-4 gap-2 text-center">
          {outcome.stats.map(([k, v]) => (
            <div key={k} className="rounded-lg bg-canvas border border-line py-3">
              <dt className="text-xs text-ink-mute">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 text-sm min-h-5" aria-live="polite">
          {saveState === 'saving' ? <span className="text-ink-mute">Menyimpan hasil…</span> :
            saveState === 'saved' ? <span className="text-ok-700">Hasil tersimpan di riwayatmu.</span> :
            saveState === 'error' ? <span className="text-bad-700">Gagal menyimpan: {saveErr} <button className="underline" onClick={() => retry.current && persist(retry.current)}>Coba lagi</button></span> : null}
        </div>
        <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
          <Button onClick={() => { setOutcome(null); setSaveState('idle'); setRound(round + 1) }}>Main lagi</Button>
          <Link to="/games" className="h-10 px-4 inline-flex items-center justify-center rounded-lg border border-line-strong text-sm font-medium hover:bg-canvas">Kembali ke game</Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <GameHeader game={game} />
      {game.type === 'bingo' ? <Bingo gameId={game.id} />
        : game.type === 'yaml_builder' ? <YamlBuilder key={round} onStart={() => startSession()} onComplete={completeYaml} onAbandon={() => abandon()} />
        : game.type === 'traffic_router' ? <TrafficRouter key={round} onStart={() => startSession()} onComplete={completeIngress} onAbandon={() => abandon()} />
        : game.type === 'deploy_commander' ? <DeployCommander key={round} onStart={() => startSession()} onComplete={completeDeploy} onAbandon={() => abandon()} />
        : game.type === 'cluster_builder' ? <ClusterBuilder key={round} onStart={() => startSession()} onComplete={completeCluster} onAbandon={() => abandon()} />
        : game.type === 'memory_match'
        ? <MemoryStage key={round} game={game} onStart={startSession} onComplete={completeMemory} onAbandon={abandon} />
        : <MissingStage key={round} game={game} variant={game.type === 'scenario_cards' ? 'scenario' : 'missing'} onStart={startSession} onComplete={completeMissing} onAbandon={() => abandon()} sessionId={sessionId} />}
    </>
  )
}

function GameHeader({ game }: { game: Game }) {
  return (
    <div className="mb-6 max-w-3xl mx-auto">
      <Crumbs items={[{ label: 'Game', to: '/games' }, { label: game.title }]} />
      <div className="flex items-center gap-4">
        <GameArt type={game.type} className="hidden sm:block w-28 h-16 rounded-lg border border-line shrink-0" />
        <div>
          <h1 className="text-2xl font-semibold">{game.title}</h1>
          <p className="text-ink-soft">{game.description}</p>
        </div>
      </div>
    </div>
  )
}

function MemoryStage({ game, onStart, onComplete, onAbandon }: {
  game: Game; onStart: (d: string) => Promise<void>; onComplete: (r: MemoryResult) => void; onAbandon: (p: Partial<MemoryResult>) => void
}) {
  const levels = game.config.levels
  const pools = { sesi1: levels?.sesi1?.pairs ?? [], sesi2: levels?.sesi2?.pairs ?? [] }
  if (pools.sesi1.length < 4) return <EmptyState title="Konten belum cukup" body="Game ini butuh minimal 4 pasangan. Instruktur dapat menambahkannya di editor game." />
  return <MemoryMatch pools={pools} onStart={onStart} onComplete={onComplete} onAbandon={onAbandon} />
}

function MissingStage({ game, variant, onStart, onComplete, onAbandon, sessionId }: {
  game: Game; variant: 'missing' | 'scenario'; onStart: (level: string) => Promise<void>; onComplete: (s: MissingSummary) => void; onAbandon: () => void; sessionId: { current: string | null }
}) {
  async function start(level: MemoryDifficulty) {
    const qs = await api.getQuestions(game.id, level)
    if (!qs.length) return qs
    await onStart(level)
    return qs
  }
  return (
    <WhatsMissing variant={variant} onStart={start} onComplete={onComplete} onAbandon={onAbandon}
      onAnswer={(qid, answer, seconds) => api.answerQuestion(sessionId.current!, qid, answer, seconds)} />
  )
}
