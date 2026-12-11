import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GameCard } from '../components/GameCard'
import { EmptyState, ErrorState, Loading, PageHeader, Section, Stat, Table, Td, Badge } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { avg, fmtDate, fmtDuration, statusLabel } from '../lib/format'
import { useAsync } from '../lib/useAsync'

export default function Home({ gamesOnly = false }: { gamesOnly?: boolean }) {
  const { profile } = useAuth()
  const games = useAsync(() => api.listGames(), [])
  const sessions = useAsync(() => api.mySessions(profile!.id), [profile?.id])
  const [topic, setTopic] = useState('all')

  const topics = useMemo(() => {
    const m = new Map<string, string>()
    games.data?.forEach((g) => g.topics && m.set(g.topics.slug, g.topics.name))
    return [...m]
  }, [games.data])

  const done = useMemo(() => (sessions.data ?? []).filter((s) => s.status === 'completed'), [sessions.data])
  const bestByGame = useMemo(() => {
    const m = new Map<string, number>()
    done.forEach((s) => m.set(s.game_id, Math.max(m.get(s.game_id) ?? 0, s.score)))
    return m
  }, [done])

  const first = profile?.full_name?.split(' ')[0] || 'there'
  const visible = (games.data ?? []).filter((g) => topic === 'all' || g.topics?.slug === topic)

  return (
    <>
      <PageHeader
        title={gamesOnly ? 'Game' : `Halo, ${first}`}
        subtitle={gamesOnly ? 'Pilih game dan mulai bermain.' : 'Lanjutkan permainanmu, atau coba yang baru.'}
      />

      {!gamesOnly && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <Stat label="Game dimainkan" value={done.length} />
          <Stat label="Skor terbaik" value={done.length ? Math.max(...done.map((s) => s.score)) : '–'} />
          <Stat label="Skor rata-rata" value={done.length ? avg(done.map((s) => s.score)) : '–'} />
          <Stat label="Selesai tercepat" value={done.length ? fmtDuration(Math.min(...done.map((s) => s.duration_seconds ?? Infinity))) : '–'} />
        </div>
      )}

      <Section title={gamesOnly ? 'Semua game' : 'Game tersedia'}>
        {topics.length > 1 && (
          <div className="flex gap-1.5 mb-4 flex-wrap" role="tablist" aria-label="Topik">
            {[['all', 'Semua topik'], ...topics].map(([slug, name]) => (
              <button key={slug} role="tab" aria-selected={topic === slug} onClick={() => setTopic(slug)}
                className={`h-8 px-3 rounded-full text-[13px] font-medium border transition-colors ${topic === slug ? 'bg-ink text-white border-ink' : 'bg-white text-ink-soft border-line-strong hover:border-ink-mute'}`}>
                {name}
              </button>
            ))}
          </div>
        )}
        {games.loading ? <Loading /> : games.error ? <ErrorState message={games.error} onRetry={games.reload} /> :
          visible.length === 0 ? <EmptyState title="Belum ada game" body="Instrukturmu belum menambahkan game di topik ini." /> : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visible.map((g) => <GameCard key={g.id} game={g} best={bestByGame.get(g.id)} />)}
            </div>
          )}
      </Section>

      {!gamesOnly && (
        <Section title="Aktivitas terbaru" action={<Link to="/results" className="text-sm text-brand-600 hover:underline">Lihat semua</Link>}>
          {sessions.loading ? <Loading /> : sessions.error ? <ErrorState message={sessions.error} onRetry={sessions.reload} /> :
            (sessions.data ?? []).length === 0 ? <EmptyState title="Belum ada game yang dimainkan" body="Skor dan riwayatmu akan muncul di sini setelah game pertamamu." /> : (
              <Table head={['Game', 'Kapan', 'Skor', 'Durasi', 'Status']}>
                {sessions.data!.slice(0, 5).map((s) => (
                  <tr key={s.id}>
                    <Td><Link to={`/results/${s.id}`} className="font-medium hover:text-brand-600">{s.games?.title}</Link></Td>
                    <Td>{fmtDate(s.started_at)}</Td>
                    <Td className="tabular-nums">{s.score}</Td>
                    <Td className="tabular-nums">{fmtDuration(s.duration_seconds)}</Td>
                    <Td><StatusBadge status={s.status} /></Td>
                  </tr>
                ))}
              </Table>
            )}
        </Section>
      )}
    </>
  )
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={status === 'completed' ? 'ok' : status === 'in_progress' ? 'warn' : 'neutral'}>{statusLabel(status)}</Badge>
}
