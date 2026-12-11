import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, Loading, PageHeader, Section, Stat, Table, Td } from '../../components/ui'
import { api } from '../../lib/api'
import { avg, diffLabel, fmtDate, fmtDuration } from '../../lib/format'
import { useAsync } from '../../lib/useAsync'
import { StatusBadge } from '../Home'

export default function Dashboard() {
  const { data, loading, error, reload } = useAsync(async () => {
    const [profiles, games, sessions] = await Promise.all([api.listProfiles(), api.listGames(), api.allSessions()])
    return { profiles, games, sessions }
  }, [], 5000)

  const perGame = useMemo(() => {
    if (!data) return []
    return data.games.filter((g) => g.status === 'available').map((g) => {
      const ss = data.sessions.filter((s) => s.game_id === g.id)
      const done = ss.filter((s) => s.status === 'completed')
      return { game: g, plays: ss.length, completion: ss.length ? Math.round((done.length / ss.length) * 100) : 0, avgScore: avg(done.map((s) => s.score)) }
    })
  }, [data])

  if (loading) return <Loading />
  if (error || !data) return <ErrorState message={error ?? 'Kesalahan tidak diketahui'} onRetry={reload} />
  const done = data.sessions.filter((s) => s.status === 'completed')
  const participants = data.profiles.filter((p) => p.role === 'participant')
  const ACTIVE_MS = 20 * 60 * 1000
  const playing = data.sessions.filter((s) => s.status === 'in_progress' && Date.now() - new Date(s.started_at).getTime() < ACTIVE_MS)
  const maxPlays = Math.max(1, ...perGame.map((p) => p.plays))

  return (
    <>
      <PageHeader title="Ringkasan" subtitle="Perkembangan para peserta." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        <Stat label="Peserta" value={participants.length} />
        <Stat label="Game" value={data.games.length} hint={`${data.games.filter((g) => g.status === 'available').length} tersedia`} />
        <Stat label="Sesi game" value={data.sessions.length} hint={`${done.length} selesai`} />
        <Stat label="Skor rata-rata" value={done.length ? avg(done.map((s) => s.score)) : '–'} />
      </div>

      <Section title={`Sedang bermain (${playing.length})`} action={<span className="text-xs text-ink-mute inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-ok-500" />Langsung</span>}>
        {playing.length === 0 ? <EmptyState title="Tidak ada yang bermain saat ini" body="Peserta yang memulai game akan muncul di sini secara otomatis." /> : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {playing.map((s) => (
              <Link key={s.id} to={`/admin/sessions/${s.id}`} className="card p-4 hover:shadow-pop transition-shadow">
                <div className="font-medium">{s.profiles?.full_name || s.profiles?.email}</div>
                <div className="text-sm text-ink-soft">{s.games?.title} · <span>{diffLabel(s.difficulty)}</span></div>
                <div className="text-xs text-ink-mute mt-1">Mulai {fmtDuration(Math.round((Date.now() - new Date(s.started_at).getTime()) / 1000))} lalu</div>
              </Link>
            ))}
          </div>
        )}
      </Section>

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3">
          <Section title="Aktivitas terbaru" action={<Link to="/admin/sessions" className="text-sm text-brand-600 hover:underline">Semua sesi</Link>}>
            {data.sessions.length === 0 ? <EmptyState title="Belum ada sesi" body="Aktivitas muncul di sini setelah peserta bermain." /> : (
              <Table head={['Peserta', 'Game', 'Skor', 'Durasi', 'Status']}>
                {data.sessions.slice(0, 8).map((s) => (
                  <tr key={s.id} className="hover:bg-canvas">
                    <Td><Link to={`/admin/sessions/${s.id}`} className="font-medium hover:text-brand-600">{s.profiles?.full_name || s.profiles?.email}</Link><div className="text-xs text-ink-mute">{fmtDate(s.started_at)}</div></Td>
                    <Td>{s.games?.title}</Td>
                    <Td className="tabular-nums">{s.score}</Td>
                    <Td className="tabular-nums">{fmtDuration(s.duration_seconds)}</Td>
                    <Td><StatusBadge status={s.status} /></Td>
                  </tr>
                ))}
              </Table>
            )}
          </Section>
        </div>
        <div className="lg:col-span-2">
          <Section title="Performa game">
            {perGame.length === 0 ? <EmptyState title="Belum ada game tersedia" /> : (
              <div className="card divide-y divide-line">
                {perGame.map((p) => (
                  <div key={p.game.id} className="p-4">
                    <div className="flex justify-between text-sm"><span className="font-medium">{p.game.title}</span><span className="text-ink-mute tabular-nums">{p.plays} kali main</span></div>
                    <div className="mt-2 h-1.5 rounded-full bg-black/10"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(p.plays / maxPlays) * 100}%` }} /></div>
                    <div className="mt-2 flex gap-4 text-xs text-ink-mute"><span>Rata-rata skor <b className="text-ink">{p.avgScore}</b></span><span>Penyelesaian <b className="text-ink">{p.completion}%</b></span></div>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>
      </div>
    </>
  )
}
