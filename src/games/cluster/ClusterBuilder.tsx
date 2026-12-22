import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui'

/* ── Architecture data ─────────────────────────────────────────── */

interface Component {
  id: string
  label: string
  hint: string
  zone: 'control-plane' | 'node'
}

const COMPONENTS: Component[] = [
  { id: 'api', label: 'kube-apiserver', hint: 'Front-end API untuk seluruh cluster', zone: 'control-plane' },
  { id: 'etcd', label: 'etcd', hint: 'Key-value store untuk data cluster', zone: 'control-plane' },
  { id: 'sched', label: 'kube-scheduler', hint: 'Memilih node untuk Pod baru', zone: 'control-plane' },
  { id: 'cm', label: 'kube-controller-manager', hint: 'Menjalankan controller loops', zone: 'control-plane' },
  { id: 'ccm', label: 'cloud-controller-manager', hint: 'Logika khusus cloud provider', zone: 'control-plane' },
  { id: 'kubelet', label: 'kubelet', hint: 'Agen yang memastikan container berjalan', zone: 'node' },
  { id: 'kproxy', label: 'kube-proxy', hint: 'Network proxy untuk Service', zone: 'node' },
  { id: 'cri', label: 'Container Runtime', hint: 'Menjalankan container (containerd / CRI-O)', zone: 'node' },
]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] }
  return a
}

/* ── Scoring ───────────────────────────────────────────────────── */

function calcScore(correct: number, total: number, seconds: number) {
  const accuracy = correct / total
  const timeBonus = Math.max(0, 1 - seconds / 180)
  return Math.round(accuracy * 800 + timeBonus * 200)
}

/* ── Types ─────────────────────────────────────────────────────── */

export interface ClusterResult {
  durationSeconds: number
  correct: number
  incorrect: number
  score: number
  placements: { component: string; placed: string; expected: string; correct: boolean }[]
}

interface Props {
  onStart: () => Promise<void>
  onComplete: (r: ClusterResult) => void
  onAbandon: () => void
}

/* ── Component ─────────────────────────────────────────────────── */

type Phase = 'intro' | 'playing' | 'review'

export function ClusterBuilder({ onStart, onComplete, onAbandon }: Props) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [pieces] = useState(() => shuffle(COMPONENTS))
  const [placements, setPlacements] = useState<Record<string, 'control-plane' | 'node' | null>>(() =>
    Object.fromEntries(COMPONENTS.map((c) => [c.id, null]))
  )
  const [dragging, setDragging] = useState<string | null>(null)
  const [hoverZone, setHoverZone] = useState<string | null>(null)
  const [results, setResults] = useState<ClusterResult | null>(null)
  const startTime = useRef(0)
  const abandoned = useRef(false)

  useEffect(() => {
    return () => { if (!abandoned.current && phase === 'playing') { abandoned.current = true; onAbandon() } }
  }, [phase, onAbandon])

  const begin = useCallback(async () => {
    await onStart()
    startTime.current = Date.now()
    setPhase('playing')
  }, [onStart])

  const unplaced = pieces.filter((c) => placements[c.id] === null)

  function handleDrop(zone: 'control-plane' | 'node') {
    if (!dragging) return
    setPlacements((prev) => ({ ...prev, [dragging]: zone }))
    setDragging(null)
    setHoverZone(null)
  }

  function undoPlace(id: string) {
    setPlacements((prev) => ({ ...prev, [id]: null }))
  }

  function submit() {
    const seconds = Math.round((Date.now() - startTime.current) / 1000)
    let correct = 0
    let incorrect = 0
    const details = COMPONENTS.map((c) => {
      const placed = placements[c.id]!
      const ok = placed === c.zone
      if (ok) correct++; else incorrect++
      return { component: c.label, placed, expected: c.zone, correct: ok }
    })
    const score = calcScore(correct, COMPONENTS.length, seconds)
    const r: ClusterResult = { durationSeconds: seconds, correct, incorrect, score, placements: details }
    abandoned.current = true
    setResults(r)
    setPhase('review')
    onComplete(r)
  }

  const allPlaced = unplaced.length === 0

  /* ── Drag handlers (pointer events for touch + mouse) ──────── */

  function onPieceDown(id: string) { setDragging(id) }

  function onZoneEnter(zone: string) { if (dragging) setHoverZone(zone) }
  function onZoneLeave() { setHoverZone(null) }

  /* ── Render ─────────────────────────────────────────────────── */

  if (phase === 'intro') {
    return (
      <div className="card max-w-2xl mx-auto p-6 sm:p-8">
        <h2 className="text-xl font-semibold mb-2">Cluster Builder</h2>
        <p className="text-ink-soft mb-4">Susun komponen Kubernetes ke posisi yang benar dalam arsitektur cluster!</p>
        <div className="bg-canvas rounded-lg border border-line p-4 mb-6 text-sm space-y-2">
          <p className="font-medium">Cara bermain:</p>
          <ol className="list-decimal list-inside space-y-1 text-ink-soft">
            <li>Drag komponen dari daftar ke zona yang benar: <strong>Control Plane</strong> atau <strong>Worker Node</strong>.</li>
            <li>Setiap komponen punya <em>hint</em> untuk membantu.</li>
            <li>Setelah semua terpasang, klik <strong>Periksa</strong> untuk lihat hasilnya.</li>
            <li>Skor dihitung dari ketepatan dan kecepatan (maks 1000 poin).</li>
          </ol>
        </div>
        <Button onClick={begin}>Mulai</Button>
      </div>
    )
  }

  if (phase === 'review' && results) {
    return (
      <div className="card max-w-2xl mx-auto p-6 sm:p-8">
        <h2 className="text-xl font-semibold mb-4">Hasil Penempatan</h2>
        <div className="space-y-2">
          {results.placements.map((p) => (
            <div key={p.component} className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm ${p.correct ? 'bg-ok-50 text-ok-700' : 'bg-bad-50 text-bad-700'}`}>
              <span className="font-medium w-5">{p.correct ? '✓' : '✗'}</span>
              <span className="font-semibold flex-1">{p.component}</span>
              {!p.correct && (
                <span className="text-xs">
                  Kamu: {p.placed === 'control-plane' ? 'Control Plane' : 'Node'} &rarr; Benar: {p.expected === 'control-plane' ? 'Control Plane' : 'Node'}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }

  /* Playing phase */
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Architecture diagram */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Control Plane */}
        <DropZone
          title="Control Plane"
          subtitle="Master / Head node"
          color="brand"
          placements={placements}
          isOver={hoverZone === 'control-plane'}
          onDrop={() => handleDrop('control-plane')}
          onEnter={() => onZoneEnter('control-plane')}
          onLeave={onZoneLeave}
          onUndo={undoPlace}
          showResult={false}
        />
        {/* Worker Node */}
        <DropZone
          title="Worker Node"
          subtitle="Menjalankan workload"
          color="grape"
          placements={placements}
          isOver={hoverZone === 'node'}
          onDrop={() => handleDrop('node')}
          onEnter={() => onZoneEnter('node')}
          onLeave={onZoneLeave}
          onUndo={undoPlace}
          showResult={false}
        />
      </div>

      {/* Connection hint */}
      <div className="text-center text-xs text-ink-mute">
        kubelet &amp; kube-proxy berkomunikasi dengan kube-apiserver di Control Plane
      </div>

      {/* Draggable pieces */}
      {unplaced.length > 0 && (
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-soft mb-3">Komponen ({unplaced.length} tersisa) &mdash; tap lalu tap zona tujuan:</p>
          <div className="flex flex-wrap gap-2">
            {unplaced.map((c) => (
              <button
                key={c.id}
                onPointerDown={() => onPieceDown(c.id)}
                onClick={() => onPieceDown(c.id)}
                className={`group relative px-3 py-2 rounded-lg border-2 text-sm font-medium cursor-grab active:cursor-grabbing transition-all select-none
                  ${dragging === c.id ? 'border-brand-500 bg-brand-50 scale-105 shadow-pop' : 'border-line-strong bg-white hover:border-ink-mute'}`}
              >
                <div>{c.label}</div>
                <div className="text-[11px] text-ink-mute font-normal">{c.hint}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Submit */}
      {allPlaced && (
        <div className="text-center">
          <Button onClick={submit}>Periksa Jawaban</Button>
        </div>
      )}
    </div>
  )
}

/* ── Drop zone ─────────────────────────────────────────────────── */

function DropZone({ title, subtitle, color, placements, isOver, onDrop, onEnter, onLeave, onUndo, showResult }: {
  title: string; subtitle: string; color: 'brand' | 'grape'
  placements: Record<string, string | null>
  isOver: boolean; onDrop: () => void; onEnter: () => void; onLeave: () => void
  onUndo: (id: string) => void; showResult: boolean
}) {
  const allPlaced = COMPONENTS.filter((c) => placements[c.id] === (color === 'brand' ? 'control-plane' : 'node'))

  const borderColor = color === 'brand' ? 'border-brand-500' : 'border-grape-500'
  const bgColor = color === 'brand' ? 'bg-brand-50' : 'bg-grape-50'
  const headerBg = color === 'brand' ? 'bg-brand-500' : 'bg-grape-500'

  return (
    <div
      className={`rounded-xl border-2 transition-all min-h-[200px] ${isOver ? `${borderColor} ${bgColor} scale-[1.02]` : 'border-line bg-white'}`}
      onClick={onDrop}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
    >
      <div className={`${headerBg} text-white px-4 py-2 rounded-t-[10px]`}>
        <div className="font-semibold text-sm">{title}</div>
        <div className="text-[11px] opacity-75">{subtitle}</div>
      </div>
      <div className="p-3 space-y-2 min-h-[120px]">
        {allPlaced.length === 0 ? (
          <div className="h-full flex items-center justify-center text-ink-mute text-sm py-8">
            {isOver ? 'Lepaskan di sini' : 'Taruh komponen di sini'}
          </div>
        ) : (
          allPlaced.map((c) => {
            const comp = COMPONENTS.find((x) => x.id === c.id)!
            const isCorrect = comp.zone === (color === 'brand' ? 'control-plane' : 'node')
            return (
              <div
                key={c.id}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm border transition-colors
                  ${showResult
                    ? isCorrect ? 'bg-ok-50 border-ok-500 text-ok-700' : 'bg-bad-50 border-bad-500 text-bad-700'
                    : 'bg-canvas border-line hover:border-ink-mute cursor-pointer'}`}
                onClick={(e) => { e.stopPropagation(); if (!showResult) onUndo(c.id) }}
              >
                <span className="font-medium flex-1">{comp.label}</span>
                {!showResult && <span className="text-[11px] text-ink-mute">&times; hapus</span>}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
