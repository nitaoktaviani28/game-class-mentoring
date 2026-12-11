import { Link, useSearchParams } from 'react-router-dom'
import { EmptyState, ErrorState, Loading, PageHeader, Table, Td } from '../../components/ui'
import { api } from '../../lib/api'
import { fmtDate, fmtDuration } from '../../lib/format'
import { useAsync } from '../../lib/useAsync'
import { StatusBadge } from '../Home'

export default function Sessions() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? 'all'
  const user = params.get('user')
  const { data, loading, error, reload } = useAsync(() => api.allSessions(), [], 5000)
  const rows = (data ?? []).filter((s) => (status === 'all' || s.status === status) && (!user || s.user_id === user))

  return (
    <>
      <PageHeader title="Game sessions" subtitle="Live: updates every 5 seconds. Review individual attempts."
        actions={<button className="text-sm text-ink-soft hover:text-ink" onClick={reload}>Refresh</button>} />
      <div className="flex gap-2 mb-4 flex-wrap items-center">
        <select className="input w-auto" value={status} aria-label="Filter by status" onChange={(e) => { const n = new URLSearchParams(params); n.set('status', e.target.value); setParams(n) }}>
          <option value="all">All statuses</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="abandoned">Abandoned</option>
        </select>
        {user && <button className="text-sm text-brand-600 hover:underline" onClick={() => { const n = new URLSearchParams(params); n.delete('user'); setParams(n) }}>Clear participant filter</button>}
      </div>
      {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> :
        rows.length === 0 ? <EmptyState title="No sessions found" body="Adjust the filters, or wait for participants to play." /> : (
          <Table head={['Participant', 'Game', 'Level', 'Started', 'Score', 'Time', 'Moves', 'Correct / Missed', 'Status', '']}>
            {rows.map((s) => (
              <tr key={s.id} className="hover:bg-canvas">
                <Td><div className="font-medium">{s.profiles?.full_name || '–'}</div><div className="text-xs text-ink-mute">{s.profiles?.email}</div></Td>
                <Td>{s.games?.title}</Td>
                <Td className="capitalize">{s.difficulty ?? '–'}</Td>
                <Td>{fmtDate(s.started_at)}</Td>
                <Td className="tabular-nums font-medium">{s.score}</Td>
                <Td className="tabular-nums">{fmtDuration(s.duration_seconds)}</Td>
                <Td className="tabular-nums">{s.moves ?? '–'}</Td>
                <Td className="tabular-nums">{s.correct_count} / {s.incorrect_count}</Td>
                <Td><StatusBadge status={s.status} /></Td>
                <Td><Link to={`/admin/sessions/${s.id}`} className="text-brand-600 hover:underline">Review</Link></Td>
              </tr>
            ))}
          </Table>
        )}
    </>
  )
}
