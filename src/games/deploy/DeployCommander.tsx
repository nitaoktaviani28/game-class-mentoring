import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui'

/* ── Types ─────────────────────────────────────────────────────── */

type Strategy = 'rolling' | 'blue-green' | 'canary'
type PodVersion = 'v1' | 'v2'
type PodStatus = 'running' | 'terminating' | 'starting' | 'ready'

interface Pod {
  id: number
  version: PodVersion
  status: PodStatus
  receivesTraffic: boolean
}

interface Round {
  title: string
  strategy: Strategy
  description: string
  hint: string
  totalPods: number
  hasV2Bug: boolean
}

const ROUNDS: Round[] = [
  {
    title: 'Rolling Update',
    strategy: 'rolling',
    description: 'Lakukan rolling update: ganti pod v1 ke v2 satu per satu. Pastikan minimal 2 pod selalu running selama proses update.',
    hint: 'Klik pod v1 untuk upgrade ke v2. Maximal 1 pod boleh unavailable pada saat yang sama.',
    totalPods: 4,
    hasV2Bug: false,
  },
  {
    title: 'Blue/Green Deployment',
    strategy: 'blue-green',
    description: 'Deploy full set pod v2 (green) tanpa mengganggu v1 (blue). Setelah semua v2 ready, switch traffic sekaligus.',
    hint: 'Pertama, deploy semua pod v2. Setelah semua ready, klik "Switch Traffic" untuk mengalihkan traffic dari v1 ke v2.',
    totalPods: 3,
    hasV2Bug: false,
  },
  {
    title: 'Canary Deployment',
    strategy: 'canary',
    description: 'Deploy 1 pod canary (v2) dan arahkan sebagian kecil traffic. Monitor error rate, lalu putuskan: Promote atau Rollback!',
    hint: 'Deploy canary, monitor error rate-nya. Jika stabil, promote (ganti semua ke v2). Jika error tinggi, rollback!',
    totalPods: 4,
    hasV2Bug: true,
  },
  {
    title: 'Canary (Sukses)',
    strategy: 'canary',
    description: 'Sama seperti sebelumnya, tapi kali ini v2 stabil. Deploy canary, monitor, lalu promote jika aman!',
    hint: 'Deploy canary, perhatikan error rate. Kali ini versi baru mungkin aman - perhatikan baik-baik sebelum memutuskan.',
    totalPods: 4,
    hasV2Bug: false,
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

type Phase = 'intro' | 'deploying' | 'monitoring' | 'decided' | 'done'

/* ── Component ─────────────────────────────────────────────────── */

export function DeployCommander({ onStart, onComplete, onAbandon }: Props) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [roundIdx, setRoundIdx] = useState(0)
  const [pods, setPods] = useState<Pod[]>([])
  const [greenPods, setGreenPods] = useState<Pod[]>([])
  const [trafficSwitched, setTrafficSwitched] = useState(false)
  const [canaryDeployed, setCanaryDeployed] = useState(false)
  const [errorRate, setErrorRate] = useState(0)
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

  function makePods(count: number, version: PodVersion): Pod[] {
    return Array.from({ length: count }, (_, i) => ({
      id: i, version, status: 'running' as PodStatus, receivesTraffic: true,
    }))
  }

  function initRound(idx: number) {
    const r = ROUNDS[idx]
    setPods(makePods(r.totalPods, 'v1'))
    setGreenPods([])
    setTrafficSwitched(false)
    setCanaryDeployed(false)
    setErrorRate(0)
    setMonitorTicks(0)
    setDecision(null)
    setDecisionCorrect(null)
    if (monitorInterval.current) { clearInterval(monitorInterval.current); monitorInterval.current = null }
  }

  const begin = useCallback(async () => {
    await onStart()
    startTime.current = Date.now()
    initRound(0)
    setPhase('deploying')
  }, [onStart])

  /* ── Rolling Update logic ────────────────────────────────────── */

  function rollingUpgrade(podId: number) {
    if (phase !== 'deploying' || round.strategy !== 'rolling') return
    const pod = pods.find((p) => p.id === podId)
    if (!pod || pod.version === 'v2') return

    const upgradingCount = pods.filter((p) => p.status === 'starting' || p.status === 'terminating').length
    if (upgradingCount >= 1) return

    setPods((prev) => prev.map((p) =>
      p.id === podId ? { ...p, version: 'v2', status: 'starting', receivesTraffic: false } : p
    ))

    setTimeout(() => {
      setPods((prev) => {
        const updated = prev.map((p) => p.id === podId ? { ...p, status: 'ready' as PodStatus, receivesTraffic: true } : p)
        if (updated.every((p) => p.version === 'v2' && p.status === 'ready')) {
          setTimeout(() => finishRolling(updated), 300)
        }
        return updated
      })
    }, 1200)
  }

  function finishRolling(_pods: Pod[]) {
    setDecision('Rolling update selesai')
    setDecisionCorrect(true)
    setPhase('decided')
  }

  /* ── Blue/Green logic ────────────────────────────────────────── */

  function deployGreenPod() {
    if (phase !== 'deploying' || round.strategy !== 'blue-green') return
    if (greenPods.length >= round.totalPods) return
    const newPod: Pod = { id: 100 + greenPods.length, version: 'v2', status: 'starting', receivesTraffic: false }
    setGreenPods((prev) => [...prev, newPod])
    setTimeout(() => {
      setGreenPods((prev) => prev.map((p) => p.id === newPod.id ? { ...p, status: 'ready' } : p))
    }, 800)
  }

  function switchTraffic() {
    if (round.strategy !== 'blue-green') return
    const allReady = greenPods.length === round.totalPods && greenPods.every((p) => p.status === 'ready')
    if (!allReady) {
      setMistakes((m) => m + 1)
      return
    }
    setTrafficSwitched(true)
    setPods((prev) => prev.map((p) => ({ ...p, receivesTraffic: false })))
    setGreenPods((prev) => prev.map((p) => ({ ...p, receivesTraffic: true })))
    setDecision('Traffic dialihkan ke v2 (green)')
    setDecisionCorrect(true)
    setPhase('decided')
  }

  /* ── Canary logic ────────────────────────────────────────────── */

  function deployCanary() {
    if (phase !== 'deploying' || round.strategy !== 'canary' || canaryDeployed) return
    setCanaryDeployed(true)
    const canaryPod: Pod = { id: 99, version: 'v2', status: 'starting', receivesTraffic: false }
    setGreenPods([canaryPod])
    setTimeout(() => {
      setGreenPods([{ ...canaryPod, status: 'ready', receivesTraffic: true }])
      setPhase('monitoring')
      startMonitoring()
    }, 1000)
  }

  function startMonitoring() {
    if (monitorInterval.current) clearInterval(monitorInterval.current)
    let tick = 0
    monitorInterval.current = setInterval(() => {
      tick++
      setMonitorTicks(tick)
      const base = round.hasV2Bug ? 15 + Math.random() * 20 : 1 + Math.random() * 4
      setErrorRate(Math.round(base * 10) / 10)
      if (tick >= 5 && monitorInterval.current) { clearInterval(monitorInterval.current); monitorInterval.current = null }
    }, 1000)
  }

  function canaryPromote() {
    if (phase !== 'monitoring') return
    if (monitorInterval.current) { clearInterval(monitorInterval.current); monitorInterval.current = null }
    const correct = !round.hasV2Bug
    setDecision('Promote - semua pod di-upgrade ke v2')
    setDecisionCorrect(correct)
    if (!correct) setMistakes((m) => m + 1)
    setPhase('decided')
  }

  function canaryRollback() {
    if (phase !== 'monitoring') return
    if (monitorInterval.current) { clearInterval(monitorInterval.current); monitorInterval.current = null }
    const correct = round.hasV2Bug
    setDecision('Rollback - canary dihapus, tetap v1')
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
      const timeBonus = Math.max(0, 1 - seconds / 360)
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
    setPhase('deploying')
  }

  /* ── Render: Intro ───────────────────────────────────────────── */

  if (phase === 'intro') {
    return (
      <div className="card max-w-2xl mx-auto p-6 sm:p-8">
        <h2 className="text-xl font-semibold mb-2">Deploy Commander</h2>
        <p className="text-ink-soft mb-4">Pelajari strategi deployment Kubernetes: Rolling Update, Blue/Green, dan Canary!</p>
        <div className="bg-canvas rounded-lg border border-line p-4 mb-6 text-sm space-y-2">
          <p className="font-medium">Cara bermain:</p>
          <ol className="list-decimal list-inside space-y-1 text-ink-soft">
            <li>Setiap ronde menggunakan strategi deployment berbeda.</li>
            <li><strong>Rolling Update</strong>: Upgrade pod satu per satu.</li>
            <li><strong>Blue/Green</strong>: Deploy set baru, lalu switch traffic sekaligus.</li>
            <li><strong>Canary</strong>: Deploy 1 pod test, monitor, lalu putuskan promote atau rollback.</li>
            <li>Ada {ROUNDS.length} ronde. Keputusan tepat = skor tinggi!</li>
          </ol>
        </div>
        <div className="grid grid-cols-3 gap-3 mb-6">
          {([
            { label: 'Rolling Update', color: 'bg-blue-50 border-blue-200 text-blue-800', desc: 'Gradual, satu per satu' },
            { label: 'Blue/Green', color: 'bg-emerald-50 border-emerald-200 text-emerald-800', desc: 'Deploy penuh, switch instan' },
            { label: 'Canary', color: 'bg-amber-50 border-amber-200 text-amber-800', desc: 'Test kecil, lalu decide' },
          ]).map((s) => (
            <div key={s.label} className={`rounded-lg border p-3 text-center ${s.color}`}>
              <div className="text-xs font-bold">{s.label}</div>
              <div className="text-[10px] mt-1 opacity-80">{s.desc}</div>
            </div>
          ))}
        </div>
        <Button onClick={begin}>Mulai</Button>
      </div>
    )
  }

  /* ── Render: Game ────────────────────────────────────────────── */

  const podBg = (p: Pod) => {
    if (p.status === 'starting') return 'bg-yellow-100 border-yellow-400'
    if (p.status === 'terminating') return 'bg-gray-100 border-gray-300'
    if (p.version === 'v1') return 'bg-blue-100 border-blue-400'
    return 'bg-emerald-100 border-emerald-400'
  }

  const podLabel = (p: Pod) => {
    if (p.status === 'starting') return 'Starting...'
    if (p.status === 'terminating') return 'Terminating'
    return p.version.toUpperCase()
  }

  function renderPod(p: Pod, onClick?: () => void) {
    const clickable = onClick && p.version === 'v1' && p.status === 'running' && phase === 'deploying'
    return (
      <div
        key={p.id}
        onClick={clickable ? onClick : undefined}
        className={`relative w-20 h-20 rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all
          ${podBg(p)}
          ${clickable ? 'cursor-pointer hover:scale-105 hover:shadow-md' : ''}
          ${p.status === 'starting' ? 'animate-pulse' : ''}`}
      >
        <span className="text-sm font-bold">{podLabel(p)}</span>
        <span className="text-[9px] font-medium opacity-60">Pod {p.id}</span>
        {p.receivesTraffic && p.status === 'running' || p.status === 'ready' ? (
          <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-ok-500 border border-white" title="Receives traffic" />
        ) : null}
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
        <div className="text-sm font-medium">Ronde {roundIdx + 1}/{ROUNDS.length}: <span className="text-brand-600">{round.title}</span></div>
      </div>

      {/* Description */}
      <div className="card p-4 bg-blue-50 border-blue-200">
        <p className="text-sm text-blue-800">{round.description}</p>
      </div>

      {/* Hint */}
      <div className="card p-3 bg-canvas text-xs text-ink-mute">
        <span className="font-medium text-ink-soft">Hint: </span>{round.hint}
      </div>

      {/* Pod visualization */}
      <div className="card p-5">
        <div className="space-y-4">
          {/* v1 pods (Blue) */}
          <div>
            <div className="text-xs font-semibold text-blue-600 mb-2 flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-blue-400" /> {round.strategy === 'blue-green' ? 'Blue (v1)' : 'Pods'}
              {!trafficSwitched && round.strategy === 'blue-green' && <span className="text-[10px] text-blue-400 font-normal">← traffic aktif</span>}
            </div>
            <div className="flex flex-wrap gap-3">
              {pods.map((p) => renderPod(p, round.strategy === 'rolling' ? () => rollingUpgrade(p.id) : undefined))}
            </div>
          </div>

          {/* v2 pods (Green) — for blue-green and canary */}
          {(round.strategy === 'blue-green' || round.strategy === 'canary') && (
            <div>
              <div className="text-xs font-semibold text-emerald-600 mb-2 flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-emerald-400" /> {round.strategy === 'blue-green' ? 'Green (v2)' : 'Canary (v2)'}
                {trafficSwitched && <span className="text-[10px] text-emerald-400 font-normal">← traffic aktif</span>}
              </div>
              <div className="flex flex-wrap gap-3">
                {greenPods.map((p) => renderPod(p))}
                {round.strategy === 'blue-green' && greenPods.length < round.totalPods && phase === 'deploying' && (
                  <button
                    onClick={deployGreenPod}
                    className="w-20 h-20 rounded-xl border-2 border-dashed border-emerald-300 flex flex-col items-center justify-center gap-1 text-emerald-500 hover:bg-emerald-50 hover:border-emerald-400 transition-all cursor-pointer"
                  >
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M10 4a1 1 0 011 1v4h4a1 1 0 110 2h-4v4a1 1 0 11-2 0v-4H5a1 1 0 110-2h4V5a1 1 0 011-1z" /></svg>
                    <span className="text-[9px] font-medium">Deploy v2</span>
                  </button>
                )}
                {round.strategy === 'canary' && !canaryDeployed && phase === 'deploying' && (
                  <button
                    onClick={deployCanary}
                    className="w-20 h-20 rounded-xl border-2 border-dashed border-amber-300 flex flex-col items-center justify-center gap-1 text-amber-600 hover:bg-amber-50 hover:border-amber-400 transition-all cursor-pointer"
                  >
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M10 4a1 1 0 011 1v4h4a1 1 0 110 2h-4v4a1 1 0 11-2 0v-4H5a1 1 0 110-2h4V5a1 1 0 011-1z" /></svg>
                    <span className="text-[9px] font-medium">Deploy Canary</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Monitoring dashboard — canary */}
      {round.strategy === 'canary' && (canaryDeployed || phase === 'monitoring') && (
        <div className="card p-5">
          <div className="text-xs font-semibold text-ink-soft mb-3">Monitoring Dashboard</div>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="rounded-lg bg-canvas border border-line p-3 text-center">
              <div className="text-xs text-ink-mute">Error Rate</div>
              <div className={`text-2xl font-bold tabular-nums ${errorRate > 10 ? 'text-bad-700' : 'text-ok-700'}`}>
                {errorRate}%
              </div>
            </div>
            <div className="rounded-lg bg-canvas border border-line p-3 text-center">
              <div className="text-xs text-ink-mute">Monitor Ticks</div>
              <div className="text-2xl font-bold tabular-nums">{monitorTicks}/5</div>
            </div>
            <div className="rounded-lg bg-canvas border border-line p-3 text-center">
              <div className="text-xs text-ink-mute">Canary Traffic</div>
              <div className="text-2xl font-bold tabular-nums text-amber-600">~20%</div>
            </div>
          </div>

          {/* Error rate bar */}
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden mb-4">
            <div
              className={`h-full rounded-full transition-all duration-500 ${errorRate > 10 ? 'bg-bad-500' : errorRate > 5 ? 'bg-warn-400' : 'bg-ok-500'}`}
              style={{ width: `${Math.min(errorRate * 2, 100)}%` }}
            />
          </div>

          {phase === 'monitoring' && monitorTicks >= 3 && (
            <div className="flex gap-3 justify-center">
              <Button onClick={canaryPromote}>
                Promote (deploy semua v2)
              </Button>
              <Button variant="danger" onClick={canaryRollback}>
                Rollback (hapus canary)
              </Button>
            </div>
          )}
          {phase === 'monitoring' && monitorTicks < 3 && (
            <div className="text-center text-sm text-ink-mute">Menunggu data monitoring... ({monitorTicks}/3 minimum)</div>
          )}
        </div>
      )}

      {/* Blue/Green switch button */}
      {round.strategy === 'blue-green' && phase === 'deploying' && greenPods.length > 0 && (
        <div className="text-center">
          <Button onClick={switchTraffic} disabled={greenPods.length < round.totalPods || !greenPods.every((p) => p.status === 'ready')}>
            Switch Traffic ke Green (v2)
          </Button>
          {greenPods.length < round.totalPods && (
            <p className="text-xs text-ink-mute mt-2">Deploy semua {round.totalPods} pod v2 dulu sebelum switch traffic.</p>
          )}
        </div>
      )}

      {/* Decision result */}
      {phase === 'decided' && (
        <div className={`card p-5 ${decisionCorrect ? 'bg-ok-50 border-ok-500' : 'bg-bad-50 border-bad-500'}`}>
          <div className="flex items-center gap-3 mb-2">
            <span className={`text-2xl ${decisionCorrect ? 'text-ok-700' : 'text-bad-700'}`}>
              {decisionCorrect ? '✓' : '✗'}
            </span>
            <div>
              <div className={`font-semibold ${decisionCorrect ? 'text-ok-700' : 'text-bad-700'}`}>
                {decisionCorrect ? 'Keputusan Tepat!' : 'Kurang Tepat'}
              </div>
              <div className="text-sm text-ink-soft">{decision}</div>
            </div>
          </div>
          {!decisionCorrect && round.strategy === 'canary' && (
            <p className="text-sm text-ink-soft mt-2">
              {round.hasV2Bug
                ? 'Error rate tinggi (>10%) menandakan bug di v2. Rollback adalah keputusan yang benar.'
                : 'Error rate rendah (<5%) menandakan v2 stabil. Promote adalah keputusan yang benar.'}
            </p>
          )}
          <div className="mt-4">
            <Button size="sm" onClick={nextRound}>
              {roundIdx + 1 >= ROUNDS.length ? 'Lihat Hasil' : 'Ronde Berikutnya'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
