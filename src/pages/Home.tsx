import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GameCard } from '../components/GameCard'
import { EmptyState, ErrorState, Loading, PageHeader, Section, Stat, Table, Td, Badge } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { avg, fmtDate, fmtDuration } from '../lib/format'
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
        title={gamesOnly ? 'Games' : `Welcome, ${first}`}
        subtitle={gamesOnly ? 'Pick a game and start playing.' : 'Pick up where you left off, or try something new.'}
      />

      {!gamesOnly && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <Stat label="Games played" value={done.length} />
          <Stat label="Best score" value={done.length ? Math.max(...done.map((s) => s.score)) : '–'} />
          <Stat label="Average score" value={done.length ? avg(done.map((s) => s.score)) : '–'} />
          <Stat label="Fastest clear" value={done.length ? fmtDuration(Math.min(...done.map((s) => s.duration_seconds ?? Infinity))) : '–'} />
        </div>
      )}

      <Section title={gamesOnly ? 'All games' : 'Available games'}>
        {topics.length > 1 && (
          <div className="flex gap-1.5 mb-4 flex-wrap" role="tablist" aria-label="Topics">
            {[['all', 'All topics'], ...topics].map(([slug, name]) => (
              <button key={slug} role="tab" aria-selected={topic === slug} onClick={() => setTopic(slug)}
                className={`h-8 px-3 rounded-full text-[13px] font-medium border transition-colors ${topic === slug ? 'bg-ink text-white border-ink' : 'bg-white text-ink-soft border-line-strong hover:border-ink-mute'}`}>
                {name}
              </button>
            ))}
          </div>
        )}
        {games.loading ? <Loading /> : games.error ? <ErrorState message={games.error} onRetry={games.reload} /> :
          visible.length === 0 ? <EmptyState title="No games yet" body="Your instructor hasn't added any games to this topic." /> : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visible.map((g) => <GameCard key={g.id} game={g} best={bestByGame.get(g.id)} />)}
            </div>
          )}
      </Section>

      {!gamesOnly && (
        <Section title="Recent activity" action={<Link to="/results" className="text-sm text-brand-600 hover:underline">View all</Link>}>
          {sessions.loading ? <Loading /> : sessions.error ? <ErrorState message={sessions.error} onRetry={sessions.reload} /> :
            (sessions.data ?? []).length === 0 ? <EmptyState title="No games played yet" body="Your scores and history will show up here after your first game." /> : (
              <Table head={['Game', 'When', 'Score', 'Time', 'Status']}>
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
  return <Badge tone={status === 'completed' ? 'ok' : status === 'in_progress' ? 'warn' : 'neutral'}>{status.replace('_', ' ')}</Badge>
}
