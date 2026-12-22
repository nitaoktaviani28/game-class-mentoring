import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui'

/* ── Architecture slots ────────────────────────────────────────── */

interface Slot {
  id: string
  label: string
  hint: string
  zone: 'control-plane' | 'node'
  position: 'cp-top' | 'cp-mid-left' | 'cp-mid-right' | 'cp-bot-left' | 'cp-bot-right' | 'node-top-left' | 'node-top-right' | 'node-bot'
}

const SLOTS: Slot[] = [
  { id: 'ccm', label: 'cloud-controller-manager', hint: 'Logika khusus cloud provider', zone: 'control-plane', position: 'cp-top' },
  { id: 'etcd', label: 'etcd', hint: 'Key-value store untuk data cluster', zone: 'control-plane', position: 'cp-mid-left' },
  { id: 'api', label: 'kube-api-server', hint: 'Front-end API untuk seluruh cluster', zone: 'control-plane', position: 'cp-mid-right' },
  { id: 'sched', label: 'scheduler', hint: 'Memilih node untuk Pod baru', zone: 'control-plane', position: 'cp-bot-left' },
  { id: 'cm', label: 'controller manager', hint: 'Menjalankan controller loops', zone: 'control-plane', position: 'cp-bot-right' },
  { id: 'kubelet', label: 'kubelet', hint: 'Agen yang memastikan container berjalan', zone: 'node', position: 'node-top-left' },
  { id: 'kproxy', label: 'kube-proxy', hint: 'Network proxy untuk Service', zone: 'node', position: 'node-top-right' },
  { id: 'cri', label: 'Container Runtime (CRI)', hint: 'Menjalankan container (containerd / CRI-O)', zone: 'node', position: 'node-bot' },
]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] }
  return a
}

function calcScore(correct: number, total: number, seconds: number) {
  const accuracy = correct / total
  const timeBonus = Math.max(0, 1 - seconds / 180)
  return Math.round(accuracy * 800 + timeBonus * 200)
}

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

type Phase = 'intro' | 'playing' | 'review'

export function ClusterBuilder({ onStart, onComplete, onAbandon }: Props) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [pieces] = useState(() => shuffle(SLOTS))
  const [placed, setPlaced] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(SLOTS.map((s) => [s.position, null]))
  )
  const [selected, setSelected] = useState<string | null>(null)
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

  const usedIds = new Set(Object.values(placed).filter(Boolean))
  const unplaced = pieces.filter((p) => !usedIds.has(p.id))
  const allFilled = Object.values(placed).every((v) => v !== null)

  function handleSlotClick(position: string) {
    if (!selected) {
      const existing = placed[position]
      if (existing) {
        setPlaced((prev) => ({ ...prev, [position]: null }))
      }
      return
    }
    setPlaced((prev) => ({ ...prev, [position]: selected }))
    setSelected(null)
  }

  function submit() {
    const seconds = Math.round((Date.now() - startTime.current) / 1000)
    let correct = 0
    let incorrect = 0
    const details = SLOTS.map((slot) => {
      const placedId = placed[slot.position]
      const placedComp = SLOTS.find((s) => s.id === placedId)
      const ok = placedId === slot.id
      if (ok) correct++; else incorrect++
      return { component: slot.label, placed: placedComp?.label ?? '?', expected: slot.label, correct: ok }
    })
    const score = calcScore(correct, SLOTS.length, seconds)
    const r: ClusterResult = { durationSeconds: seconds, correct, incorrect, score, placements: details }
    abandoned.current = true
    setResults(r)
    setPhase('review')
    onComplete(r)
  }

  if (phase === 'intro') {
    return (
      <div className="card max-w-2xl mx-auto p-6 sm:p-8">
        <h2 className="text-xl font-semibold mb-2">Cluster Builder</h2>
        <p className="text-ink-soft mb-4">Susun komponen Kubernetes ke posisi yang benar dalam arsitektur cluster!</p>
        <div className="bg-canvas rounded-lg border border-line p-4 mb-6 text-sm space-y-2">
          <p className="font-medium">Cara bermain:</p>
          <ol className="list-decimal list-inside space-y-1 text-ink-soft">
            <li>Pilih komponen dari daftar di bawah.</li>
            <li>Klik slot kosong di diagram arsitektur untuk menempatkannya.</li>
            <li>Setiap komponen punya <em>hint</em> untuk membantu.</li>
            <li>Klik komponen yang sudah ditempatkan untuk melepasnya.</li>
            <li>Setelah semua terpasang, klik <strong>Periksa</strong> untuk lihat hasilnya.</li>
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
            <div key={p.expected} className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm ${p.correct ? 'bg-ok-50 text-ok-700' : 'bg-bad-50 text-bad-700'}`}>
              <span className="font-medium w-5">{p.correct ? '✓' : '✗'}</span>
              <span className="font-semibold flex-1">{p.expected}</span>
              {!p.correct && <span className="text-xs">Kamu taruh: {p.placed}</span>}
            </div>
          ))}
        </div>
      </div>
    )
  }

  const slotComp = (pos: string) => placed[pos] ? SLOTS.find((s) => s.id === placed[pos]) : null

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* ── Architecture Diagram ─────────────────────────────── */}
      <div className="card p-4 sm:p-6 overflow-x-auto">
        <div className="text-center font-bold text-sm text-ink-soft tracking-widest mb-4">CLUSTER</div>

        <div className="flex flex-col lg:flex-row gap-4 items-start min-w-[700px]">
          {/* ── Control Plane ───────────────────────────────── */}
          <div className="border-2 border-blue-400 rounded-xl p-4 flex-shrink-0" style={{ width: 320 }}>
            <div className="text-xs font-bold text-blue-500 tracking-wider mb-3">CONTROL PLANE</div>

            {/* cloud-controller-manager (top) */}
            <div className="mb-3">
              <ArchSlot position="cp-top" selected={selected} onClick={handleSlotClick} slotComp={slotComp} expectedLabel="cloud-controller-manager" />
            </div>

            {/* Arrows down */}
            <div className="flex justify-center mb-2">
              <svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 2v14M6 12l4 4 4-4" stroke="#94a3b8" strokeWidth="1.5" fill="none" /></svg>
            </div>

            {/* etcd + kube-api-server (middle row) */}
            <div className="flex gap-3 mb-3 items-center">
              <div className="flex-1">
                <ArchSlot position="cp-mid-left" selected={selected} onClick={handleSlotClick} slotComp={slotComp} expectedLabel="etcd" />
              </div>
              <svg width="24" height="12" viewBox="0 0 24 12"><path d="M2 6h20M18 2l4 4-4 4" stroke="#94a3b8" strokeWidth="1.5" fill="none" /><path d="M6 2L2 6l4 4" stroke="#94a3b8" strokeWidth="1.5" fill="none" /></svg>
              <div className="flex-[1.4]">
                <ArchSlot position="cp-mid-right" selected={selected} onClick={handleSlotClick} slotComp={slotComp} expectedLabel="kube-api-server" large />
              </div>
            </div>

            {/* Arrows down */}
            <div className="flex justify-center mb-2">
              <svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 2v14M6 12l4 4 4-4" stroke="#94a3b8" strokeWidth="1.5" fill="none" /></svg>
            </div>

            {/* scheduler + controller manager (bottom row) */}
            <div className="flex gap-3">
              <div className="flex-1">
                <ArchSlot position="cp-bot-left" selected={selected} onClick={handleSlotClick} slotComp={slotComp} expectedLabel="scheduler" />
                <div className="text-[10px] text-ink-mute text-center mt-1 italic">kube-scheduler</div>
              </div>
              <div className="flex-1">
                <ArchSlot position="cp-bot-right" selected={selected} onClick={handleSlotClick} slotComp={slotComp} expectedLabel="controller manager" />
                <div className="text-[10px] text-ink-mute text-center mt-1 italic">kube-controller-manager</div>
              </div>
            </div>
          </div>

          {/* ── Arrow CP → Nodes ────────────────────────────── */}
          <div className="hidden lg:flex flex-col items-center justify-center self-center gap-2">
            <svg width="40" height="20" viewBox="0 0 40 20"><path d="M2 10h34M32 6l4 4-4 4" stroke="#94a3b8" strokeWidth="1.5" fill="none" strokeDasharray="4 3" /></svg>
          </div>

          {/* ── Worker Nodes ────────────────────────────────── */}
          <div className="flex flex-col gap-4 flex-1">
            {/* Cloud Provider API */}
            <div className="self-end flex items-center gap-2 px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 text-xs font-medium">
              <svg width="22" height="16" viewBox="0 0 22 16"><path d="M17 14H5a4 4 0 01-.7-7.9A5.5 5.5 0 0115.9 5 3.5 3.5 0 0118 11.5h-.5A1.5 1.5 0 0017 14z" fill="#bae6fd" stroke="#38bdf8" strokeWidth="1.2" /></svg>
              CLOUD PROVIDER API
            </div>

            {/* Node 1 */}
            <NodeBox nodeNum={1} selected={selected} onClick={handleSlotClick} slotComp={slotComp} />

            {/* Node 2 (static / display only) */}
            <div className="border-2 border-gray-300 rounded-xl p-4 opacity-50">
              <div className="text-xs font-bold text-gray-400 tracking-wider mb-3">NODE 2</div>
              <div className="flex gap-3 mb-3">
                <div className="flex-1 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-[11px] text-gray-400">kubelet</div>
                <div className="flex-1 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-[11px] text-gray-400">kube-proxy</div>
              </div>
              <div className="flex gap-2">
                <div className="w-10 h-10 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center text-[10px] text-blue-400">pod</div>
              </div>
              <div className="text-[10px] text-gray-400 mt-2 text-right italic">CRI</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Draggable pieces ─────────────────────────────────── */}
      {unplaced.length > 0 && (
        <div className="card p-4">
          <p className="text-sm font-medium text-ink-soft mb-3">
            Komponen ({unplaced.length} tersisa) &mdash; pilih lalu klik slot di diagram:
          </p>
          <div className="flex flex-wrap gap-2">
            {unplaced.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelected(selected === c.id ? null : c.id)}
                className={`px-3 py-2 rounded-lg border-2 text-sm font-medium transition-all select-none text-left
                  ${selected === c.id ? 'border-blue-500 bg-blue-50 scale-105 shadow-pop ring-2 ring-blue-300' : 'border-line-strong bg-white hover:border-ink-mute'}`}
              >
                <div className="font-semibold">{c.label}</div>
                <div className="text-[11px] text-ink-mute font-normal">{c.hint}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {allFilled && (
        <div className="text-center">
          <Button onClick={submit}>Periksa Jawaban</Button>
        </div>
      )}
    </div>
  )
}

/* ── Architecture slot (drop target) ───────────────────────────── */

function ArchSlot({ position, selected, onClick, slotComp, expectedLabel, large }: {
  position: string; selected: string | null
  onClick: (pos: string) => void; slotComp: (pos: string) => Slot | null | undefined
  expectedLabel: string; large?: boolean
}) {
  const comp = slotComp(position)
  const isEmpty = !comp
  const isTarget = !!selected && isEmpty

  return (
    <button
      onClick={() => onClick(position)}
      className={`w-full rounded-lg border-2 text-xs font-semibold text-center transition-all
        ${large ? 'h-14 px-2' : 'h-11 px-2'}
        ${comp
          ? 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700 cursor-pointer'
          : isTarget
            ? 'bg-blue-50 border-blue-400 text-blue-500 border-dashed animate-pulse'
            : 'bg-gray-50 border-gray-300 text-gray-400 border-dashed'}`}
    >
      {comp ? comp.label : `? ${expectedLabel}`}
    </button>
  )
}

/* ── Worker Node box ───────────────────────────────────────────── */

function NodeBox({ nodeNum, selected, onClick, slotComp }: {
  nodeNum: number; selected: string | null
  onClick: (pos: string) => void; slotComp: (pos: string) => Slot | null | undefined
}) {
  return (
    <div className="border-2 border-blue-400 rounded-xl p-4">
      <div className="text-xs font-bold text-blue-500 tracking-wider mb-3">NODE {nodeNum}</div>

      {/* kubelet + kube-proxy */}
      <div className="flex gap-3 mb-3">
        <div className="flex-1">
          <ArchSlot position="node-top-left" selected={selected} onClick={onClick} slotComp={slotComp} expectedLabel="kubelet" />
        </div>
        <div className="flex-1">
          <ArchSlot position="node-top-right" selected={selected} onClick={onClick} slotComp={slotComp} expectedLabel="kube-proxy" />
        </div>
      </div>

      {/* Pods (decorative) */}
      <div className="flex gap-2 mb-2">
        <div className="w-11 h-11 rounded-lg bg-blue-600 flex items-center justify-center text-[10px] text-white font-semibold">pod</div>
        <div className="w-11 h-11 rounded-lg bg-blue-600 flex items-center justify-center text-[10px] text-white font-semibold">pod</div>
        <div className="w-11 h-11 rounded-lg bg-blue-600 flex items-center justify-center text-[10px] text-white font-semibold">pod</div>
      </div>

      {/* CRI slot */}
      <ArchSlot position="node-bot" selected={selected} onClick={onClick} slotComp={slotComp} expectedLabel="Container Runtime (CRI)" />
    </div>
  )
}
