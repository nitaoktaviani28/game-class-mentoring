import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LevelPicker } from '../../components/LevelPicker'
import { Badge, Button, EmptyState, ErrorState, Loading, PageHeader, Section, Stat, Table, Td } from '../../components/ui'
import { api } from '../../lib/api'
import { LEVELS } from '../../lib/levels'
import type { Game, MemoryDifficulty } from '../../lib/types'
import { useAsync } from '../../lib/useAsync'
import { StatusBadge } from '../Home'

export default function BingoLive() {
  const games = useAsync(async () => (await api.listGames()).filter((g) => g.type === 'bingo' && g.status === 'available'), [])
  return (
    <>
      <PageHeader title="Bingo Live" subtitle="Pandu ronde bingo: bacakan petunjuk satu per satu dan pantau peserta secara langsung." />
      {games.loading ? <Loading /> : games.error ? <ErrorState message={games.error} onRetry={games.reload} /> :
        !games.data?.length ? <EmptyState title="Game Bingo belum tersedia" body="Pastikan game Bingo Docker berstatus Tersedia di halaman Game." /> :
        <Control game={games.data[0]} />}
    </>
  )
}

function Control({ game }: { game: Game }) {
  const active = useAsync(() => api.bingoActive(game.id), [game.id], 3000)
  const [level, setLevel] = useState<MemoryDifficulty>('sesi1')
  const [starting, setStarting] = useState(false)
  const [err, setErr] = useState('')

  async function start() {
    setStarting(true); setErr('')
    try { await api.bingoStart(game.id, level); active.reload() } catch (e) { setErr((e as Error).message) } finally { setStarting(false) }
  }

  if (active.loading && !active.data) return <Loading />
  if (active.error && !active.data) return <ErrorState message={active.error} onRetry={active.reload} />
  if (active.data) return <Round roundId={active.data.id} onFinished={active.reload} />
  return (
    <div className="card p-6 max-w-2xl">
      <h2 className="text-base font-semibold">Mulai ronde baru</h2>
      <p className="mt-1 text-sm text-ink-soft">Peserta yang membuka game Bingo akan otomatis diajak bergabung. Tiap peserta mendapat kartu 4×4 yang diacak.</p>
      <div className="mt-5"><LevelPicker value={level} onChange={setLevel} hints={{ sesi1: '20 istilah', sesi2: '20 istilah' }} /></div>
      {err && <p className="mt-3 text-sm text-bad-700" role="alert">{err}</p>}
      <Button className="mt-5" onClick={start} loading={starting}>Mulai ronde</Button>
      <p className="mt-4 text-xs text-ink-mute">Hasil ronde sebelumnya ada di <Link className="underline" to="/admin/sessions">Sesi</Link> dan <Link className="underline" to="/admin/leaderboard">Papan skor</Link>.</p>
    </div>
  )
}

function Round({ roundId, onFinished }: { roundId: string; onFinished: () => void }) {
  const st = useAsync(() => api.bingoAdmin(roundId), [roundId], 2000)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setErr('')
    try { await fn(); st.reload() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  async function finish() {
    if (!window.confirm('Akhiri ronde ini? Semua peserta akan melihat hasil akhirnya.')) return
    await run(async () => { await api.bingoFinish(roundId); onFinished() })
  }

  if (st.loading && !st.data) return <Loading />
  if (st.error && !st.data) return <ErrorState message={st.error} onRetry={st.reload} />
  const { round, clues, players } = st.data!
  const called = clues.filter((c) => c.called)
  const current = called[called.length - 1]
  const allCalled = round.called >= round.total

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Badge tone="brand">Ronde aktif</Badge><Badge tone="grape">{LEVELS[round.level].label}</Badge>
        <span className="text-sm text-ink-mute">Petunjuk {round.called} / {round.total}</span>
        <Button variant="secondary" size="sm" className="ml-auto" onClick={finish} disabled={busy}>Akhiri ronde</Button>
      </div>

      <div className="card p-6">
        <div className="text-xs text-ink-mute">Petunjuk saat ini — bacakan ke peserta</div>
        {current
          ? <><p className="mt-2 text-xl font-medium leading-snug">{current.text}</p><p className="mt-2 text-sm text-ok-700">Jawaban: <b>{current.term}</b></p></>
          : <p className="mt-2 text-ink-soft">Belum ada petunjuk. Tekan tombol di bawah untuk memulai.</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button onClick={() => run(() => api.bingoCall(roundId))} loading={busy} disabled={allCalled}>
            {round.called === 0 ? 'Bacakan petunjuk pertama' : 'Bacakan petunjuk berikutnya'}
          </Button>
          {allCalled && <span className="text-sm text-ink-soft">Semua petunjuk sudah dibacakan. Akhiri ronde untuk menutup hasilnya.</span>}
        </div>
        {err && <p className="mt-3 text-sm text-bad-700" role="alert">{err}</p>}
      </div>

      <div className="grid grid-cols-3 gap-3 my-6">
        <Stat label="Peserta bergabung" value={players.length} />
        <Stat label="Sudah BINGO" value={players.filter((p) => p.lines > 0).length} />
        <Stat label="Skor tertinggi" value={players[0]?.score ?? '–'} />
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3">
          <Section title="Peserta (langsung)">
            {players.length === 0 ? <EmptyState title="Belum ada peserta" body="Peserta muncul di sini begitu mereka bergabung." /> : (
              <Table head={['Peserta', 'Skor', 'Ditandai', 'Garis', 'Salah', 'Status']}>
                {players.map((p) => (
                  <tr key={p.id}>
                    <Td className="font-medium">{p.name}</Td>
                    <Td className="tabular-nums font-medium">{p.score}</Td>
                    <Td className="tabular-nums">{p.marked}</Td>
                    <Td className="tabular-nums">{p.lines > 0 ? <Badge tone="brand">{p.lines}</Badge> : 0}</Td>
                    <Td className="tabular-nums">{p.incorrect}</Td>
                    <Td><StatusBadge status={p.status} /></Td>
                  </tr>
                ))}
              </Table>
            )}
          </Section>
        </div>
        <div className="lg:col-span-2">
          <Section title="Sudah dibacakan">
            {called.length === 0 ? <EmptyState title="Belum ada" /> : (
              <ol className="card divide-y divide-line text-sm">
                {[...called].reverse().map((c) => (
                  <li key={c.index} className="p-3"><span className="text-ink-mute tabular-nums">{c.index + 1}.</span> <b>{c.term}</b><div className="text-xs text-ink-soft mt-0.5">{c.text}</div></li>
                ))}
              </ol>
            )}
          </Section>
        </div>
      </div>
    </>
  )
}
