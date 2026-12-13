import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, EmptyState, ErrorState, Loading, Spinner } from '../../components/ui'
import { api } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'

/** Participant side of Docker Bingo. The instructor controls the round; this screen follows it live. */
export function Bingo({ gameId }: { gameId: string }) {
  const active = useAsync(() => api.bingoActive(gameId), [gameId], 3000)
  const [roundId, setRoundId] = useState<string | null>(null)
  useEffect(() => { if (active.data && !roundId) setRoundId(active.data.id) }, [active.data, roundId])

  if (roundId) return <Room roundId={roundId} onExit={() => setRoundId(null)} />
  if (active.loading && !active.data) return <Loading />
  if (active.error) return <ErrorState message={active.error} onRetry={active.reload} />
  return (
    <div className="card max-w-xl mx-auto p-8 text-center">
      <Spinner className="h-6 w-6 mx-auto text-brand-500" />
      <h2 className="mt-4 text-lg font-semibold">Menunggu instruktur memulai ronde</h2>
      <p className="mt-1 text-sm text-ink-soft">Halaman ini otomatis berubah begitu ronde bingo dimulai. Tidak perlu di-refresh.</p>
      <ol className="mt-5 text-left text-sm text-ink-soft space-y-1.5 max-w-sm mx-auto list-decimal list-inside">
        <li>Kamu mendapat kartu 4×4 berisi istilah Docker.</li>
        <li>Instruktur membacakan petunjuk satu per satu.</li>
        <li>Ketuk istilah yang cocok. Semakin cepat, semakin tinggi poinnya.</li>
        <li>Lengkapi satu baris, kolom, atau diagonal untuk BINGO!</li>
      </ol>
    </div>
  )
}

function Room({ roundId, onExit }: { roundId: string; onExit: () => void }) {
  const play = useAsync(() => api.bingoPlay(roundId), [roundId], 2000)
  const [joining, setJoining] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [shake, setShake] = useState<string | null>(null)

  const round = play.data?.round
  const card = play.data?.card
  const sessionId = useRef<string | null>(null)
  const live = useRef(false)
  sessionId.current = card?.session_id ?? null
  live.current = !!card && card.status === 'in_progress' && round?.status === 'active'

  // Leaving the page closes the session; joining again later reactivates the same card.
  useEffect(() => {
    const leave = () => { if (live.current && sessionId.current) { live.current = false; void api.abandonSession(sessionId.current, {}) } }
    window.addEventListener('pagehide', leave)
    return () => { window.removeEventListener('pagehide', leave); leave() }
  }, [])

  if (play.loading && !play.data) return <Loading />
  if (play.error && !play.data) return <ErrorState message={play.error} onRetry={play.reload} />
  if (!round) return null

  async function join() {
    setJoining(true); setMsg(null)
    try { await api.bingoJoin(roundId); play.reload() } catch (e) { setMsg({ ok: false, text: (e as Error).message }) } finally { setJoining(false) }
  }

  async function mark(id: string) {
    if (!card || busy || card.marked.includes(id)) return
    setBusy(true)
    try {
      const r = await api.bingoMark(card.session_id, id)
      if (r.correct) setMsg({ ok: true, text: r.newLines ? `BINGO! +${r.points} poin` : `Tepat! +${r.points} poin` })
      else { setMsg({ ok: false, text: 'Belum cocok dengan petunjuk yang sudah dibacakan.' }); setShake(id); window.setTimeout(() => setShake(null), 350) }
      play.reload()
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }) } finally { setBusy(false) }
  }

  if (round.status === 'finished') {
    if (!card) return <EmptyState title="Ronde sudah berakhir" body="Kamu belum bergabung di ronde ini. Tunggu ronde berikutnya." action={<Button onClick={onExit}>Cari ronde baru</Button>} />
    return (
      <div className="card max-w-xl mx-auto p-6 sm:p-8 text-center">
        <Badge tone="ok">Ronde selesai</Badge>
        <h2 className="mt-3 text-2xl font-semibold">{card.lines > 0 ? 'BINGO! Kerja bagus!' : 'Kerja bagus!'}</h2>
        <div className="mt-5 text-5xl font-semibold tabular-nums text-brand-600">{card.score}</div>
        <div className="text-sm text-ink-mute">poin</div>
        <dl className="mt-6 grid grid-cols-3 gap-2">
          {[['Ditandai', `${card.marked.length} / ${card.cells.length}`], ['Garis', card.lines], ['Salah', card.incorrect]].map(([k, v]) => (
            <div key={k as string} className="rounded-lg bg-canvas border border-line py-3"><dt className="text-xs text-ink-mute">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-5 text-sm text-ok-700">Hasil tersimpan di riwayatmu.</p>
        <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
          <Button onClick={onExit}>Tunggu ronde berikutnya</Button>
          <Link to="/results" className="h-10 px-4 inline-flex items-center justify-center rounded-lg border border-line-strong text-sm font-medium hover:bg-canvas">Lihat hasil saya</Link>
        </div>
      </div>
    )
  }

  if (!card || card.status !== 'in_progress') {
    return (
      <div className="card max-w-xl mx-auto p-8 text-center">
        <Badge tone="brand">Ronde berlangsung</Badge>
        <h2 className="mt-3 text-lg font-semibold">Ronde bingo sedang berlangsung</h2>
        {msg && <p className="mt-3 text-sm text-bad-700" role="alert">{msg.text}</p>}
        <Button className="mt-5" onClick={join} loading={joining}>{card ? 'Lanjutkan ronde' : 'Gabung ronde'}</Button>
      </div>
    )
  }

  const current = round.clues[round.clues.length - 1]
  const earlier = round.clues.slice(0, -1).reverse()
  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-4">
        <Metric label="Skor" value={card.score} />
        <Metric label="Ditandai" value={`${card.marked.length} / ${card.cells.length}`} />
        <Metric label="Garis" value={card.lines} />
      </div>

      <div className="card p-5 mb-4" aria-live="polite">
        <div className="flex items-center justify-between text-xs text-ink-mute">
          <span>Petunjuk saat ini</span><span className="tabular-nums">{round.called} / {round.total}</span>
        </div>
        {current
          ? <p key={current.index} className="mt-2 text-lg font-medium leading-snug">{current.text}</p>
          : <p className="mt-2 text-ink-soft">Menunggu instruktur membacakan petunjuk pertama…</p>}
        {earlier.length > 0 && (
          <details className="mt-3 text-sm text-ink-soft">
            <summary className="cursor-pointer hover:text-ink">Petunjuk sebelumnya ({earlier.length})</summary>
            <ol className="mt-2 space-y-1.5">{earlier.map((c) => <li key={c.index}><span className="text-ink-mute tabular-nums">{c.index + 1}.</span> {c.text}</li>)}</ol>
          </details>
        )}
      </div>

      <details className="card p-4 mb-4 text-sm">
        <summary className="cursor-pointer font-medium">Contoh Dockerfile (bantuan memahami petunjuk)</summary>
        <pre className="mt-3 rounded-lg bg-ink text-white p-3 text-xs overflow-x-auto leading-relaxed">{`FROM node:20

WORKDIR /app

COPY . .

RUN npm install

EXPOSE 3000

CMD ["npm", "start"]`}</pre>
        <ul className="mt-3 space-y-1 text-ink-soft">
          <li><b className="text-ink">FROM</b>: menentukan Image dasar Node.js versi 20.</li>
          <li><b className="text-ink">WORKDIR</b>: menentukan folder kerja /app.</li>
          <li><b className="text-ink">COPY</b>: menyalin file aplikasi ke dalam Image.</li>
          <li><b className="text-ink">RUN</b>: menjalankan perintah untuk memasang kebutuhan aplikasi.</li>
          <li><b className="text-ink">EXPOSE</b>: menunjukkan port yang digunakan aplikasi.</li>
          <li><b className="text-ink">CMD</b>: menentukan perintah utama saat Container dimulai.</li>
        </ul>
      </details>

      {card.lines > 0 && <div className="mb-4 rounded-lg bg-brand-500 text-white px-4 py-2.5 text-sm font-semibold">BINGO! {card.lines} garis lengkap</div>}

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {card.cells.map((c) => {
          const on = card.marked.includes(c.id)
          return (
            <button key={c.id} onClick={() => mark(c.id)} disabled={on || busy} aria-pressed={on}
              className={`aspect-square sm:aspect-[4/3] rounded-xl border-2 p-1.5 flex items-center justify-center text-center text-[11px] sm:text-sm font-medium leading-tight break-words transition-colors
                ${on ? 'bg-ok-50 border-ok-500 text-ok-700' : 'bg-white border-line-strong hover:border-brand-500 hover:bg-brand-50'} ${shake === c.id ? 'shake border-bad-500' : ''}`}>
              {on && <span className="mr-1" aria-hidden>✓</span>}{c.term}
            </button>
          )
        })}
      </div>
      <p className={`mt-4 text-sm text-center min-h-5 ${msg ? (msg.ok ? 'text-ok-700' : 'text-bad-700') : 'text-ink-mute'}`} aria-live="polite">
        {msg?.text ?? 'Ketuk istilah yang cocok dengan petunjuk yang dibacakan.'}
      </p>
    </div>
  )
}

const Metric = ({ label, value }: { label: string; value: string | number }) => (
  <div><div className="text-xs text-ink-mute">{label}</div><div className="text-lg font-semibold tabular-nums leading-tight">{value}</div></div>
)
