import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui'

/* ── YAML Challenges ───────────────────────────────────────────── */

interface YamlChallenge {
  title: string
  description: string
  blocks: string[]
}

const CHALLENGES: YamlChallenge[] = [
  {
    title: 'Pod',
    description: 'Susun manifest untuk membuat sebuah Pod bernama "web" yang menjalankan image nginx.',
    blocks: [
      'apiVersion: v1',
      'kind: Pod',
      'metadata:\n  name: web',
      'spec:\n  containers:\n  - name: nginx\n    image: nginx:latest\n    ports:\n    - containerPort: 80',
    ],
  },
  {
    title: 'Deployment',
    description: 'Susun manifest Deployment bernama "web-app" dengan 3 replika, menggunakan image nginx.',
    blocks: [
      'apiVersion: apps/v1',
      'kind: Deployment',
      'metadata:\n  name: web-app',
      'spec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: web',
      '  template:\n    metadata:\n      labels:\n        app: web',
      '    spec:\n      containers:\n      - name: nginx\n        image: nginx:latest\n        ports:\n        - containerPort: 80',
    ],
  },
  {
    title: 'Service ClusterIP',
    description: 'Susun manifest Service ClusterIP bernama "web-svc" untuk mengarahkan traffic ke Pod berlabel app: web di port 80.',
    blocks: [
      'apiVersion: v1',
      'kind: Service',
      'metadata:\n  name: web-svc',
      'spec:\n  type: ClusterIP',
      '  selector:\n    app: web',
      '  ports:\n  - port: 80\n    targetPort: 80',
    ],
  },
  {
    title: 'Service NodePort',
    description: 'Susun manifest Service NodePort bernama "web-np" untuk mengekspos aplikasi ke luar cluster pada port 30080.',
    blocks: [
      'apiVersion: v1',
      'kind: Service',
      'metadata:\n  name: web-np',
      'spec:\n  type: NodePort',
      '  selector:\n    app: web',
      '  ports:\n  - port: 80\n    targetPort: 80\n    nodePort: 30080',
    ],
  },
  {
    title: 'Full Stack: Deployment + Service',
    description: 'Susun manifest lengkap: Deployment "web-app" (3 replika, nginx) DAN Service NodePort "web-np" (port 30080) dalam satu file. Pisahkan kedua manifest dengan "---".',
    blocks: [
      'apiVersion: apps/v1',
      'kind: Deployment',
      'metadata:\n  name: web-app',
      'spec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: web',
      '  template:\n    metadata:\n      labels:\n        app: web\n    spec:\n      containers:\n      - name: nginx\n        image: nginx:latest\n        ports:\n        - containerPort: 80',
      '---',
      'apiVersion: v1',
      'kind: Service',
      'metadata:\n  name: web-np',
      'spec:\n  type: NodePort\n  selector:\n    app: web',
      '  ports:\n  - port: 80\n    targetPort: 80\n    nodePort: 30080',
    ],
  },
]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] }
  return a
}

/* ── Types ─────────────────────────────────────────────────────── */

export interface YamlResult {
  durationSeconds: number
  correct: number
  incorrect: number
  score: number
  rounds: { title: string; attempts: number; correct: boolean }[]
}

interface Props {
  onStart: () => Promise<void>
  onComplete: (r: YamlResult) => void
  onAbandon: () => void
}

type Phase = 'intro' | 'playing' | 'checking' | 'correct' | 'done'

function makeOrder(challenge: YamlChallenge) {
  return shuffle(Array.from({ length: challenge.blocks.length }, (_, i) => i))
}

/* ── Component ─────────────────────────────────────────────────── */

export function YamlBuilder({ onStart, onComplete, onAbandon }: Props) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [roundIdx, setRoundIdx] = useState(0)
  const [order, setOrder] = useState<number[]>(() => makeOrder(CHALLENGES[0]))
  const [blockResults, setBlockResults] = useState<boolean[]>([])
  const [roundAttempts, setRoundAttempts] = useState(0)
  const [totalAttempts, setTotalAttempts] = useState(0)
  const [roundLog, setRoundLog] = useState<{ title: string; attempts: number; correct: boolean }[]>([])
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null)
  const startTime = useRef(0)
  const abandoned = useRef(false)

  const challenge = CHALLENGES[roundIdx]

  useEffect(() => {
    return () => { if (!abandoned.current && phase !== 'intro' && phase !== 'done') { abandoned.current = true; onAbandon() } }
  }, [phase, onAbandon])

  const begin = useCallback(async () => {
    await onStart()
    startTime.current = Date.now()
    setOrder(makeOrder(CHALLENGES[0]))
    setBlockResults([])
    setRoundAttempts(0)
    setPhase('playing')
  }, [onStart])

  /* ── Drag & drop handlers ──────────────────────────────────── */

  function handleDragStart(pos: number) {
    if (phase !== 'playing') return
    setDragIdx(pos)
  }

  function handleDragOver(e: React.DragEvent, pos: number) {
    e.preventDefault()
    if (dragIdx === null || dragIdx === pos) return
    setDragOverIdx(pos)
  }

  function handleDrop(pos: number) {
    if (dragIdx === null || dragIdx === pos) { setDragIdx(null); setDragOverIdx(null); return }
    setOrder((prev) => {
      const n = [...prev]
      const [removed] = n.splice(dragIdx, 1)
      n.splice(pos, 0, removed)
      return n
    })
    setDragIdx(null)
    setDragOverIdx(null)
  }

  function handleDragEnd() {
    setDragIdx(null)
    setDragOverIdx(null)
  }

  /* ── Touch drag (mobile) ───────────────────────────────────── */

  const touchStart = useRef<{ idx: number; y: number } | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  function handleTouchStart(pos: number, e: React.TouchEvent) {
    if (phase !== 'playing') return
    touchStart.current = { idx: pos, y: e.touches[0].clientY }
    setDragIdx(pos)
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (!touchStart.current || !listRef.current) return
    const touch = e.touches[0]
    const items = listRef.current.querySelectorAll('[data-pos]')
    for (const item of items) {
      const rect = item.getBoundingClientRect()
      if (touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
        const pos = Number(item.getAttribute('data-pos'))
        if (pos !== touchStart.current.idx) setDragOverIdx(pos)
        break
      }
    }
  }

  function handleTouchEnd() {
    if (dragIdx !== null && dragOverIdx !== null && dragIdx !== dragOverIdx) {
      handleDrop(dragOverIdx)
    }
    touchStart.current = null
    setDragIdx(null)
    setDragOverIdx(null)
  }

  /* ── Game logic ────────────────────────────────────────────── */

  function check() {
    const res = order.map((val, i) => val === i)
    setBlockResults(res)
    setRoundAttempts((a) => a + 1)
    setTotalAttempts((t) => t + 1)
    setPhase(res.every(Boolean) ? 'correct' : 'checking')
  }

  function fixAgain() {
    setBlockResults([])
    setPhase('playing')
  }

  function nextRound() {
    const updatedLog = [...roundLog, { title: challenge.title, attempts: roundAttempts, correct: true }]
    setRoundLog(updatedLog)

    if (roundIdx + 1 >= CHALLENGES.length) {
      const seconds = Math.round((Date.now() - startTime.current) / 1000)
      const timeBonus = Math.max(0, 1 - seconds / 300)
      const attemptPenalty = Math.max(0, 1 - (totalAttempts - CHALLENGES.length) * 0.05)
      const score = Math.round(600 + timeBonus * 200 + attemptPenalty * 200)
      const r: YamlResult = { durationSeconds: seconds, correct: CHALLENGES.length, incorrect: 0, score, rounds: updatedLog }
      abandoned.current = true
      setPhase('done')
      onComplete(r)
      return
    }

    const nextIdx = roundIdx + 1
    setRoundIdx(nextIdx)
    setOrder(makeOrder(CHALLENGES[nextIdx]))
    setBlockResults([])
    setRoundAttempts(0)
    setPhase('playing')
  }

  if (phase === 'intro') {
    return (
      <div className="card max-w-2xl mx-auto p-6 sm:p-8">
        <h2 className="text-xl font-semibold mb-2">YAML Builder</h2>
        <p className="text-ink-soft mb-4">Susun potongan YAML menjadi manifest Kubernetes yang benar!</p>
        <div className="bg-canvas rounded-lg border border-line p-4 mb-6 text-sm space-y-2">
          <p className="font-medium">Cara bermain:</p>
          <ol className="list-decimal list-inside space-y-1 text-ink-soft">
            <li>Baca deskripsi manifest yang harus dibuat.</li>
            <li><strong>Drag & drop</strong> blok YAML ke urutan yang benar.</li>
            <li>Klik <strong>Periksa</strong> — blok benar jadi <span className="text-ok-700 font-semibold">hijau</span>, salah jadi <span className="text-bad-700 font-semibold">merah</span>.</li>
            <li>Perbaiki urutan yang salah, lalu periksa lagi sampai benar.</li>
            <li>Ada {CHALLENGES.length} ronde: {CHALLENGES.map((c) => c.title).join(', ')}.</li>
          </ol>
        </div>
        <Button onClick={begin}>Mulai</Button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Round header */}
      <div className="card p-4 flex items-center gap-4">
        <div className="flex gap-1">
          {CHALLENGES.map((_, i) => (
            <div key={i} className={`w-8 h-2 rounded-full ${i < roundIdx ? 'bg-ok-500' : i === roundIdx ? 'bg-brand-500' : 'bg-gray-200'}`} />
          ))}
        </div>
        <div className="text-sm font-medium">Ronde {roundIdx + 1}/{CHALLENGES.length}: <span className="text-brand-600">{challenge.title}</span></div>
      </div>

      {/* Description */}
      <div className="card p-4 bg-blue-50 border-blue-200">
        <p className="text-sm text-blue-800">{challenge.description}</p>
      </div>

      {/* Status bar */}
      {phase === 'checking' && (
        <div className="card p-4 bg-warn-50 border-warn-500 flex flex-col sm:flex-row items-center gap-3 text-sm">
          <span className="font-semibold text-warn-700">Urutan belum benar!</span>
          <span className="text-ink-soft">Drag blok merah ke posisi yang benar.</span>
          <Button variant="secondary" size="sm" onClick={fixAgain} className="ml-auto">Coba lagi</Button>
        </div>
      )}

      {phase === 'correct' && (
        <div className="card p-4 bg-ok-50 border-ok-500 flex flex-col sm:flex-row items-center gap-3 text-sm">
          <span className="font-semibold text-ok-700">Benar! Manifest {challenge.title} sudah tepat.</span>
          <Button size="sm" onClick={nextRound} className="ml-auto">
            {roundIdx + 1 >= CHALLENGES.length ? 'Lihat Hasil' : 'Ronde Berikutnya'}
          </Button>
        </div>
      )}

      {/* YAML blocks — drag & drop */}
      <div className="card p-4 space-y-1" ref={listRef}>
        <div className="text-xs text-ink-mute font-medium mb-2">Drag & drop blok YAML ke urutan yang benar:</div>
        {order.map((blockIdx, pos) => {
          const block = challenge.blocks[blockIdx]
          const result = blockResults[pos]
          const isCorrect = result === true
          const isWrong = result === false
          const showResult = phase === 'checking' || phase === 'correct'
          const isDragging = dragIdx === pos
          const isOver = dragOverIdx === pos

          return (
            <div
              key={`${roundIdx}-${blockIdx}`}
              data-pos={pos}
              draggable={phase === 'playing'}
              onDragStart={() => handleDragStart(pos)}
              onDragOver={(e) => handleDragOver(e, pos)}
              onDrop={() => handleDrop(pos)}
              onDragEnd={handleDragEnd}
              onTouchStart={(e) => handleTouchStart(pos, e)}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className={`flex items-stretch rounded-lg border-2 transition-all select-none
                ${phase === 'playing' ? 'cursor-grab active:cursor-grabbing' : ''}
                ${isDragging ? 'opacity-40 scale-95' : ''}
                ${isOver && !isDragging ? 'border-brand-500 bg-brand-50' : ''}
                ${showResult && isCorrect ? 'border-ok-500 bg-ok-50' : ''}
                ${showResult && isWrong ? 'border-bad-500 bg-bad-50' : ''}
                ${!showResult && !isDragging && !isOver ? 'border-line bg-white hover:border-ink-mute' : ''}`}
            >
              {/* Drag handle */}
              <div className="flex items-center px-2 border-r border-line text-ink-mute shrink-0">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" opacity="0.4">
                  <circle cx="5" cy="3" r="1.2" /><circle cx="9" cy="3" r="1.2" />
                  <circle cx="5" cy="7" r="1.2" /><circle cx="9" cy="7" r="1.2" />
                  <circle cx="5" cy="11" r="1.2" /><circle cx="9" cy="11" r="1.2" />
                </svg>
              </div>

              {/* YAML content */}
              <pre className="flex-1 py-2.5 px-3 text-[13px] leading-relaxed font-mono whitespace-pre-wrap text-ink overflow-x-auto">
                {block}
              </pre>

              {/* Result indicator */}
              {showResult && (
                <div className={`flex items-center px-3 text-sm font-bold ${isCorrect ? 'text-ok-700' : 'text-bad-700'}`}>
                  {isCorrect ? '✓' : '✗'}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Check button */}
      {phase === 'playing' && (
        <div className="text-center">
          <Button onClick={check}>Periksa Urutan</Button>
        </div>
      )}
    </div>
  )
}
