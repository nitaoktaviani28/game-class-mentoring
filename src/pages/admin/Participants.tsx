import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, EmptyState, ErrorState, Loading, PageHeader, Table, Td } from '../../components/ui'
import { api } from '../../lib/api'
import { avg, fmtDate } from '../../lib/format'
import { useAsync } from '../../lib/useAsync'

export default function Participants() {
  const { data, loading, error, reload } = useAsync(async () => {
    const [profiles, sessions] = await Promise.all([api.listProfiles(), api.allSessions()])
    return { profiles, sessions }
  }, [])
  const [q, setQ] = useState('')

  const rows = useMemo(() => {
    if (!data) return []
    return data.profiles
      .filter((p) => `${p.full_name} ${p.email}`.toLowerCase().includes(q.toLowerCase()))
      .map((p) => {
        const ss = data.sessions.filter((s) => s.user_id === p.id)
        const done = ss.filter((s) => s.status === 'completed')
        return { p, plays: ss.length, avg: avg(done.map((s) => s.score)), best: done.length ? Math.max(...done.map((s) => s.score)) : null, last: ss[0]?.started_at }
      })
  }, [data, q])

  return (
    <>
      <PageHeader title="Participants" subtitle="Everyone registered on the platform." />
      <input className="input max-w-xs mb-4" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search participants" />
      {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> :
        rows.length === 0 ? <EmptyState title={q ? 'No matches' : 'No participants yet'} body={q ? 'Try a different search.' : 'Participants appear after they register.'} /> : (
          <Table head={['Name', 'Email', 'Role', 'Sessions', 'Avg score', 'Best', 'Last played', 'Joined']}>
            {rows.map(({ p, plays, avg: a, best, last }) => (
              <tr key={p.id}>
                <Td className="font-medium">{p.full_name || '–'}</Td>
                <Td className="text-ink-soft">{p.email}</Td>
                <Td>{p.role === 'admin' ? <Badge tone="grape">Instructor</Badge> : <Badge>Participant</Badge>}</Td>
                <Td className="tabular-nums">{plays > 0 ? <Link className="text-brand-600 hover:underline" to={`/admin/sessions?user=${p.id}`}>{plays}</Link> : 0}</Td>
                <Td className="tabular-nums">{best == null ? '–' : a}</Td>
                <Td className="tabular-nums">{best ?? '–'}</Td>
                <Td>{fmtDate(last)}</Td>
                <Td>{fmtDate(p.created_at)}</Td>
              </tr>
            ))}
          </Table>
        )}
    </>
  )
}
