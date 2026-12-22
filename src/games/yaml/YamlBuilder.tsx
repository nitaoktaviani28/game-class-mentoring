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

/* ── Component ─────────────────────────────────────────────────── */

export function YamlBuilder({ onStart, onComplete, onAbandon }: Props) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [roundIdx, setRoundIdx] = useState(0)
  const [order, setOrder] = useState<number[]>([])
  const [results, setResults] = useState<boolean[]>([])
  const [attempts, setAttempts] = useState(0)
  const [totalAttempts, setTotalAttempts] = useState(0)
  const [roundResults, setRoundResults] = useState<{ title: string; attempts: number; correct: boolean }[]>([])
  const startTime = useRef(0)
  const abandoned = useRef(false)

  const challenge = CHALLENGES[roundIdx]

  useEffect(() => {
    return () => { if (!abandoned.current && phase !== 'intro' && phase !== 'done') { abandoned.current = true; onAbandon() } }
  }, [phase, onAbandon])

  const initRound = useCallback(() => {
    const indices = Array.from({ length: challenge.blocks.length }, (_, i) => i)
    setOrder(shuffle(indices))
    setResults([])
    setAttempts(0)
    setPhase('playing')
  }, [challenge])

  const begin = useCallback(async () => {
    await onStart()
    startTime.current = Date.now()
    initRound()
  }, [onStart, initRound])

  function moveUp(pos: number) {
    if (pos === 0 || phase !== 'playing') return
    setOrder((prev) => { const n = [...prev]; [n[pos - 1], n[pos]] = [n[pos], n[pos - 1]]; return n })
  }

  function moveDown(pos: number) {
    if (pos === order.length - 1 || phase !== 'playing') return
    setOrder((prev) => { const n = [...prev]; [n[pos], n[pos + 1]] = [n[pos + 1], n[pos]]; return n })
  }

  function check() {
    const correct = order.map((_, i) => i)
    const res = order.map((val, i) => val === correct[i])
    setResults(res)
    setAttempts((a) => a + 1)
    setTotalAttempts((t) => t + 1)

    if (res.every(Boolean)) {
      setPhase('correct')
    } else {
      setPhase('checking')
    }
  }

  function fixAgain() {
    setResults([])
    setPhase('playing')
  }

  function nextRound() {
    setRoundResults((prev) => [...prev, { title: challenge.title, attempts, correct: true }])

    if (roundIdx + 1 >= CHALLENGES.length) {
      const seconds = Math.round((Date.now() - startTime.current) / 1000)
      const allRounds = [...roundResults, { title: challenge.title, attempts, correct: true }]
      const correctCount = allRounds.length
      const timeBonus = Math.max(0, 1 - seconds / 300)
      const attemptPenalty = Math.max(0, 1 - (totalAttempts - CHALLENGES.length) * 0.05)
      const score = Math.round(correctCount / CHALLENGES.length * 600 + timeBonus * 200 + attemptPenalty * 200)
      const r: YamlResult = { durationSeconds: seconds, correct: correctCount, incorrect: 0, score, rounds: allRounds }
      abandoned.current = true
      setPhase('done')
      onComplete(r)
      return
    }

    setRoundIdx((i) => i + 1)
  }

  useEffect(() => {
    if (roundIdx > 0 && phase !== 'done' && phase !== 'intro') {
      initRound()
    }
  }, [roundIdx, initRound, phase])

  if (phase === 'intro') {
    return (
      <div className="card max-w-2xl mx-auto p-6 sm:p-8">
        <h2 className="text-xl font-semibold mb-2">YAML Builder</h2>
        <p className="text-ink-soft mb-4">Susun potongan YAML menjadi manifest Kubernetes yang benar!</p>
        <div className="bg-canvas rounded-lg border border-line p-4 mb-6 text-sm space-y-2">
          <p className="font-medium">Cara bermain:</p>
          <ol className="list-decimal list-inside space-y-1 text-ink-soft">
            <li>Baca deskripsi manifest yang harus dibuat.</li>
            <li>Urutkan blok-blok YAML dari atas ke bawah dengan tombol panah.</li>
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
          <span className="text-ink-soft">Pindahkan blok merah ke posisi yang benar.</span>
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

      {/* YAML blocks */}
      <div className="card p-4 space-y-2">
        <div className="text-xs text-ink-mute font-medium mb-2">Urutkan blok YAML:</div>
        {order.map((blockIdx, pos) => {
          const block = challenge.blocks[blockIdx]
          const result = results[pos]
          const isCorrect = result === true
          const isWrong = result === false
          const showResult = phase === 'checking' || phase === 'correct'

          return (
            <div
              key={blockIdx}
              className={`flex items-stretch gap-2 rounded-lg border-2 transition-all
                ${showResult && isCorrect ? 'border-ok-500 bg-ok-50' : ''}
                ${showResult && isWrong ? 'border-bad-500 bg-bad-50' : ''}
                ${!showResult ? 'border-line bg-white hover:border-ink-mute' : ''}`}
            >
              {/* Move buttons */}
              <div className="flex flex-col border-r border-line shrink-0">
                <button
                  onClick={() => moveUp(pos)}
                  disabled={pos === 0 || phase !== 'playing'}
                  className="flex-1 px-2 hover:bg-black/5 disabled:opacity-20 disabled:cursor-not-allowed text-ink-mute"
                  aria-label="Pindah ke atas"
                >
                  <svg width="12" height="12" viewBox="0 0 12 12"><path d="M6 2l4 4H2z" fill="currentColor" /></svg>
                </button>
                <button
                  onClick={() => moveDown(pos)}
                  disabled={pos === order.length - 1 || phase !== 'playing'}
                  className="flex-1 px-2 hover:bg-black/5 disabled:opacity-20 disabled:cursor-not-allowed text-ink-mute border-t border-line"
                  aria-label="Pindah ke bawah"
                >
                  <svg width="12" height="12" viewBox="0 0 12 12"><path d="M6 10l4-4H2z" fill="currentColor" /></svg>
                </button>
              </div>

              {/* YAML content */}
              <pre className="flex-1 py-2.5 pr-3 text-[13px] leading-relaxed font-mono whitespace-pre-wrap text-ink overflow-x-auto">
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
