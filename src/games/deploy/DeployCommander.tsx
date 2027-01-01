import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui'

/* ── Types ─────────────────────────────────────────────────────── */

type Strategy = 'rolling' | 'blue-green' | 'canary'
type PodStatus = 'running' | 'starting' | 'ready'

interface Pod {
  id: number
  version: string
  status: PodStatus
  receivesTraffic: boolean
}

interface Round {
  title: string
  strategy: Strategy
  appName: string
  appIcon: string
  context: string
  task: string
  currentVersion: string
  newVersion: string
  totalPods: number
  hasV2Bug: boolean
  strategyExplain: { what: string; how: string; when: string }
  correctExplanation: string
  wrongExplanation: string
}

const ROUNDS: Round[] = [
  {
    title: 'Rolling Update',
    strategy: 'rolling',
    appName: 'TokoKu API',
    appIcon: '🛒',
    context: 'Tim backend TokoKu baru merilis fitur pencarian produk yang lebih cepat di versi 2.1.0. Aplikasi ini punya 4 replika yang melayani ribuan request per menit. Update harus dilakukan tanpa downtime karena toko online harus selalu bisa diakses.',
    task: 'Upgrade pod satu per satu ke versi baru. Klik pod lama untuk meng-upgrade-nya. Pastikan selalu ada pod yang melayani traffic selama proses update.',
    currentVersion: 'v2.0.0',
    newVersion: 'v2.1.0',
    totalPods: 4,
    hasV2Bug: false,
    strategyExplain: {
      what: 'Rolling Update mengganti pod lama ke versi baru secara bertahap, satu per satu.',
      how: 'Kubernetes membuat pod baru (versi baru), menunggu sampai ready, lalu menghapus pod lama. Proses ini diulang sampai semua pod sudah versi baru. Selama proses, pod lama dan baru jalan bersamaan.',
      when: 'Cocok untuk update rutin yang backward-compatible. Ini adalah strategi default Kubernetes Deployment. Risikonya rendah karena kalau versi baru bermasalah, hanya sebagian user yang terdampak dan bisa langsung rollback.',
    },
    correctExplanation: 'Rolling update berhasil! Semua pod sekarang menjalankan v2.1.0. Selama proses upgrade, selalu ada pod yang melayani traffic sehingga tidak ada downtime. Ini adalah cara paling umum untuk update aplikasi di Kubernetes.',
    wrongExplanation: '',
  },
  {
    title: 'Blue/Green Deployment',
    strategy: 'blue-green',
    appName: 'BankApp Dashboard',
    appIcon: '🏦',
    context: 'BankApp akan update dashboard dari v3.0 ke v3.1 yang punya tampilan baru. Karena ini aplikasi perbankan, mereka tidak mau ada momen di mana sebagian user lihat tampilan lama dan sebagian lihat tampilan baru (inconsistency). Semua user harus pindah ke versi baru secara bersamaan.',
    task: 'Deploy semua pod v3.1 (green) terlebih dulu. Setelah semua ready, switch traffic sekaligus dari blue ke green.',
    currentVersion: 'v3.0',
    newVersion: 'v3.1',
    totalPods: 3,
    hasV2Bug: false,
    strategyExplain: {
      what: 'Blue/Green menjalankan 2 environment identik: Blue (versi lama, aktif) dan Green (versi baru, standby).',
      how: 'Deploy versi baru ke environment Green tanpa menerima traffic. Test dulu sampai yakin aman. Lalu switch traffic dari Blue ke Green secara instan (biasanya lewat Service selector atau Ingress). Kalau ada masalah, tinggal switch balik ke Blue.',
      when: 'Cocok saat butuh zero-downtime switch yang instan, dan tidak mau versi lama dan baru jalan bersamaan. Kelemahannya: butuh 2x resource karena kedua versi jalan bersamaan sementara. Sering dipakai untuk aplikasi yang butuh konsistensi tinggi.',
    },
    correctExplanation: 'Blue/Green switch berhasil! Semua user sekarang menggunakan v3.1 secara bersamaan. Tidak ada momen inconsistency. Jika ternyata v3.1 bermasalah, kamu bisa langsung switch kembali ke Blue (v3.0) yang masih standby.',
    wrongExplanation: '',
  },
  {
    title: 'Canary (Bug Detected)',
    strategy: 'canary',
    appName: 'GrabFood Order Service',
    appIcon: '🍔',
    context: 'GrabFood mau update order service dari v5.2 ke v5.3. Versi baru seharusnya mempercepat proses order. Tapi tim QA belum 100% yakin karena ada perubahan di logic pembayaran. Mereka mau test di production dengan sebagian kecil traffic dulu sebelum full rollout.',
    task: 'Deploy 1 pod canary (v5.3), lalu monitor error rate-nya. Jika error rate tinggi (>10%), rollback. Jika rendah (<5%), promote.',
    currentVersion: 'v5.2',
    newVersion: 'v5.3',
    totalPods: 4,
    hasV2Bug: true,
    strategyExplain: {
      what: 'Canary deployment mengirim sebagian kecil traffic ke versi baru untuk di-test di production secara terbatas.',
      how: 'Deploy 1 pod versi baru di samping pod lama. Arahkan ~10-20% traffic ke pod canary. Monitor metrics (error rate, latency, dll). Jika hasilnya bagus, gradually promote ke semua pod. Jika buruk, rollback canary saja - dampak minimal.',
      when: 'Cocok untuk perubahan berisiko yang sulit di-test sepenuhnya di staging. Nama "canary" berasal dari tradisi penambang yang membawa burung kenari ke dalam tambang - jika burung mati, ada gas berbahaya. Pod canary adalah "burung kenari" kamu.',
    },
    correctExplanation: 'Rollback tepat! Error rate >10% menandakan ada bug di v5.3. Dengan canary, hanya ~20% traffic yang terdampak dan kamu bisa segera rollback. Bayangkan kalau langsung full deploy - semua user akan terkena bug!',
    wrongExplanation: 'Error rate >10% menandakan ada bug di v5.3. Promote berarti kamu mendeploy bug ke semua user. Dengan error rate setinggi ini, keputusan yang benar adalah Rollback untuk menghentikan dampak ke user.',
  },
  {
    title: 'Canary (Sukses)',
    strategy: 'canary',
    appName: 'GrabFood Order Service',
    appIcon: '🍔',
    context: 'Tim developer sudah fix bug di v5.3 dan merilis v5.4. Kali ini mereka lebih yakin, tapi tetap mau canary deployment dulu mengingat pengalaman sebelumnya. Yuk deploy canary lagi dan lihat hasilnya.',
    task: 'Deploy 1 pod canary (v5.4), monitor error rate-nya, lalu putuskan: promote atau rollback.',
    currentVersion: 'v5.2',
    newVersion: 'v5.4',
    totalPods: 4,
    hasV2Bug: false,
    strategyExplain: {
      what: 'Canary deployment - kali ini kamu sudah tahu caranya. Perhatikan error rate dan buat keputusan yang tepat.',
      how: 'Sama seperti sebelumnya: deploy canary, monitor, decide. Bedanya, kali ini versi baru mungkin sudah stabil setelah bugfix.',
      when: 'Canary bukan hanya untuk mendeteksi bug - juga untuk memvalidasi bahwa fix benar-benar bekerja di production. Trust but verify!',
    },
    correctExplanation: 'Promote tepat! Error rate <5% menunjukkan v5.4 stabil di production. Sekarang semua pod bisa di-upgrade ke versi baru dengan percaya diri. Canary deployment memberi data nyata dari production, bukan hanya test di staging.',
    wrongExplanation: 'Error rate <5% menunjukkan v5.4 stabil. Rollback berarti kamu kehilangan fitur baru padahal versinya sudah aman. Dengan error rate serendah ini, keputusan yang benar adalah Promote.',
  },
]

export interface DeployResult {
  durationSeconds: number
  correct: number
  incorrect: number
  score: number
  rounds: { title: string; strategy: Strategy; decision: string; correct: boolean }[]
}

interface Props {
  onStart: () => Promise<void>
  onComplete: (r: DeployResult) => void
  onAbandon: () => void
}

type Phase = 'intro' | 'explain' | 'deploying' | 'monitoring' | 'decided' | 'done'

/* ── Component ─────────────────────────────────────────────────── */

export function DeployCommander({ onStart, onComplete, onAbandon }: Props) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [roundIdx, setRoundIdx] = useState(0)
  const [pods, setPods] = useState<Pod[]>([])
  const [greenPods, setGreenPods] = useState<Pod[]>([])
  const [trafficSwitched, setTrafficSwitched] = useState(false)
  const [canaryDeployed, setCanaryDeployed] = useState(false)
  const [errorRate, setErrorRate] = useState(0)
  const [errorHistory, setErrorHistory] = useState<number[]>([])
  const [monitorTicks, setMonitorTicks] = useState(0)
  const [decision, setDecision] = useState<string | null>(null)
  const [decisionCorrect, setDecisionCorrect] = useState<boolean | null>(null)
  const [roundLog, setRoundLog] = useState<{ title: string; strategy: Strategy; decision: string; correct: boolean }[]>([])
  const [mistakes, setMistakes] = useState(0)
  const startTime = useRef(0)
  const abandoned = useRef(false)
  const monitorInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  const round = ROUNDS[roundIdx]

  useEffect(() => {
    return () => {
      if (monitorInterval.current) clearInterval(monitorInterval.current)
      if (!abandoned.current && phase !== 'intro' && phase !== 'done') { abandoned.current = true; onAbandon() }
    }
  }, [phase, onAbandon])

  function makePods(count: number, version: string): Pod[] {
    return Array.from({ length: count }, (_, i) => ({
      id: i, version, status: 'running' as PodStatus, receivesTraffic: true,
    }))
  }

  function initRound(idx: number) {
    const r = ROUNDS[idx]
    setPods(makePods(r.totalPods, r.currentVersion))
    setGreenPods([])
    setTrafficSwitched(false)
    setCanaryDeployed(false)
    setErrorRate(0)
    setErrorHistory([])
    setMonitorTicks(0)
    setDecision(null)
    setDecisionCorrect(null)
    if (monitorInterval.current) { clearInterval(monitorInterval.current); monitorInterval.current = null }
  }

  const begin = useCallback(async () => {
    await onStart()
    startTime.current = Date.now()
    initRound(0)
    setPhase('explain')
  }, [onStart])

  function startDeploy() {
    setPhase('deploying')
  }

  /* ── Rolling Update logic ────────────────────────────────────── */

  function rollingUpgrade(podId: number) {
    if (phase !== 'deploying' || round.strategy !== 'rolling') return
    const pod = pods.find((p) => p.id === podId)
    if (!pod || pod.version === round.newVersion) return

    const upgradingCount = pods.filter((p) => p.status === 'starting').length
    if (upgradingCount >= 1) return

    setPods((prev) => prev.map((p) =>
      p.id === podId ? { ...p, version: round.newVersion, status: 'starting', receivesTraffic: false } : p
    ))

    setTimeout(() => {
      setPods((prev) => {
        const updated = prev.map((p) => p.id === podId ? { ...p, status: 'ready' as PodStatus, receivesTraffic: true } : p)
        if (updated.every((p) => p.version === round.newVersion && (p.status === 'ready' || p.status === 'running'))) {
          setTimeout(() => finishRolling(), 300)
        }
        return updated
      })
    }, 1000)
  }

  function finishRolling() {
    setDecision(`Rolling update selesai - semua pod sekarang ${round.newVersion}`)
    setDecisionCorrect(true)
    setPhase('decided')
  }

  /* ── Blue/Green logic ────────────────────────────────────────── */

  function deployGreenPod() {
    if (phase !== 'deploying' || round.strategy !== 'blue-green') return
    if (greenPods.length >= round.totalPods) return
    const newPod: Pod = { id: 100 + greenPods.length, version: round.newVersion, status: 'starting', receivesTraffic: false }
    setGreenPods((prev) => [...prev, newPod])
    setTimeout(() => {
      setGreenPods((prev) => prev.map((p) => p.id === newPod.id ? { ...p, status: 'ready' } : p))
    }, 700)
  }

  function switchTraffic() {
    if (round.strategy !== 'blue-green') return
    const allReady = greenPods.length === round.totalPods && greenPods.every((p) => p.status === 'ready')
    if (!allReady) { setMistakes((m) => m + 1); return }
    setTrafficSwitched(true)
    setPods((prev) => prev.map((p) => ({ ...p, receivesTraffic: false })))
    setGreenPods((prev) => prev.map((p) => ({ ...p, receivesTraffic: true })))
    setDecision(`Traffic dialihkan ke ${round.newVersion} (Green)`)
    setDecisionCorrect(true)
    setPhase('decided')
  }

  /* ── Canary logic ────────────────────────────────────────────── */

  function deployCanary() {
    if (phase !== 'deploying' || round.strategy !== 'canary' || canaryDeployed) return
    setCanaryDeployed(true)
    const canaryPod: Pod = { id: 99, version: round.newVersion, status: 'starting', receivesTraffic: false }
    setGreenPods([canaryPod])
    setTimeout(() => {
      setGreenPods([{ ...canaryPod, status: 'ready', receivesTraffic: true }])
      setPhase('monitoring')
      startMonitoring()
    }, 800)
  }

  function startMonitoring() {
    if (monitorInterval.current) clearInterval(monitorInterval.current)
    let tick = 0
    monitorInterval.current = setInterval(() => {
      tick++
      setMonitorTicks(tick)
      const base = round.hasV2Bug ? 12 + Math.random() * 18 : 0.5 + Math.random() * 3
      const rate = Math.round(base * 10) / 10
      setErrorRate(rate)
      setErrorHistory((prev) => [...prev, rate])
      if (tick >= 5 && monitorInterval.current) { clearInterval(monitorInterval.current); monitorInterval.current = null }
    }, 800)
  }

  function canaryPromote() {
    if (phase !== 'monitoring') return
    if (monitorInterval.current) { clearInterval(monitorInterval.current); monitorInterval.current = null }
    const correct = !round.hasV2Bug
    setDecision(`Promote - semua pod di-upgrade ke ${round.newVersion}`)
    setDecisionCorrect(correct)
    if (!correct) setMistakes((m) => m + 1)
    setPhase('decided')
  }

  function canaryRollback() {
    if (phase !== 'monitoring') return
    if (monitorInterval.current) { clearInterval(monitorInterval.current); monitorInterval.current = null }
    const correct = round.hasV2Bug
    setDecision(`Rollback - canary dihapus, tetap ${round.currentVersion}`)
    setDecisionCorrect(correct)
    if (!correct) setMistakes((m) => m + 1)
    setPhase('decided')
  }

  /* ── Next round / finish ─────────────────────────────────────── */

  function nextRound() {
    const updatedLog = [...roundLog, { title: round.title, strategy: round.strategy, decision: decision ?? '', correct: decisionCorrect ?? false }]
    setRoundLog(updatedLog)

    if (roundIdx + 1 >= ROUNDS.length) {
      const seconds = Math.round((Date.now() - startTime.current) / 1000)
      const correctCount = updatedLog.filter((r) => r.correct).length
      const timeBonus = Math.max(0, 1 - seconds / 420)
      const mistakePenalty = Math.max(0, 1 - mistakes * 0.15)
      const accuracy = correctCount / ROUNDS.length
      const score = Math.round(accuracy * 600 + timeBonus * 200 + mistakePenalty * 200)
      const r: DeployResult = { durationSeconds: seconds, correct: correctCount, incorrect: ROUNDS.length - correctCount, score, rounds: updatedLog }
      abandoned.current = true
      setPhase('done')
      onComplete(r)
      return
    }

    const nextIdx = roundIdx + 1
    setRoundIdx(nextIdx)
    initRound(nextIdx)
    setPhase('explain')
  }

  /* ── Render: Intro ───────────────────────────────────────────── */

  if (phase === 'intro') {
    return (
      <div className="card max-w-2xl mx-auto p-6 sm:p-8">
        <h2 className="text-xl font-semibold mb-2">Deploy Commander</h2>
        <p className="text-ink-soft mb-4">Pelajari 3 strategi deployment Kubernetes lewat studi kasus nyata!</p>
        <div className="bg-canvas rounded-lg border border-line p-4 mb-6 text-sm space-y-2">
          <p className="font-medium">Cara bermain:</p>
          <ol className="list-decimal list-inside space-y-1 text-ink-soft">
            <li>Baca studi kasus dan penjelasan strategi deployment.</li>
            <li>Lakukan deployment sesuai strategi yang diminta.</li>
            <li>Untuk Canary: monitor error rate dan buat keputusan Promote atau Rollback.</li>
            <li>Ada {ROUNDS.length} ronde. Keputusan tepat = skor tinggi!</li>
          </ol>
        </div>
        <div className="space-y-3 mb-6">
          {([
            { icon: '🔄', label: 'Rolling Update', color: 'bg-blue-50 border-blue-200', desc: 'Upgrade pod satu per satu tanpa downtime. Strategi default Kubernetes.' },
            { icon: '🔵🟢', label: 'Blue/Green', color: 'bg-emerald-50 border-emerald-200', desc: 'Jalankan 2 environment, switch traffic secara instan.' },
            { icon: '🐤', label: 'Canary', color: 'bg-amber-50 border-amber-200', desc: 'Test versi baru dengan sebagian kecil traffic dulu.' },
          ]).map((s) => (
            <div key={s.label} className={`rounded-lg border p-3 flex items-start gap-3 ${s.color}`}>
              <span className="text-lg">{s.icon}</span>
              <div>
                <div className="text-sm font-bold">{s.label}</div>
                <div className="text-xs mt-0.5 opacity-80">{s.desc}</div>
              </div>
            </div>
          ))}
        </div>
        <Button onClick={begin}>Mulai</Button>
      </div>
    )
  }

  /* ── Render: Strategy explanation before each round ─────────── */

  if (phase === 'explain') {
    const e = round.strategyExplain
    const stratColor = round.strategy === 'rolling' ? 'blue' : round.strategy === 'blue-green' ? 'emerald' : 'amber'

    return (
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Round header */}
        <div className="card p-4 flex items-center gap-4">
          <div className="flex gap-1">
            {ROUNDS.map((_, i) => (
              <div key={i} className={`w-8 h-2 rounded-full ${i < roundIdx ? 'bg-ok-500' : i === roundIdx ? 'bg-brand-500' : 'bg-gray-200'}`} />
            ))}
          </div>
          <div className="text-sm font-medium">Ronde {roundIdx + 1}/{ROUNDS.length}: <span className="text-brand-600">{round.title}</span></div>
        </div>

        {/* Context */}
        <div className="card p-4 bg-gray-50 border-gray-200">
          <div className="text-xs font-semibold text-ink-soft mb-1.5">Studi Kasus</div>
          <div className="flex items-start gap-3">
            <span className="text-2xl">{round.appIcon}</span>
            <div>
              <div className="text-sm font-semibold text-ink">{round.appName}</div>
              <p className="text-sm text-ink mt-1">{round.context}</p>
            </div>
          </div>
        </div>

        {/* Cluster diagram */}
        <div className="card p-5">
          <div className="text-xs font-semibold text-ink-soft mb-3">Kubernetes Cluster - {round.appName}</div>
          <div className="flex items-center gap-4">
            <div className="shrink-0 text-center">
              <div className="w-14 h-14 rounded-full bg-blue-100 border-2 border-blue-400 flex items-center justify-center">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10A15.3 15.3 0 0112 2z" /></svg>
              </div>
              <div className="text-[9px] font-semibold text-blue-600 mt-1">Users</div>
            </div>
            <svg width="24" height="12" viewBox="0 0 24 12"><path d="M0 6h20" stroke="#94a3b8" strokeWidth="2" /><path d="M16 2l6 4-6 4" fill="#94a3b8" /></svg>
            <div className="flex-1 rounded-xl border-2 border-dashed border-gray-300 p-3">
              <div className="text-[10px] font-bold text-ink-mute mb-2">Deployment: {round.appName}</div>
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: round.totalPods }, (_, i) => (
                  <div key={i} className="w-16 h-14 rounded-lg bg-blue-100 border-2 border-blue-300 flex flex-col items-center justify-center">
                    <span className="text-[10px] font-bold text-blue-700">{round.currentVersion}</span>
                    <span className="text-[8px] text-blue-500">replica {i}</span>
                  </div>
                ))}
              </div>
              <div className="text-[9px] text-ink-mute mt-2">Update: {round.currentVersion} → {round.newVersion}</div>
            </div>
          </div>
        </div>

        {/* Strategy explanation */}
        <div className={`card p-5 bg-${stratColor}-50 border-${stratColor}-200`}>
          <div className={`text-sm font-bold text-${stratColor}-800 mb-3`}>
            {round.strategy === 'rolling' ? '🔄' : round.strategy === 'blue-green' ? '🔵🟢' : '🐤'} Strategi: {round.title}
          </div>
          <div className="space-y-3 text-sm">
            <div>
              <span className="font-semibold text-ink">Apa itu?</span>
              <p className="text-ink-soft mt-0.5">{e.what}</p>
            </div>
            <div>
              <span className="font-semibold text-ink">Bagaimana cara kerjanya?</span>
              <p className="text-ink-soft mt-0.5">{e.how}</p>
            </div>
            <div>
              <span className="font-semibold text-ink">Kapan dipakai?</span>
              <p className="text-ink-soft mt-0.5">{e.when}</p>
            </div>
          </div>
        </div>

        {/* Strategy visual */}
        <div className="card p-4">
          <div className="text-xs font-semibold text-ink-soft mb-3">Ilustrasi {round.title}</div>
          {round.strategy === 'rolling' && (
            <div className="flex items-center gap-2 text-xs">
              {[0, 1, 2].map((step) => (
                <div key={step} className="flex-1 rounded-lg border border-line p-2 text-center">
                  <div className="font-semibold text-ink-soft mb-1">Step {step + 1}</div>
                  <div className="flex justify-center gap-1">
                    {Array.from({ length: 4 }, (_, i) => (
                      <div key={i} className={`w-6 h-6 rounded text-[8px] font-bold flex items-center justify-center ${i <= step ? 'bg-emerald-200 text-emerald-700' : 'bg-blue-200 text-blue-700'}`}>
                        {i <= step ? 'v2' : 'v1'}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {round.strategy === 'blue-green' && (
            <div className="flex items-center gap-3 text-xs">
              <div className="flex-1 rounded-lg border-2 border-blue-300 bg-blue-50 p-2 text-center">
                <div className="font-bold text-blue-700 mb-1">Blue (aktif)</div>
                <div className="flex justify-center gap-1">
                  {Array.from({ length: 3 }, (_, i) => (
                    <div key={i} className="w-6 h-6 rounded bg-blue-200 text-blue-700 text-[8px] font-bold flex items-center justify-center">v1</div>
                  ))}
                </div>
              </div>
              <div className="text-lg text-ink-mute">⇄</div>
              <div className="flex-1 rounded-lg border-2 border-emerald-300 bg-emerald-50 p-2 text-center">
                <div className="font-bold text-emerald-700 mb-1">Green (standby)</div>
                <div className="flex justify-center gap-1">
                  {Array.from({ length: 3 }, (_, i) => (
                    <div key={i} className="w-6 h-6 rounded bg-emerald-200 text-emerald-700 text-[8px] font-bold flex items-center justify-center">v2</div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {round.strategy === 'canary' && (
            <div className="flex items-center gap-2 text-xs">
              <div className="flex-1 rounded-lg border border-line p-2 text-center">
                <div className="font-semibold text-ink-soft mb-1">Production (~80%)</div>
                <div className="flex justify-center gap-1">
                  {Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className="w-6 h-6 rounded bg-blue-200 text-blue-700 text-[8px] font-bold flex items-center justify-center">v1</div>
                  ))}
                </div>
              </div>
              <div className="flex-1 rounded-lg border-2 border-amber-300 bg-amber-50 p-2 text-center">
                <div className="font-semibold text-amber-700 mb-1">Canary (~20%)</div>
                <div className="flex justify-center gap-1">
                  <div className="w-6 h-6 rounded bg-amber-200 text-amber-700 text-[8px] font-bold flex items-center justify-center">v2</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Task */}
        <div className="card p-4 bg-blue-50 border-blue-200">
          <div className="text-xs font-semibold text-blue-600 mb-1">Tugasmu</div>
          <p className="text-sm text-blue-800">{round.task}</p>
        </div>

        <div className="text-center">
          <Button onClick={startDeploy}>Mulai Deploy</Button>
        </div>
      </div>
    )
  }

  /* ── Render: Game ────────────────────────────────────────────── */

  const podBg = (p: Pod) => {
    if (p.status === 'starting') return 'bg-yellow-100 border-yellow-400'
    if (p.version === round.currentVersion) return 'bg-blue-100 border-blue-400'
    return 'bg-emerald-100 border-emerald-400'
  }

  function renderPod(p: Pod, onClick?: () => void) {
    const clickable = onClick && p.version === round.currentVersion && p.status === 'running' && phase === 'deploying'
    return (
      <div
        key={p.id}
        onClick={clickable ? onClick : undefined}
        className={`relative w-20 h-[76px] rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 transition-all
          ${podBg(p)}
          ${clickable ? 'cursor-pointer hover:scale-105 hover:shadow-md' : ''}
          ${p.status === 'starting' ? 'animate-pulse' : ''}`}
      >
        <span className="text-lg">{round.appIcon}</span>
        <span className="text-[10px] font-bold">{p.status === 'starting' ? 'Starting...' : p.version}</span>
        <span className="text-[8px] font-medium opacity-50">{round.appName.split(' ')[0]}</span>
        {(p.receivesTraffic && (p.status === 'running' || p.status === 'ready')) && (
          <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-ok-500 border border-white" title="Receives traffic" />
        )}
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Round header */}
      <div className="card p-4 flex items-center gap-4">
        <div className="flex gap-1">
          {ROUNDS.map((_, i) => (
            <div key={i} className={`w-8 h-2 rounded-full ${i < roundIdx ? 'bg-ok-500' : i === roundIdx ? 'bg-brand-500' : 'bg-gray-200'}`} />
          ))}
        </div>
        <div className="text-sm font-medium">Ronde {roundIdx + 1}/{ROUNDS.length}: <span className="text-brand-600">{round.appIcon} {round.title}</span></div>
      </div>

      {/* App context bar */}
      <div className="card p-3 flex items-center gap-3 text-xs">
        <span className="text-lg">{round.appIcon}</span>
        <div>
          <span className="font-semibold">{round.appName}</span>
          <span className="text-ink-mute ml-2">{round.currentVersion} → {round.newVersion}</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-semibold">{round.currentVersion}</span>
          <span className="text-ink-mute">→</span>
          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-semibold">{round.newVersion}</span>
        </div>
      </div>

      {/* Pod visualization */}
      <div className="card p-5">
        <div className="space-y-4">
          <div>
            <div className="text-xs font-semibold text-blue-600 mb-2 flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-blue-400" />
              {round.strategy === 'blue-green' ? `Blue (${round.currentVersion})` : `${round.appName} Pods`}
              {!trafficSwitched && round.strategy === 'blue-green' && <span className="text-[10px] text-blue-400 font-normal">← traffic aktif</span>}
            </div>
            <div className="flex flex-wrap gap-3">
              {pods.map((p) => renderPod(p, round.strategy === 'rolling' ? () => rollingUpgrade(p.id) : undefined))}
            </div>
          </div>

          {(round.strategy === 'blue-green' || round.strategy === 'canary') && (
            <div>
              <div className="text-xs font-semibold text-emerald-600 mb-2 flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-emerald-400" />
                {round.strategy === 'blue-green' ? `Green (${round.newVersion})` : `Canary (${round.newVersion})`}
                {trafficSwitched && <span className="text-[10px] text-emerald-400 font-normal">← traffic aktif</span>}
              </div>
              <div className="flex flex-wrap gap-3">
                {greenPods.map((p) => renderPod(p))}
                {round.strategy === 'blue-green' && greenPods.length < round.totalPods && phase === 'deploying' && (
                  <button onClick={deployGreenPod} className="w-20 h-[76px] rounded-xl border-2 border-dashed border-emerald-300 flex flex-col items-center justify-center gap-1 text-emerald-500 hover:bg-emerald-50 hover:border-emerald-400 transition-all cursor-pointer">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M10 4a1 1 0 011 1v4h4a1 1 0 110 2h-4v4a1 1 0 11-2 0v-4H5a1 1 0 110-2h4V5a1 1 0 011-1z" /></svg>
                    <span className="text-[9px] font-medium">Deploy {round.newVersion}</span>
                  </button>
                )}
                {round.strategy === 'canary' && !canaryDeployed && phase === 'deploying' && (
                  <button onClick={deployCanary} className="w-20 h-[76px] rounded-xl border-2 border-dashed border-amber-300 flex flex-col items-center justify-center gap-1 text-amber-600 hover:bg-amber-50 hover:border-amber-400 transition-all cursor-pointer">
                    <span className="text-sm">🐤</span>
                    <span className="text-[9px] font-medium">Deploy Canary</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Monitoring dashboard */}
      {round.strategy === 'canary' && canaryDeployed && (
        <div className="card p-5">
          <div className="text-xs font-semibold text-ink-soft mb-3">Monitoring - {round.appName} {round.newVersion}</div>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="rounded-lg bg-canvas border border-line p-3 text-center">
              <div className="text-xs text-ink-mute">Error Rate</div>
              <div className={`text-2xl font-bold tabular-nums ${errorRate > 10 ? 'text-bad-700' : errorRate > 5 ? 'text-warn-600' : 'text-ok-700'}`}>
                {errorRate}%
              </div>
            </div>
            <div className="rounded-lg bg-canvas border border-line p-3 text-center">
              <div className="text-xs text-ink-mute">Samples</div>
              <div className="text-2xl font-bold tabular-nums">{monitorTicks}/5</div>
            </div>
            <div className="rounded-lg bg-canvas border border-line p-3 text-center">
              <div className="text-xs text-ink-mute">Canary Traffic</div>
              <div className="text-2xl font-bold tabular-nums text-amber-600">~20%</div>
            </div>
          </div>

          {/* Error rate history */}
          <div className="flex items-end gap-1 h-12 mb-4">
            {errorHistory.map((rate, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                <div
                  className={`w-full rounded-t transition-all ${rate > 10 ? 'bg-bad-400' : rate > 5 ? 'bg-warn-400' : 'bg-ok-400'}`}
                  style={{ height: `${Math.min(rate * 1.5, 48)}px` }}
                />
                <span className="text-[8px] text-ink-mute">{rate}%</span>
              </div>
            ))}
            {Array.from({ length: 5 - errorHistory.length }, (_, i) => (
              <div key={`empty-${i}`} className="flex-1 flex flex-col items-center gap-0.5">
                <div className="w-full h-1 rounded bg-gray-100" />
                <span className="text-[8px] text-ink-mute">-</span>
              </div>
            ))}
          </div>

          {phase === 'monitoring' && monitorTicks >= 3 && (
            <div className="flex gap-3 justify-center">
              <Button onClick={canaryPromote}>Promote (deploy semua {round.newVersion})</Button>
              <Button variant="danger" onClick={canaryRollback}>Rollback (hapus canary)</Button>
            </div>
          )}
          {phase === 'monitoring' && monitorTicks < 3 && (
            <div className="text-center text-sm text-ink-mute animate-pulse">Mengumpulkan data... ({monitorTicks}/3 minimum)</div>
          )}
        </div>
      )}

      {/* Blue/Green switch button */}
      {round.strategy === 'blue-green' && phase === 'deploying' && greenPods.length > 0 && (
        <div className="text-center">
          <Button onClick={switchTraffic} disabled={greenPods.length < round.totalPods || !greenPods.every((p) => p.status === 'ready')}>
            Switch Traffic ke Green ({round.newVersion})
          </Button>
          {greenPods.length < round.totalPods && (
            <p className="text-xs text-ink-mute mt-2">Deploy semua {round.totalPods} pod {round.newVersion} dulu sebelum switch.</p>
          )}
        </div>
      )}

      {/* Decision result */}
      {phase === 'decided' && (
        <div className={`card p-5 ${decisionCorrect ? 'bg-ok-50 border-ok-500' : 'bg-bad-50 border-bad-500'}`}>
          <div className="flex items-start gap-3 mb-2">
            <span className={`text-2xl ${decisionCorrect ? 'text-ok-700' : 'text-bad-700'}`}>
              {decisionCorrect ? '✓' : '✗'}
            </span>
            <div className="flex-1">
              <div className={`font-semibold ${decisionCorrect ? 'text-ok-700' : 'text-bad-700'}`}>
                {decisionCorrect ? 'Keputusan Tepat!' : 'Kurang Tepat'}
              </div>
              <div className="text-sm text-ink-soft">{decision}</div>
              <p className="text-sm text-ink-soft mt-2">
                {decisionCorrect ? round.correctExplanation : round.wrongExplanation}
              </p>
            </div>
          </div>
          <div className="mt-4 text-right">
            <Button size="sm" onClick={nextRound}>
              {roundIdx + 1 >= ROUNDS.length ? 'Lihat Hasil' : 'Ronde Berikutnya'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
