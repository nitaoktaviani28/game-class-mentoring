import { useMemo, useState } from 'react'
import { EmptyState, ErrorState, Loading, PageHeader, Table, Td } from '../../components/ui'
import { api } from '../../lib/api'
import { diffLabel, fmtDuration } from '../../lib/format'
import { LEVELS, LEVEL_IDS } from '../../lib/levels'
import { useAsync } from '../../lib/useAsync'

export default function Leaderboard() {
  const { data, loading, error, reload } = useAsync(async () => {
    const [games, sessions] = await Promise.all([api.listGames(), api.allSessions()])
    return { games: games.filter((g) => g.status === 'available'), sessions }
  }, [])
  const [gameId, setGameId] = useState('')
  const [level, setLevel] = useState('all')
  const selected = gameId || data?.games[0]?.id

  const rows = useMemo(() => {
    if (!data || !selected) return []
    const best = new Map<string, (typeof data.sessions)[number]>()
    data.sessions.filter((s) => s.game_id === selected && s.status === 'completed' && (level === 'all' || s.difficulty === level)).forEach((s) => {
      const cur = best.get(s.user_id)
      if (!cur || s.score > cur.score || (s.score === cur.score && (s.duration_seconds ?? 1e9) < (cur.duration_seconds ?? 1e9))) best.set(s.user_id, s)
    })
    return [...best.values()].sort((a, b) => b.score - a.score || (a.duration_seconds ?? 1e9) - (b.duration_seconds ?? 1e9))
  }, [data, selected, level])

  return (
    <>
      <PageHeader title="Papan skor" subtitle="Hasil terbaik tiap peserta." />
      {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : !data?.games.length ? <EmptyState title="Belum ada game tersedia" /> : (
        <>
          <select className="input w-auto mb-4" value={selected} onChange={(e) => setGameId(e.target.value)} aria-label="Game">
            {data.games.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
          <select className="input w-auto mb-4 ml-2" value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Level">
            <option value="all">Semua level</option>
            {LEVEL_IDS.map((l) => <option key={l} value={l}>{LEVELS[l].label}</option>)}
          </select>
          {rows.length === 0 ? <EmptyState title="Belum ada permainan selesai" body="Skor muncul setelah peserta menyelesaikan game ini." /> : (
            <Table head={['Peringkat', 'Peserta', 'Skor', 'Durasi', 'Langkah', 'Level']}>
              {rows.map((s, i) => (
                <tr key={s.id}>
                  <Td className={`tabular-nums font-semibold ${i === 0 ? 'text-brand-600' : 'text-ink-mute'}`}>{i + 1}</Td>
                  <Td><span className="font-medium">{s.profiles?.full_name || s.profiles?.email}</span></Td>
                  <Td className="tabular-nums font-medium">{s.score}</Td>
                  <Td className="tabular-nums">{fmtDuration(s.duration_seconds)}</Td>
                  <Td className="tabular-nums">{s.moves ?? '–'}</Td>
                  <Td>{diffLabel(s.difficulty)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </>
      )}
    </>
  )
}
