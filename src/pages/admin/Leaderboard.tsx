import { useMemo, useState } from 'react'
import { EmptyState, ErrorState, Loading, PageHeader, Table, Td } from '../../components/ui'
import { api } from '../../lib/api'
import { fmtDuration } from '../../lib/format'
import { useAsync } from '../../lib/useAsync'

export default function Leaderboard() {
  const { data, loading, error, reload } = useAsync(async () => {
    const [games, sessions] = await Promise.all([api.listGames(), api.allSessions()])
    return { games: games.filter((g) => g.status === 'available'), sessions }
  }, [])
  const [gameId, setGameId] = useState('')
  const selected = gameId || data?.games[0]?.id

  const rows = useMemo(() => {
    if (!data || !selected) return []
    const best = new Map<string, (typeof data.sessions)[number]>()
    data.sessions.filter((s) => s.game_id === selected && s.status === 'completed').forEach((s) => {
      const cur = best.get(s.user_id)
      if (!cur || s.score > cur.score || (s.score === cur.score && (s.duration_seconds ?? 1e9) < (cur.duration_seconds ?? 1e9))) best.set(s.user_id, s)
    })
    return [...best.values()].sort((a, b) => b.score - a.score || (a.duration_seconds ?? 1e9) - (b.duration_seconds ?? 1e9))
  }, [data, selected])

  return (
    <>
      <PageHeader title="Leaderboard" subtitle="Each participant's best completed run." />
      {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : !data?.games.length ? <EmptyState title="No available games" /> : (
        <>
          <select className="input w-auto mb-4" value={selected} onChange={(e) => setGameId(e.target.value)} aria-label="Game">
            {data.games.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
          {rows.length === 0 ? <EmptyState title="No completed runs yet" body="Scores appear after participants finish this game." /> : (
            <Table head={['Rank', 'Participant', 'Score', 'Time', 'Moves', 'Level']}>
              {rows.map((s, i) => (
                <tr key={s.id}>
                  <Td className={`tabular-nums font-semibold ${i === 0 ? 'text-brand-600' : 'text-ink-mute'}`}>{i + 1}</Td>
                  <Td><span className="font-medium">{s.profiles?.full_name || s.profiles?.email}</span></Td>
                  <Td className="tabular-nums font-medium">{s.score}</Td>
                  <Td className="tabular-nums">{fmtDuration(s.duration_seconds)}</Td>
                  <Td className="tabular-nums">{s.moves ?? '–'}</Td>
                  <Td className="capitalize">{s.difficulty ?? '–'}</Td>
                </tr>
              ))}
            </Table>
          )}
        </>
      )}
    </>
  )
}
