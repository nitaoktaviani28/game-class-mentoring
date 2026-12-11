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
      <PageHeader title="Peserta" subtitle="Semua yang terdaftar di platform." />
      <input className="input max-w-xs mb-4" placeholder="Cari nama atau email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari peserta" />
      {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> :
        rows.length === 0 ? <EmptyState title={q ? 'Tidak ada hasil' : 'Belum ada peserta'} body={q ? 'Coba kata kunci lain.' : 'Peserta muncul setelah mereka mendaftar.'} /> : (
          <Table head={['Nama', 'Email', 'Peran', 'Sesi', 'Rata-rata', 'Terbaik', 'Terakhir main', 'Bergabung']}>
            {rows.map(({ p, plays, avg: a, best, last }) => (
              <tr key={p.id}>
                <Td className="font-medium">{p.full_name || '–'}</Td>
                <Td className="text-ink-soft">{p.email}</Td>
                <Td>{p.role === 'admin' ? <Badge tone="grape">Instruktur</Badge> : <Badge>Peserta</Badge>}</Td>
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
