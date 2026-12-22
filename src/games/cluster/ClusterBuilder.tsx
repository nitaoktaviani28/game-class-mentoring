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

function calcScore(correct: number, total: number, seconds: number, attempts: number) {
  const accuracy = correct / total
  const timeBonus = Math.max(0, 1 - seconds / 180)
  const attemptPenalty = Math.max(0, 1 - (attempts - 1) * 0.15)
  return Math.round(accuracy * 600 + timeBonus * 200 + attemptPenalty * 200)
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

type Phase = 'intro' | 'placing' | 'checking' | 'done'
type SlotResult = Record<string, boolean>

export function ClusterBuilder({ onStart, onComplete, onAbandon }: Props) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [pieces] = useState(() => shuffle(SLOTS))
  const [placed, setPlaced] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(SLOTS.map((s) => [s.position, null]))
  )
  const [selected, setSelected] = useState<string | null>(null)
  const [slotResults, setSlotResults] = useState<SlotResult>({})
  const [attempts, setAttempts] = useState(0)
  const startTime = useRef(0)
  const abandoned = useRef(false)

  useEffect(() => {
    return () => { if (!abandoned.current && (phase === 'placing' || phase === 'checking')) { abandoned.current = true; onAbandon() } }
  }, [phase, onAbandon])

  const begin = useCallback(async () => {
    await onStart()
    startTime.current = Date.now()
    setPhase('placing')
  }, [onStart])

  const usedIds = new Set(Object.values(placed).filter(Boolean))
  const unplaced = pieces.filter((p) => !usedIds.has(p.id))
  const allFilled = Object.values(placed).every((v) => v !== null)

  function handleSlotClick(position: string) {
    if (phase === 'checking') {
      if (!slotResults[position]) {
        setPlaced((prev) => ({ ...prev, [position]: null }))
        setSlotResults((prev) => { const n = { ...prev }; delete n[position]; return n })
        setPhase('placing')
      }
      return
    }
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

  function check() {
    const results: SlotResult = {}
    let allCorrect = true
    SLOTS.forEach((slot) => {
      const ok = placed[slot.position] === slot.id
      results[slot.position] = ok
      if (!ok) allCorrect = false
    })
    setSlotResults(results)
    setAttempts((a) => a + 1)

    if (allCorrect) {
      const seconds = Math.round((Date.now() - startTime.current) / 1000)
      const newAttempts = attempts + 1
      const score = calcScore(SLOTS.length, SLOTS.length, seconds, newAttempts)
      const details = SLOTS.map((slot) => {
        const placedComp = SLOTS.find((s) => s.id === placed[slot.position])
        return { component: slot.label, placed: placedComp?.label ?? '?', expected: slot.label, correct: true }
      })
      const r: ClusterResult = { durationSeconds: seconds, correct: SLOTS.length, incorrect: 0, score, placements: details }
      abandoned.current = true
      setPhase('done')
      onComplete(r)
    } else {
      setPhase('checking')
    }
  }

  function fixAgain() {
    const wrongPositions = Object.entries(slotResults).filter(([, ok]) => !ok).map(([pos]) => pos)
    wrongPositions.forEach((pos) => {
      setPlaced((prev) => ({ ...prev, [pos]: null }))
    })
    setSlotResults((prev) => {
      const n = { ...prev }
      wrongPositions.forEach((pos) => delete n[pos])
      return n
    })
    setPhase('placing')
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
            <li>Klik <strong>Periksa</strong> — yang benar jadi <span className="text-ok-700 font-semibold">hijau</span>, salah jadi <span className="text-bad-700 font-semibold">merah</span>.</li>
            <li>Perbaiki yang salah, lalu periksa lagi sampai semua benar!</li>
          </ol>
        </div>
        <Button onClick={begin}>Mulai</Button>
      </div>
    )
  }

  const slotComp = (pos: string) => placed[pos] ? SLOTS.find((s) => s.id === placed[pos]) : null

  const wrongCount = Object.values(slotResults).filter((ok) => !ok).length

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Status bar */}
      {phase === 'checking' && (
        <div className="card p-4 bg-warn-50 border-warn-500 flex flex-col sm:flex-row items-center gap-3 text-sm">
          <span className="font-semibold text-warn-700">{wrongCount} komponen salah posisi!</span>
          <span className="text-ink-soft">Klik komponen merah untuk melepasnya, atau klik tombol di bawah untuk melepas semua yang salah.</span>
          <Button variant="secondary" size="sm" onClick={fixAgain} className="ml-auto">Lepas yang salah</Button>
        </div>
      )}

      {/* ── Architecture Diagram ─────────────────────────────── */}
      <div className="card p-4 sm:p-6 overflow-x-auto">
        <div className="text-center font-bold text-sm text-ink-soft tracking-widest mb-4">CLUSTER</div>

        <div className="flex flex-col lg:flex-row gap-4 items-start min-w-[700px]">
          {/* ── Control Plane ───────────────────────────────── */}
          <div className="border-2 border-blue-400 rounded-xl p-4 flex-shrink-0" style={{ width: 320 }}>
            <div className="text-xs font-bold text-blue-500 tracking-wider mb-3">CONTROL PLANE</div>

            {/* cloud-controller-manager (top) */}
            <div className="mb-3">
              <ArchSlot position="cp-top" selected={selected} onClick={handleSlotClick} slotComp={slotComp} result={slotResults['cp-top']} checking={phase === 'checking'} />
            </div>

            {/* Arrows down */}
            <div className="flex justify-center mb-2">
              <svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 2v14M6 12l4 4 4-4" stroke="#94a3b8" strokeWidth="1.5" fill="none" /></svg>
            </div>

            {/* etcd + kube-api-server (middle row) */}
            <div className="flex gap-3 mb-3 items-center">
              <div className="flex-1">
                <ArchSlot position="cp-mid-left" selected={selected} onClick={handleSlotClick} slotComp={slotComp} result={slotResults['cp-mid-left']} checking={phase === 'checking'} />
              </div>
              <svg width="24" height="12" viewBox="0 0 24 12"><path d="M2 6h20M18 2l4 4-4 4" stroke="#94a3b8" strokeWidth="1.5" fill="none" /><path d="M6 2L2 6l4 4" stroke="#94a3b8" strokeWidth="1.5" fill="none" /></svg>
              <div className="flex-[1.4]">
                <ArchSlot position="cp-mid-right" selected={selected} onClick={handleSlotClick} slotComp={slotComp} result={slotResults['cp-mid-right']} checking={phase === 'checking'} large />
              </div>
            </div>

            {/* Arrows down */}
            <div className="flex justify-center mb-2">
              <svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 2v14M6 12l4 4 4-4" stroke="#94a3b8" strokeWidth="1.5" fill="none" /></svg>
            </div>

            {/* scheduler + controller manager (bottom row) */}
            <div className="flex gap-3">
              <div className="flex-1">
                <ArchSlot position="cp-bot-left" selected={selected} onClick={handleSlotClick} slotComp={slotComp} result={slotResults['cp-bot-left']} checking={phase === 'checking'} />
              </div>
              <div className="flex-1">
                <ArchSlot position="cp-bot-right" selected={selected} onClick={handleSlotClick} slotComp={slotComp} result={slotResults['cp-bot-right']} checking={phase === 'checking'} />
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
            <NodeBox nodeNum={1} selected={selected} onClick={handleSlotClick} slotComp={slotComp} slotResults={slotResults} checking={phase === 'checking'} />

            {/* Node 2 (decorative) */}
            <div className="border-2 border-gray-300 rounded-xl p-4 opacity-40">
              <div className="text-xs font-bold text-gray-400 tracking-wider mb-3">NODE 2</div>
              <div className="flex gap-3 mb-3">
                <div className="flex-1 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-[11px] text-gray-400">?</div>
                <div className="flex-1 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-[11px] text-gray-400">?</div>
              </div>
              <div className="flex gap-2">
                <div className="w-10 h-10 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center text-[10px] text-blue-400">pod</div>
              </div>
              <div className="text-[10px] text-gray-400 mt-2 text-right italic">?</div>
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

      {/* Submit / Check */}
      {allFilled && phase === 'placing' && (
        <div className="text-center">
          <Button onClick={check}>Periksa Jawaban</Button>
        </div>
      )}
    </div>
  )
}

/* ── Architecture slot (drop target) ───────────────────────────── */

function ArchSlot({ position, selected, onClick, slotComp, result, checking, large }: {
  position: string; selected: string | null
  onClick: (pos: string) => void; slotComp: (pos: string) => Slot | null | undefined
  result?: boolean; checking: boolean; large?: boolean
}) {
  const comp = slotComp(position)
  const isEmpty = !comp
  const isTarget = !!selected && isEmpty
  const showResult = checking && result !== undefined

  let style: string
  if (showResult && result) {
    style = 'bg-ok-500 border-ok-500 text-white'
  } else if (showResult && !result) {
    style = 'bg-bad-500 border-bad-500 text-white cursor-pointer hover:bg-bad-700 animate-pulse'
  } else if (comp) {
    style = 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700 cursor-pointer'
  } else if (isTarget) {
    style = 'bg-blue-50 border-blue-400 text-blue-500 border-dashed animate-pulse'
  } else {
    style = 'bg-gray-50 border-gray-300 text-gray-400 border-dashed'
  }

  return (
    <button
      onClick={() => onClick(position)}
      className={`w-full rounded-lg border-2 text-xs font-semibold text-center transition-all ${large ? 'h-14 px-2' : 'h-11 px-2'} ${style}`}
    >
      {comp ? comp.label : '?'}
      {showResult && !result && <span className="ml-1 text-[10px] opacity-75">(klik untuk lepas)</span>}
    </button>
  )
}

/* ── Worker Node box ───────────────────────────────────────────── */

function NodeBox({ nodeNum, selected, onClick, slotComp, slotResults, checking }: {
  nodeNum: number; selected: string | null
  onClick: (pos: string) => void; slotComp: (pos: string) => Slot | null | undefined
  slotResults: SlotResult; checking: boolean
}) {
  return (
    <div className="border-2 border-blue-400 rounded-xl p-4">
      <div className="text-xs font-bold text-blue-500 tracking-wider mb-3">NODE {nodeNum}</div>

      <div className="flex gap-3 mb-3">
        <div className="flex-1">
          <ArchSlot position="node-top-left" selected={selected} onClick={onClick} slotComp={slotComp} result={slotResults['node-top-left']} checking={checking} />
        </div>
        <div className="flex-1">
          <ArchSlot position="node-top-right" selected={selected} onClick={onClick} slotComp={slotComp} result={slotResults['node-top-right']} checking={checking} />
        </div>
      </div>

      {/* Pods (decorative) */}
      <div className="flex gap-2 mb-2">
        <div className="w-11 h-11 rounded-lg bg-blue-600 flex items-center justify-center text-[10px] text-white font-semibold">pod</div>
        <div className="w-11 h-11 rounded-lg bg-blue-600 flex items-center justify-center text-[10px] text-white font-semibold">pod</div>
        <div className="w-11 h-11 rounded-lg bg-blue-600 flex items-center justify-center text-[10px] text-white font-semibold">pod</div>
      </div>

      <ArchSlot position="node-bot" selected={selected} onClick={onClick} slotComp={slotComp} result={slotResults['node-bot']} checking={checking} />
    </div>
  )
}
