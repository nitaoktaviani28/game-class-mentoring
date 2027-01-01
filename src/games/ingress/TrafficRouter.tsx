import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui'

/* ── Ingress Challenges ───────────────────────────────────────── */

interface IngressRule {
  host: string
  path: string
  serviceName: string
  servicePort: number
}

interface IngressChallenge {
  title: string
  description: string
  rules: IngressRule[]
  services: string[]
  defaultBackend?: string
}

const CHALLENGES: IngressChallenge[] = [
  {
    title: 'Single Host',
    description: 'Sebuah aplikasi web berjalan di Service "web-svc:80". Arahkan semua traffic dari host "myapp.example.com" ke service tersebut.',
    rules: [
      { host: 'myapp.example.com', path: '/', serviceName: 'web-svc', servicePort: 80 },
    ],
    services: ['web-svc', 'api-svc', 'db-svc'],
  },
  {
    title: 'Path-Based Routing',
    description: 'Satu domain "shop.example.com" perlu routing berbeda: /api ke "api-svc:8080" dan / ke "frontend-svc:80".',
    rules: [
      { host: 'shop.example.com', path: '/api', serviceName: 'api-svc', servicePort: 8080 },
      { host: 'shop.example.com', path: '/', serviceName: 'frontend-svc', servicePort: 80 },
    ],
    services: ['frontend-svc', 'api-svc', 'payment-svc', 'db-svc'],
  },
  {
    title: 'Multi-Host Routing',
    description: 'Dua domain berbeda: "api.example.com" harus ke "api-svc:8080", dan "web.example.com" harus ke "frontend-svc:80".',
    rules: [
      { host: 'api.example.com', path: '/', serviceName: 'api-svc', servicePort: 8080 },
      { host: 'web.example.com', path: '/', serviceName: 'frontend-svc', servicePort: 80 },
    ],
    services: ['frontend-svc', 'api-svc', 'monitoring-svc', 'cache-svc'],
  },
  {
    title: 'Multi-Path + Multi-Host',
    description: 'Route "web.myapp.com/" → "frontend-svc:80", "web.myapp.com/assets" → "cdn-svc:8080", dan "api.myapp.com/" → "api-svc:3000".',
    rules: [
      { host: 'web.myapp.com', path: '/', serviceName: 'frontend-svc', servicePort: 80 },
      { host: 'web.myapp.com', path: '/assets', serviceName: 'cdn-svc', servicePort: 8080 },
      { host: 'api.myapp.com', path: '/', serviceName: 'api-svc', servicePort: 3000 },
    ],
    services: ['frontend-svc', 'api-svc', 'cdn-svc', 'cache-svc', 'db-svc'],
  },
  {
    title: 'Default Backend',
    description: 'Route "app.example.com/api" → "api-svc:8080" dan "app.example.com/" → "frontend-svc:80". Semua traffic lain yang tidak cocok harus diarahkan ke "fallback-svc".',
    rules: [
      { host: 'app.example.com', path: '/api', serviceName: 'api-svc', servicePort: 8080 },
      { host: 'app.example.com', path: '/', serviceName: 'frontend-svc', servicePort: 80 },
    ],
    services: ['frontend-svc', 'api-svc', 'fallback-svc', 'db-svc'],
    defaultBackend: 'fallback-svc',
  },
  {
    title: 'Microservices Routing',
    description: 'Platform e-commerce: "shop.co/products" → "product-svc:8080", "shop.co/cart" → "cart-svc:8080", "shop.co/pay" → "payment-svc:443", "shop.co/" → "frontend-svc:80".',
    rules: [
      { host: 'shop.co', path: '/products', serviceName: 'product-svc', servicePort: 8080 },
      { host: 'shop.co', path: '/cart', serviceName: 'cart-svc', servicePort: 8080 },
      { host: 'shop.co', path: '/pay', serviceName: 'payment-svc', servicePort: 443 },
      { host: 'shop.co', path: '/', serviceName: 'frontend-svc', servicePort: 80 },
    ],
    services: ['frontend-svc', 'product-svc', 'cart-svc', 'payment-svc', 'order-svc', 'db-svc'],
  },
  {
    title: 'Multi-Tenant SaaS',
    description: 'SaaS platform: "tenant-a.saas.io/" → "tenant-a-svc:80", "tenant-b.saas.io/" → "tenant-b-svc:80", "admin.saas.io/" → "admin-svc:3000". Default backend ke "landing-svc".',
    rules: [
      { host: 'tenant-a.saas.io', path: '/', serviceName: 'tenant-a-svc', servicePort: 80 },
      { host: 'tenant-b.saas.io', path: '/', serviceName: 'tenant-b-svc', servicePort: 80 },
      { host: 'admin.saas.io', path: '/', serviceName: 'admin-svc', servicePort: 3000 },
    ],
    services: ['tenant-a-svc', 'tenant-b-svc', 'admin-svc', 'landing-svc', 'monitoring-svc'],
    defaultBackend: 'landing-svc',
  },
  {
    title: 'Full Stack + Default',
    description: 'Route "app.dev/api/v1" → "api-v1-svc:8080", "app.dev/api/v2" → "api-v2-svc:8080", "app.dev/ws" → "websocket-svc:9090", "app.dev/" → "frontend-svc:80". Default backend ke "maintenance-svc".',
    rules: [
      { host: 'app.dev', path: '/api/v1', serviceName: 'api-v1-svc', servicePort: 8080 },
      { host: 'app.dev', path: '/api/v2', serviceName: 'api-v2-svc', servicePort: 8080 },
      { host: 'app.dev', path: '/ws', serviceName: 'websocket-svc', servicePort: 9090 },
      { host: 'app.dev', path: '/', serviceName: 'frontend-svc', servicePort: 80 },
    ],
    services: ['frontend-svc', 'api-v1-svc', 'api-v2-svc', 'websocket-svc', 'maintenance-svc', 'logging-svc'],
    defaultBackend: 'maintenance-svc',
  },
]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] }
  return a
}

/* ── Types ─────────────────────────────────────────────────────── */

export interface IngressResult {
  durationSeconds: number
  correct: number
  incorrect: number
  score: number
  rounds: { title: string; attempts: number; correct: boolean }[]
}

interface Props {
  onStart: () => Promise<void>
  onComplete: (r: IngressResult) => void
  onAbandon: () => void
}

type Phase = 'intro' | 'playing' | 'checking' | 'correct' | 'done'

interface RuleAssignment {
  host: string
  path: string
  selectedService: string | null
}

/* ── Component ─────────────────────────────────────────────────── */

export function TrafficRouter({ onStart, onComplete, onAbandon }: Props) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [roundIdx, setRoundIdx] = useState(0)
  const [assignments, setAssignments] = useState<RuleAssignment[]>([])
  const [ruleResults, setRuleResults] = useState<(boolean | null)[]>([])
  const [defaultSelection, setDefaultSelection] = useState<string | null>(null)
  const [defaultResult, setDefaultResult] = useState<boolean | null>(null)
  const [roundAttempts, setRoundAttempts] = useState(0)
  const [totalAttempts, setTotalAttempts] = useState(0)
  const [roundLog, setRoundLog] = useState<{ title: string; attempts: number; correct: boolean }[]>([])
  const [animatingRequests, setAnimatingRequests] = useState<{ id: number; ruleIdx: number; correct: boolean }[]>([])
  const animId = useRef(0)
  const startTime = useRef(0)
  const abandoned = useRef(false)

  const challenge = CHALLENGES[roundIdx]
  const shuffledServices = useRef<string[]>([])

  useEffect(() => {
    return () => { if (!abandoned.current && phase !== 'intro' && phase !== 'done') { abandoned.current = true; onAbandon() } }
  }, [phase, onAbandon])

  function initRound(idx: number) {
    const ch = CHALLENGES[idx]
    shuffledServices.current = shuffle(ch.services)
    setAssignments(ch.rules.map((r) => ({ host: r.host, path: r.path, selectedService: null })))
    setRuleResults(ch.rules.map(() => null))
    setDefaultSelection(null)
    setDefaultResult(null)
    setRoundAttempts(0)
    setAnimatingRequests([])
  }

  const begin = useCallback(async () => {
    await onStart()
    startTime.current = Date.now()
    initRound(0)
    setPhase('playing')
  }, [onStart])

  function setService(ruleIdx: number, svc: string) {
    if (phase !== 'playing') return
    setAssignments((prev) => prev.map((a, i) => i === ruleIdx ? { ...a, selectedService: svc } : a))
  }

  function check() {
    const results = assignments.map((a, i) => a.selectedService === challenge.rules[i].serviceName)
    setRuleResults(results)
    const defOk = challenge.defaultBackend ? defaultSelection === challenge.defaultBackend : true
    setDefaultResult(challenge.defaultBackend ? defOk : null)
    setRoundAttempts((a) => a + 1)
    setTotalAttempts((t) => t + 1)

    const allCorrect = results.every(Boolean) && defOk
    if (allCorrect) {
      const reqs = results.map((ok, i) => ({ id: ++animId.current, ruleIdx: i, correct: ok }))
      setAnimatingRequests(reqs)
      setTimeout(() => setAnimatingRequests([]), 1500)
    }
    setPhase(allCorrect ? 'correct' : 'checking')
  }

  function fixAgain() {
    setRuleResults(assignments.map(() => null))
    setDefaultResult(null)
    setPhase('playing')
  }

  function nextRound() {
    const updatedLog = [...roundLog, { title: challenge.title, attempts: roundAttempts, correct: true }]
    setRoundLog(updatedLog)

    if (roundIdx + 1 >= CHALLENGES.length) {
      const seconds = Math.round((Date.now() - startTime.current) / 1000)
      const timeBonus = Math.max(0, 1 - seconds / 480)
      const attemptPenalty = Math.max(0, 1 - (totalAttempts - CHALLENGES.length) * 0.04)
      const score = Math.round(600 + timeBonus * 200 + attemptPenalty * 200)
      const r: IngressResult = { durationSeconds: seconds, correct: CHALLENGES.length, incorrect: 0, score, rounds: updatedLog }
      abandoned.current = true
      setPhase('done')
      onComplete(r)
      return
    }

    const nextIdx = roundIdx + 1
    setRoundIdx(nextIdx)
    initRound(nextIdx)
    setPhase('playing')
  }

  const allAssigned = assignments.every((a) => a.selectedService) && (!challenge.defaultBackend || defaultSelection)

  if (phase === 'intro') {
    return (
      <div className="card max-w-2xl mx-auto p-6 sm:p-8">
        <h2 className="text-xl font-semibold mb-2">Traffic Router</h2>
        <p className="text-ink-soft mb-4">Pelajari cara kerja Kubernetes Ingress dengan mengarahkan traffic ke Service yang benar!</p>
        <div className="bg-canvas rounded-lg border border-line p-4 mb-6 text-sm space-y-2">
          <p className="font-medium">Cara bermain:</p>
          <ol className="list-decimal list-inside space-y-1 text-ink-soft">
            <li>Baca skenario routing yang diminta.</li>
            <li>Untuk setiap rule (host + path), pilih <strong>Service</strong> yang tepat dari daftar.</li>
            <li>Klik <strong>Periksa</strong> - rule benar jadi <span className="text-ok-700 font-semibold">hijau</span>, salah jadi <span className="text-bad-700 font-semibold">merah</span>.</li>
            <li>Ada {CHALLENGES.length} ronde dengan tingkat kesulitan meningkat.</li>
          </ol>
        </div>
        <div className="bg-blue-50 rounded-lg border border-blue-200 p-4 mb-6 text-sm text-blue-800">
          <p className="font-medium mb-1">Apa itu Ingress?</p>
          <p>Ingress adalah resource Kubernetes yang mengatur akses HTTP/HTTPS dari luar cluster ke Service di dalamnya. Ingress bisa melakukan routing berdasarkan <strong>hostname</strong> dan <strong>path</strong>.</p>
        </div>
        <Button onClick={begin}>Mulai</Button>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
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
          <span className="font-semibold text-warn-700">Routing belum benar!</span>
          <span className="text-ink-soft">Perbaiki rule yang salah (merah).</span>
          <Button variant="secondary" size="sm" onClick={fixAgain} className="ml-auto">Coba lagi</Button>
        </div>
      )}
      {phase === 'correct' && (
        <div className="card p-4 bg-ok-50 border-ok-500 flex flex-col sm:flex-row items-center gap-3 text-sm">
          <span className="font-semibold text-ok-700">Benar! Semua traffic ter-routing dengan tepat.</span>
          <Button size="sm" onClick={nextRound} className="ml-auto">
            {roundIdx + 1 >= CHALLENGES.length ? 'Lihat Hasil' : 'Ronde Berikutnya'}
          </Button>
        </div>
      )}

      {/* Visual diagram */}
      <div className="card p-5 overflow-x-auto">
        <div className="text-xs text-ink-mute font-medium mb-3">Ingress Routing Diagram</div>
        <div className="flex items-start gap-3 min-w-[600px]">
          {/* Internet */}
          <div className="shrink-0 flex flex-col items-center gap-1">
            <div className="w-16 h-16 rounded-full bg-blue-100 border-2 border-blue-400 flex items-center justify-center">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2">
                <circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10A15.3 15.3 0 0112 2z" />
              </svg>
            </div>
            <span className="text-[10px] font-semibold text-blue-600">INTERNET</span>
          </div>

          {/* Arrow */}
          <div className="shrink-0 flex items-center h-16 pt-1">
            <div className="w-8 h-0.5 bg-blue-300 relative">
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-0 h-0 border-t-[4px] border-b-[4px] border-l-[6px] border-transparent border-l-blue-400" />
            </div>
          </div>

          {/* Ingress Controller */}
          <div className="shrink-0 flex flex-col items-center gap-1">
            <div className="w-20 h-16 rounded-lg bg-amber-50 border-2 border-amber-400 flex items-center justify-center px-1">
              <span className="text-[10px] font-bold text-amber-700 text-center leading-tight">Ingress Controller</span>
            </div>
          </div>

          {/* Arrow */}
          <div className="shrink-0 flex items-center h-16 pt-1">
            <div className="w-6 h-0.5 bg-gray-300" />
          </div>

          {/* Rules → Services */}
          <div className="flex-1 space-y-2">
            {assignments.map((a, i) => {
              const result = ruleResults[i]
              const isCorrect = result === true
              const isWrong = result === false
              const showResult = phase === 'checking' || phase === 'correct'
              const anim = animatingRequests.find((r) => r.ruleIdx === i)

              return (
                <div key={i} className={`flex items-center gap-2 rounded-lg border-2 p-2.5 transition-all
                  ${showResult && isCorrect ? 'border-ok-500 bg-ok-50' : ''}
                  ${showResult && isWrong ? 'border-bad-500 bg-bad-50' : ''}
                  ${!showResult ? 'border-line bg-white' : ''}`}
                >
                  {/* Rule label */}
                  <div className="shrink-0 w-40">
                    <div className="text-xs font-mono font-semibold text-ink">{a.host}</div>
                    <div className="text-xs font-mono text-ink-soft">{a.path}</div>
                  </div>

                  {/* Arrow with animation */}
                  <div className="shrink-0 w-10 flex items-center justify-center relative">
                    <svg width="32" height="12" viewBox="0 0 32 12">
                      <path d="M0 6h28" stroke={showResult && isCorrect ? '#16a34a' : showResult && isWrong ? '#dc2626' : '#d1d5db'} strokeWidth="2" />
                      <path d="M24 2l6 4-6 4" fill={showResult && isCorrect ? '#16a34a' : showResult && isWrong ? '#dc2626' : '#d1d5db'} />
                    </svg>
                    {anim && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-ok-500 animate-ping" />
                    )}
                  </div>

                  {/* Service select */}
                  <select
                    value={a.selectedService ?? ''}
                    onChange={(e) => setService(i, e.target.value)}
                    disabled={phase !== 'playing'}
                    className={`flex-1 h-9 rounded-md border px-2 text-sm font-mono transition-colors
                      ${showResult && isCorrect ? 'border-ok-500 bg-ok-100 text-ok-800' : ''}
                      ${showResult && isWrong ? 'border-bad-500 bg-bad-100 text-bad-800' : ''}
                      ${!showResult ? 'border-line bg-white' : ''}
                      disabled:opacity-70`}
                  >
                    <option value="">— pilih service —</option>
                    {shuffledServices.current.map((svc) => (
                      <option key={svc} value={svc}>{svc}</option>
                    ))}
                  </select>

                  {/* Result icon */}
                  {showResult && (
                    <span className={`text-sm font-bold ${isCorrect ? 'text-ok-700' : 'text-bad-700'}`}>
                      {isCorrect ? '✓' : '✗'}
                    </span>
                  )}
                </div>
              )
            })}

            {/* Default backend */}
            {challenge.defaultBackend && (
              <div className={`flex items-center gap-2 rounded-lg border-2 border-dashed p-2.5 transition-all
                ${defaultResult === true ? 'border-ok-500 bg-ok-50' : ''}
                ${defaultResult === false ? 'border-bad-500 bg-bad-50' : ''}
                ${defaultResult === null ? 'border-gray-300 bg-gray-50' : ''}`}
              >
                <div className="shrink-0 w-40">
                  <div className="text-xs font-semibold text-ink-soft">Default Backend</div>
                  <div className="text-xs text-ink-mute">(traffic tak cocok)</div>
                </div>
                <div className="shrink-0 w-10 flex items-center justify-center">
                  <svg width="32" height="12" viewBox="0 0 32 12">
                    <path d="M0 6h28" stroke="#d1d5db" strokeWidth="2" strokeDasharray="4 3" />
                    <path d="M24 2l6 4-6 4" fill="#d1d5db" />
                  </svg>
                </div>
                <select
                  value={defaultSelection ?? ''}
                  onChange={(e) => setDefaultSelection(e.target.value)}
                  disabled={phase !== 'playing'}
                  className={`flex-1 h-9 rounded-md border px-2 text-sm font-mono
                    ${defaultResult === true ? 'border-ok-500 bg-ok-100' : ''}
                    ${defaultResult === false ? 'border-bad-500 bg-bad-100' : ''}
                    ${defaultResult === null ? 'border-line bg-white' : ''}
                    disabled:opacity-70`}
                >
                  <option value="">— pilih service —</option>
                  {shuffledServices.current.map((svc) => (
                    <option key={svc} value={svc}>{svc}</option>
                  ))}
                </select>
                {defaultResult !== null && (
                  <span className={`text-sm font-bold ${defaultResult ? 'text-ok-700' : 'text-bad-700'}`}>
                    {defaultResult ? '✓' : '✗'}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Default backend explanation */}
      {challenge.defaultBackend && (
        <div className="card p-4 bg-amber-50 border-amber-200 text-sm space-y-2">
          <p className="font-semibold text-amber-800">Apa itu Default Backend?</p>
          <p className="text-amber-700">
            <strong>Default Backend</strong> adalah Service cadangan yang menangani <em>semua request yang tidak cocok</em> dengan rule manapun.
            Misalnya, jika ada request ke host atau path yang tidak terdaftar di Ingress rules, traffic tersebut akan diarahkan ke default backend.
          </p>
          <p className="text-amber-700">
            <strong>Kenapa harus ada?</strong> Tanpa default backend, request yang tidak cocok akan mendapat error <code className="bg-amber-100 px-1 rounded">404</code> langsung dari Ingress Controller.
            Dengan default backend, kamu bisa menampilkan halaman custom (misal: halaman maintenance, landing page, atau pesan error yang informatif) - sehingga user experience tetap terjaga.
          </p>
        </div>
      )}

      {/* Hint card */}
      <div className="card p-3 bg-canvas text-xs text-ink-mute">
        <span className="font-medium text-ink-soft">Ingat: </span>
        Ingress matching dilakukan berdasarkan <code className="bg-black/5 px-1 rounded">host</code> + <code className="bg-black/5 px-1 rounded">path</code>. Path yang lebih spesifik (/api/v1) diprioritaskan sebelum path umum (/). Jika tidak ada rule yang cocok, traffic akan jatuh ke <strong>default backend</strong> (jika ada).
      </div>

      {/* Check button */}
      {phase === 'playing' && (
        <div className="text-center">
          <Button onClick={check} disabled={!allAssigned}>Periksa Routing</Button>
        </div>
      )}
    </div>
  )
}
