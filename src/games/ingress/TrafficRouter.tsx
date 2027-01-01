import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui'

/* ── Ingress Challenges ───────────────────────────────────────── */

interface IngressRule {
  host: string
  path: string
  serviceName: string
  servicePort: number
  explanation: string
}

interface IngressChallenge {
  title: string
  context: string
  description: string
  isPreIngress?: boolean
  preIngressQuestion?: { question: string; options: { label: string; correct: boolean; explanation: string }[] }
  rules: IngressRule[]
  services: string[]
  defaultBackend?: string
  defaultExplanation?: string
  summary: string
}

const CHALLENGES: IngressChallenge[] = [
  {
    title: 'Tanpa Ingress',
    isPreIngress: true,
    context: 'Kamu baru deploy 3 aplikasi di Kubernetes: frontend (port 80), API (port 8080), dan admin panel (port 3000). Semuanya sudah jalan sebagai ClusterIP Service. Tapi masalahnya, ClusterIP hanya bisa diakses dari dalam cluster. Bagaimana caranya user dari luar bisa mengakses ketiga aplikasi ini?',
    description: 'Pilih cara yang paling tepat untuk mengekspos 3 aplikasi ke luar cluster.',
    preIngressQuestion: {
      question: 'Tanpa Ingress, bagaimana kamu mengekspos 3 aplikasi ini ke internet?',
      options: [
        { label: 'Buat 3 LoadBalancer Service (satu per aplikasi)', correct: false, explanation: 'Secara teknis bisa, tapi setiap LoadBalancer Service membuat cloud load balancer baru. Artinya kamu bayar 3x biaya load balancer, dan setiap aplikasi punya IP address berbeda. User harus ingat 3 IP/domain berbeda. Untuk 3 app mungkin masih oke, tapi bayangkan kalau punya 20 microservice!' },
        { label: 'Pakai NodePort untuk semua aplikasi', correct: false, explanation: 'NodePort mengekspos service di port 30000-32767 pada setiap node. Jadi user harus akses via IP:30080, IP:30081, IP:30082 - URL yang jelek dan susah diingat. Selain itu, NodePort punya range terbatas dan tidak support routing berdasarkan domain/path.' },
        { label: 'Gunakan Ingress dengan satu LoadBalancer', correct: true, explanation: 'Dengan Ingress, kamu hanya butuh 1 LoadBalancer (hemat biaya!) yang mengarah ke Ingress Controller. Ingress Controller kemudian merouting traffic berdasarkan hostname dan path ke Service yang tepat. Satu IP, banyak aplikasi!' },
        { label: 'Port-forward langsung dari kubectl', correct: false, explanation: 'kubectl port-forward hanya untuk development/debugging, bukan production. Koneksi akan putus kalau terminal ditutup, tidak bisa handle banyak user, dan tidak ada TLS/SSL. Ini bukan solusi untuk mengekspos aplikasi ke internet.' },
      ],
    },
    rules: [],
    services: [],
    summary: 'Tanpa Ingress, setiap aplikasi butuh LoadBalancer sendiri (mahal) atau NodePort (URL jelek). Ingress menyelesaikan masalah ini: satu entry point untuk semua aplikasi, routing cerdas berdasarkan host dan path, hemat biaya, dan URL yang bersih. Di ronde berikutnya, kamu akan praktek langsung mengatur Ingress rules!',
  },
  {
    title: 'Startup Blog',
    context: 'Kamu adalah DevOps engineer di sebuah startup. Tim kamu baru saja deploy blog perusahaan di Kubernetes. Blog ini diakses lewat domain "blog.startup.id" dan berjalan di Service "blog-svc" port 80. Selain itu, ada API internal untuk komentar di path "/api/comments" yang berjalan di "comment-svc" port 3000.',
    description: 'Atur Ingress agar blog dan API komentar bisa diakses dari luar cluster.',
    rules: [
      { host: 'blog.startup.id', path: '/api/comments', serviceName: 'comment-svc', servicePort: 3000, explanation: 'Path /api/comments harus diarahkan ke comment-svc karena service ini yang menangani logic komentar (create, read, delete). Kalau salah arah ke blog-svc, request API akan dapat HTML halaman blog, bukan JSON response.' },
      { host: 'blog.startup.id', path: '/', serviceName: 'blog-svc', servicePort: 80, explanation: 'Path / (root) menangkap semua request lain selain /api/comments. Di sinilah halaman blog di-serve. Ingress memilih path paling spesifik duluan, jadi /api/comments tetap ke comment-svc meskipun / juga cocok.' },
    ],
    services: ['blog-svc', 'comment-svc', 'analytics-svc', 'db-svc'],
    summary: 'Di ronde ini kamu belajar path-based routing dasar. Ingress mencocokkan path paling spesifik lebih dulu (/api/comments sebelum /), sehingga satu domain bisa melayani frontend dan API sekaligus.',
  },
  {
    title: 'E-Commerce Platform',
    context: 'Sebuah e-commerce "TokoKu" memiliki arsitektur microservices. Mereka punya 4 service: product catalog, shopping cart, payment gateway, dan storefront. Semuanya diakses lewat domain "tokoku.co.id" dengan path berbeda.',
    description: 'Atur routing untuk semua microservice e-commerce di satu domain.',
    rules: [
      { host: 'tokoku.co.id', path: '/products', serviceName: 'catalog-svc', servicePort: 8080, explanation: 'Path /products mengarah ke catalog-svc yang menyimpan dan menampilkan daftar produk. Service ini terpisah agar bisa di-scale sendiri saat traffic browse produk tinggi (misal saat flash sale).' },
      { host: 'tokoku.co.id', path: '/cart', serviceName: 'cart-svc', servicePort: 8080, explanation: 'Path /cart mengarah ke cart-svc yang mengelola keranjang belanja per user. Dipisah karena operasinya stateful (simpan session) dan butuh resource berbeda dari catalog.' },
      { host: 'tokoku.co.id', path: '/pay', serviceName: 'payment-svc', servicePort: 443, explanation: 'Path /pay mengarah ke payment-svc di port 443 (HTTPS). Payment service dipisah untuk alasan keamanan (PCI-DSS compliance). Traffic pembayaran harus terisolasi dari service lain.' },
      { host: 'tokoku.co.id', path: '/', serviceName: 'storefront-svc', servicePort: 80, explanation: 'Path / (root) mengarah ke storefront-svc yang menampilkan halaman utama toko. Semua request yang tidak cocok /products, /cart, atau /pay akan jatuh ke sini (homepage, about, dll).' },
    ],
    services: ['storefront-svc', 'catalog-svc', 'cart-svc', 'payment-svc', 'order-svc', 'notification-svc'],
    summary: 'Ronde ini menunjukkan pola umum microservices: satu domain, banyak path. Setiap service punya tanggung jawab spesifik dan bisa di-scale secara independen. Ingress berperan sebagai "pintu gerbang" yang mengarahkan traffic ke service yang tepat.',
  },
  {
    title: 'SaaS Multi-Tenant',
    context: 'Kamu mengelola platform SaaS "CloudBoard" untuk manajemen project. Setiap klien mendapat subdomain sendiri. Saat ini ada 2 klien aktif: PT Maju (maju.cloudboard.io) dan CV Jaya (jaya.cloudboard.io). Ada juga admin dashboard di admin.cloudboard.io untuk tim internal.',
    description: 'Atur host-based routing agar setiap tenant dan admin mendapat service masing-masing.',
    rules: [
      { host: 'maju.cloudboard.io', path: '/', serviceName: 'tenant-maju-svc', servicePort: 80, explanation: 'Setiap tenant mendapat service sendiri (tenant-maju-svc) untuk isolasi data dan performa. Kalau semua tenant pakai 1 service, satu tenant yang traffic-nya tinggi bisa mempengaruhi tenant lain (noisy neighbor problem).' },
      { host: 'jaya.cloudboard.io', path: '/', serviceName: 'tenant-jaya-svc', servicePort: 80, explanation: 'Sama seperti tenant Maju, CV Jaya juga punya service terisolasi. Dengan host-based routing, Ingress membedakan request berdasarkan subdomain, bukan path. Ini memungkinkan setiap tenant punya URL yang bersih tanpa prefix path.' },
      { host: 'admin.cloudboard.io', path: '/', serviceName: 'admin-svc', servicePort: 3000, explanation: 'Admin dashboard di subdomain terpisah (admin.cloudboard.io) untuk keamanan. Akses admin bisa dibatasi di level Ingress (misalnya dengan IP whitelist atau auth middleware) tanpa mempengaruhi tenant.' },
    ],
    services: ['tenant-maju-svc', 'tenant-jaya-svc', 'admin-svc', 'landing-svc', 'monitoring-svc'],
    defaultBackend: 'landing-svc',
    defaultExplanation: 'Default backend mengarah ke landing-svc. Jika ada yang mengakses subdomain yang tidak terdaftar (misal test.cloudboard.io), mereka akan melihat landing page "Daftar untuk mulai" alih-alih error 404. Ini penting untuk UX dan juga bisa digunakan untuk onboarding klien baru.',
    summary: 'Ronde ini menunjukkan host-based routing untuk multi-tenancy. Setiap tenant mendapat subdomain dan service terisolasi. Default backend menangkap request ke subdomain yang belum terdaftar, menampilkan halaman informatif alih-alih error.',
  },
  {
    title: 'API Versioning + WebSocket',
    context: 'Aplikasi "ChatApp" sedang migrasi dari API v1 ke v2. Kedua versi harus tetap jalan bersamaan selama masa transisi. Selain REST API, ChatApp juga punya WebSocket server untuk real-time chat dan frontend SPA. Jika ada request ke path yang tidak dikenal, harus ditampilkan halaman maintenance.',
    description: 'Atur routing untuk 2 versi API, WebSocket, frontend, dan maintenance page sebagai fallback.',
    rules: [
      { host: 'chatapp.io', path: '/api/v1', serviceName: 'api-v1-svc', servicePort: 8080, explanation: 'API v1 masih aktif untuk backward compatibility. Klien lama yang belum update masih bisa pakai /api/v1. Service ini akan di-sunset setelah semua klien migrasi ke v2. Ingress memungkinkan kedua versi jalan bersamaan tanpa konflik.' },
      { host: 'chatapp.io', path: '/api/v2', serviceName: 'api-v2-svc', servicePort: 8080, explanation: 'API v2 adalah versi terbaru dengan fitur baru dan performance improvement. Klien baru diarahkan ke sini. Dengan path-based versioning di Ingress, migrasi bisa dilakukan bertahap tanpa downtime.' },
      { host: 'chatapp.io', path: '/ws', serviceName: 'websocket-svc', servicePort: 9090, explanation: 'WebSocket server di /ws menangani real-time messaging. Port 9090 karena WebSocket server biasanya jalan terpisah dari REST API. Ingress Controller (seperti nginx) perlu konfigurasi khusus untuk upgrade HTTP ke WebSocket.' },
      { host: 'chatapp.io', path: '/', serviceName: 'frontend-svc', servicePort: 80, explanation: 'Frontend SPA (Single Page Application) di-serve dari /. Ini adalah halaman utama yang memuat JavaScript app, yang kemudian berkomunikasi dengan /api/v1, /api/v2, dan /ws di belakang layar.' },
    ],
    services: ['frontend-svc', 'api-v1-svc', 'api-v2-svc', 'websocket-svc', 'maintenance-svc', 'logging-svc'],
    defaultBackend: 'maintenance-svc',
    defaultExplanation: 'Default backend ke maintenance-svc memastikan request ke path yang tidak ada (misalnya /api/v3 yang belum ada, atau /old-page) mendapat halaman maintenance yang informatif. Ini lebih baik daripada error 404 default nginx yang tidak user-friendly.',
    summary: 'Ronde terakhir menggabungkan semua konsep: path-based routing, API versioning, WebSocket, dan default backend. Di production, pola ini sangat umum untuk aplikasi modern yang perlu backward compatibility sambil terus berkembang.',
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

type Phase = 'intro' | 'pre-ingress' | 'pre-answered' | 'playing' | 'checking' | 'correct' | 'done'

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
  const [preAnswer, setPreAnswer] = useState<number | null>(null)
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
    setPreAnswer(null)
  }

  const begin = useCallback(async () => {
    await onStart()
    startTime.current = Date.now()
    initRound(0)
    setPhase(CHALLENGES[0].isPreIngress ? 'pre-ingress' : 'playing')
  }, [onStart])

  function submitPreAnswer(idx: number) {
    setPreAnswer(idx)
    setRoundAttempts(1)
    setTotalAttempts((t) => t + 1)
    setPhase('pre-answered')
  }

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
    setPhase(allCorrect ? 'correct' : 'checking')
  }

  function fixAgain() {
    setRuleResults(assignments.map(() => null))
    setDefaultResult(null)
    setPhase('playing')
  }

  function nextRound() {
    const isPreCorrect = challenge.isPreIngress ? (challenge.preIngressQuestion?.options[preAnswer ?? -1]?.correct ?? false) : true
    const updatedLog = [...roundLog, { title: challenge.title, attempts: roundAttempts, correct: isPreCorrect || !challenge.isPreIngress }]
    setRoundLog(updatedLog)

    if (roundIdx + 1 >= CHALLENGES.length) {
      const seconds = Math.round((Date.now() - startTime.current) / 1000)
      const timeBonus = Math.max(0, 1 - seconds / 420)
      const attemptPenalty = Math.max(0, 1 - (totalAttempts - CHALLENGES.length) * 0.05)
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
    setPhase(CHALLENGES[nextIdx].isPreIngress ? 'pre-ingress' : 'playing')
  }

  const allAssigned = assignments.every((a) => a.selectedService) && (!challenge.defaultBackend || defaultSelection)

  if (phase === 'intro') {
    return (
      <div className="card max-w-2xl mx-auto p-6 sm:p-8">
        <h2 className="text-xl font-semibold mb-2">Traffic Router</h2>
        <p className="text-ink-soft mb-4">Pelajari cara kerja Kubernetes Ingress lewat studi kasus nyata!</p>
        <div className="bg-canvas rounded-lg border border-line p-4 mb-6 text-sm space-y-2">
          <p className="font-medium">Cara bermain:</p>
          <ol className="list-decimal list-inside space-y-1 text-ink-soft">
            <li>Baca studi kasus dan kebutuhan routing-nya.</li>
            <li>Untuk setiap rule (host + path), pilih <strong>Service</strong> yang tepat.</li>
            <li>Klik <strong>Periksa</strong> - rule benar jadi <span className="text-ok-700 font-semibold">hijau</span>, salah jadi <span className="text-bad-700 font-semibold">merah</span> beserta penjelasannya.</li>
            <li>Ada {CHALLENGES.length} ronde studi kasus dari dunia nyata.</li>
          </ol>
        </div>
        <div className="bg-blue-50 rounded-lg border border-blue-200 p-4 mb-6 text-sm text-blue-800">
          <p className="font-medium mb-1">Apa itu Ingress?</p>
          <p>Ingress adalah resource Kubernetes yang mengatur akses HTTP/HTTPS dari luar cluster ke Service di dalamnya. Ingress melakukan routing berdasarkan <strong>hostname</strong> dan <strong>path</strong>, sehingga satu cluster bisa melayani banyak aplikasi lewat satu entry point.</p>
        </div>
        <Button onClick={begin}>Mulai</Button>
      </div>
    )
  }

  /* ── Pre-Ingress quiz round ──────────────────────────────────── */

  if ((phase === 'pre-ingress' || phase === 'pre-answered') && challenge.isPreIngress && challenge.preIngressQuestion) {
    const q = challenge.preIngressQuestion
    const answered = phase === 'pre-answered' && preAnswer !== null
    const selectedOpt = answered ? q.options[preAnswer] : null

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

        {/* Context */}
        <div className="card p-4 bg-gray-50 border-gray-200">
          <div className="text-xs font-semibold text-ink-soft mb-1.5">Situasi</div>
          <p className="text-sm text-ink">{challenge.context}</p>
        </div>

        {/* Diagram: tanpa Ingress */}
        <div className="card p-5">
          <div className="text-xs font-semibold text-ink-soft mb-3">Arsitektur saat ini (tanpa Ingress)</div>
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-blue-100 border-2 border-blue-400 flex items-center justify-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10A15.3 15.3 0 0112 2z" />
                </svg>
              </div>
              <div className="text-2xl text-bad-500 font-bold">✗</div>
              <div className="flex flex-col gap-2">
                {['frontend-svc :80', 'api-svc :8080', 'admin-svc :3000'].map((svc) => (
                  <div key={svc} className="flex items-center gap-2">
                    <div className="w-36 h-9 rounded-lg bg-gray-100 border-2 border-gray-300 border-dashed flex items-center justify-center">
                      <span className="text-xs font-mono text-ink-mute">{svc}</span>
                    </div>
                    <span className="text-[10px] text-bad-600 font-medium">ClusterIP (internal only)</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-xs text-bad-600 font-medium text-center mt-1">User dari internet tidak bisa mengakses ClusterIP Service!</p>
          </div>
        </div>

        {/* Question */}
        <div className="card p-5">
          <p className="font-semibold text-sm mb-4">{q.question}</p>
          <div className="space-y-2">
            {q.options.map((opt, i) => {
              const isSelected = preAnswer === i
              const showFeedback = answered
              return (
                <div key={i} className="space-y-1">
                  <button
                    onClick={() => !answered && submitPreAnswer(i)}
                    disabled={answered}
                    className={`w-full text-left p-3 rounded-lg border-2 transition-all text-sm
                      ${showFeedback && isSelected && opt.correct ? 'border-ok-500 bg-ok-50' : ''}
                      ${showFeedback && isSelected && !opt.correct ? 'border-bad-500 bg-bad-50' : ''}
                      ${showFeedback && !isSelected && opt.correct ? 'border-ok-500 bg-ok-50/50' : ''}
                      ${showFeedback && !isSelected && !opt.correct ? 'border-gray-200 bg-gray-50 opacity-50' : ''}
                      ${!showFeedback ? 'border-line bg-white hover:border-brand-400 hover:bg-brand-50 cursor-pointer' : ''}
                      disabled:cursor-default`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold
                        ${showFeedback && opt.correct ? 'border-ok-500 bg-ok-500 text-white' : ''}
                        ${showFeedback && isSelected && !opt.correct ? 'border-bad-500 bg-bad-500 text-white' : ''}
                        ${showFeedback && !isSelected && !opt.correct ? 'border-gray-300 text-gray-400' : ''}
                        ${!showFeedback ? 'border-gray-300 text-ink-mute' : ''}`}
                      >
                        {showFeedback && opt.correct ? '✓' : showFeedback && isSelected && !opt.correct ? '✗' : String.fromCharCode(65 + i)}
                      </div>
                      <span className={showFeedback && !isSelected && !opt.correct ? 'text-ink-mute' : ''}>{opt.label}</span>
                    </div>
                  </button>
                  {showFeedback && (isSelected || opt.correct) && (
                    <div className={`ml-10 pl-3 border-l-2 text-xs rounded-r p-2
                      ${opt.correct ? 'border-ok-300 text-ok-800 bg-ok-50/50' : 'border-bad-300 text-bad-800 bg-bad-50/50'}`}
                    >
                      {opt.explanation}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Summary + next */}
        {answered && (
          <div className={`card p-5 ${selectedOpt?.correct ? 'bg-ok-50 border-ok-500' : 'bg-blue-50 border-blue-300'}`}>
            <div className="flex items-start gap-3">
              <span className={`text-xl ${selectedOpt?.correct ? 'text-ok-700' : 'text-blue-600'}`}>
                {selectedOpt?.correct ? '✓' : 'i'}
              </span>
              <div className="flex-1">
                <p className={`font-semibold text-sm ${selectedOpt?.correct ? 'text-ok-700' : 'text-blue-700'}`}>
                  {selectedOpt?.correct ? 'Tepat!' : 'Jawaban yang tepat adalah Ingress.'}
                </p>
                <p className="text-sm text-ink-soft mt-1">{challenge.summary}</p>
              </div>
            </div>
            <div className="mt-4 text-right">
              <Button size="sm" onClick={nextRound}>Lanjut ke Praktek Ingress</Button>
            </div>
          </div>
        )}
      </div>
    )
  }

  const showResult = phase === 'checking' || phase === 'correct'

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

      {/* Context / use case */}
      <div className="card p-4 bg-gray-50 border-gray-200">
        <div className="text-xs font-semibold text-ink-soft mb-1.5">Studi Kasus</div>
        <p className="text-sm text-ink">{challenge.context}</p>
      </div>

      {/* Task */}
      <div className="card p-4 bg-blue-50 border-blue-200">
        <div className="text-xs font-semibold text-blue-600 mb-1">Tugasmu</div>
        <p className="text-sm text-blue-800">{challenge.description}</p>
      </div>

      {/* Status bar */}
      {phase === 'checking' && (
        <div className="card p-4 bg-warn-50 border-warn-500 flex flex-col sm:flex-row items-center gap-3 text-sm">
          <span className="font-semibold text-warn-700">Routing belum benar!</span>
          <span className="text-ink-soft">Baca penjelasan di bawah, lalu perbaiki yang salah.</span>
          <Button variant="secondary" size="sm" onClick={fixAgain} className="ml-auto">Coba lagi</Button>
        </div>
      )}
      {phase === 'correct' && (
        <div className="card p-4 bg-ok-50 border-ok-500 text-sm space-y-2">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-ok-700">Benar! Semua traffic ter-routing dengan tepat.</span>
            <Button size="sm" onClick={nextRound} className="ml-auto">
              {roundIdx + 1 >= CHALLENGES.length ? 'Lihat Hasil' : 'Ronde Berikutnya'}
            </Button>
          </div>
          <p className="text-ok-800/80">{challenge.summary}</p>
        </div>
      )}

      {/* Visual diagram */}
      <div className="card p-5 overflow-x-auto">
        <div className="text-xs text-ink-mute font-medium mb-3">Ingress Routing</div>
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

          {/* Rules -> Services */}
          <div className="flex-1 space-y-2">
            {assignments.map((a, i) => {
              const result = ruleResults[i]
              const isCorrect = result === true
              const isWrong = result === false

              return (
                <div key={i} className="space-y-1">
                  <div className={`flex items-center gap-2 rounded-lg border-2 p-2.5 transition-all
                    ${showResult && isCorrect ? 'border-ok-500 bg-ok-50' : ''}
                    ${showResult && isWrong ? 'border-bad-500 bg-bad-50' : ''}
                    ${!showResult ? 'border-line bg-white' : ''}`}
                  >
                    <div className="shrink-0 w-40">
                      <div className="text-xs font-mono font-semibold text-ink">{a.host}</div>
                      <div className="text-xs font-mono text-ink-soft">{a.path}</div>
                    </div>

                    <div className="shrink-0 w-10 flex items-center justify-center">
                      <svg width="32" height="12" viewBox="0 0 32 12">
                        <path d="M0 6h28" stroke={showResult && isCorrect ? '#16a34a' : showResult && isWrong ? '#dc2626' : '#d1d5db'} strokeWidth="2" />
                        <path d="M24 2l6 4-6 4" fill={showResult && isCorrect ? '#16a34a' : showResult && isWrong ? '#dc2626' : '#d1d5db'} />
                      </svg>
                    </div>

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
                      <option value="">- pilih service -</option>
                      {shuffledServices.current.map((svc) => (
                        <option key={svc} value={svc}>{svc}</option>
                      ))}
                    </select>

                    {showResult && (
                      <span className={`text-sm font-bold ${isCorrect ? 'text-ok-700' : 'text-bad-700'}`}>
                        {isCorrect ? '✓' : '✗'}
                      </span>
                    )}
                  </div>

                  {/* Per-rule explanation */}
                  {showResult && isCorrect && (
                    <div className="ml-2 pl-3 border-l-2 border-ok-300 text-xs text-ok-800 bg-ok-50/50 rounded-r p-2">
                      <span className="font-semibold">Benar!</span> {challenge.rules[i].explanation}
                    </div>
                  )}
                  {showResult && isWrong && (
                    <div className="ml-2 pl-3 border-l-2 border-bad-300 text-xs text-bad-800 bg-bad-50/50 rounded-r p-2">
                      <span className="font-semibold">Salah.</span> Kamu memilih "{a.selectedService}" tapi jawaban yang benar adalah <strong>{challenge.rules[i].serviceName}</strong>. {challenge.rules[i].explanation}
                    </div>
                  )}
                </div>
              )
            })}

            {/* Default backend */}
            {challenge.defaultBackend && (
              <div className="space-y-1">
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
                    <option value="">- pilih service -</option>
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

                {/* Default backend explanation */}
                {defaultResult === true && challenge.defaultExplanation && (
                  <div className="ml-2 pl-3 border-l-2 border-ok-300 text-xs text-ok-800 bg-ok-50/50 rounded-r p-2">
                    <span className="font-semibold">Benar!</span> {challenge.defaultExplanation}
                  </div>
                )}
                {defaultResult === false && (
                  <div className="ml-2 pl-3 border-l-2 border-bad-300 text-xs text-bad-800 bg-bad-50/50 rounded-r p-2">
                    <span className="font-semibold">Salah.</span> Kamu memilih "{defaultSelection}" tapi jawaban yang benar adalah <strong>{challenge.defaultBackend}</strong>. {challenge.defaultExplanation}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Default backend info card */}
      {challenge.defaultBackend && !showResult && (
        <div className="card p-4 bg-amber-50 border-amber-200 text-sm space-y-2">
          <p className="font-semibold text-amber-800">Apa itu Default Backend?</p>
          <p className="text-amber-700">
            <strong>Default Backend</strong> adalah Service cadangan yang menangani <em>semua request yang tidak cocok</em> dengan rule manapun.
            Tanpa default backend, request yang tidak cocok akan mendapat error <code className="bg-amber-100 px-1 rounded">404</code> mentah dari Ingress Controller.
            Dengan default backend, kamu bisa menampilkan halaman yang lebih informatif.
          </p>
        </div>
      )}

      {/* Hint card */}
      {!showResult && (
        <div className="card p-3 bg-canvas text-xs text-ink-mute">
          <span className="font-medium text-ink-soft">Ingat: </span>
          Ingress mencocokkan path paling spesifik lebih dulu (/api/v1 sebelum /api, lalu /). Host yang berbeda akan diarahkan ke service berbeda meskipun path-nya sama.
        </div>
      )}

      {/* Check button */}
      {phase === 'playing' && (
        <div className="text-center">
          <Button onClick={check} disabled={!allAssigned}>Periksa Routing</Button>
        </div>
      )}
    </div>
  )
}
