import { Link, useParams } from 'react-router-dom'
import { Badge, Crumbs, EmptyState, ErrorState, Loading, PageHeader, Stat, Table, Td } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { diffLabel, fmtDate, fmtDuration } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { StatusBadge } from './Home'

export default function Results() {
  const { profile } = useAuth()
  const { data, loading, error, reload } = useAsync(() => api.mySessions(profile!.id), [profile?.id])
  return (
    <>
      <PageHeader title="Hasil saya" subtitle="Semua game yang pernah kamu mainkan, terbaru di atas." />
      {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> :
        !data?.length ? <EmptyState title="Belum ada apa-apa" body="Mainkan sebuah game dan hasilmu akan muncul di sini." action={<Link to="/games" className="text-brand-600 underline text-sm">Lihat game</Link>} /> : (
          <Table head={['Game', 'Mulai', 'Level', 'Skor', 'Durasi', 'Langkah', 'Benar / Salah', 'Status']}>
            {data.map((s) => (
              <tr key={s.id} className="hover:bg-canvas">
                <Td><Link to={`/results/${s.id}`} className="font-medium hover:text-brand-600">{s.games?.title}</Link></Td>
                <Td>{fmtDate(s.started_at)}</Td>
                <Td>{diffLabel(s.difficulty)}</Td>
                <Td className="tabular-nums font-medium">{s.score}</Td>
                <Td className="tabular-nums">{fmtDuration(s.duration_seconds)}</Td>
                <Td className="tabular-nums">{s.moves ?? '–'}</Td>
                <Td className="tabular-nums">{s.correct_count} / {s.incorrect_count}</Td>
                <Td><StatusBadge status={s.status} /></Td>
              </tr>
            ))}
          </Table>
        )}
    </>
  )
}

/** Shared by participants (own sessions) and admins (any session). RLS decides what is visible. */
export function SessionDetail({ backTo }: { backTo: string }) {
  const { id } = useParams()
  const s = useAsync(() => api.getSession(id!), [id])
  const a = useAsync(() => api.sessionAnswers(id!), [id])
  if (s.loading) return <Loading />
  if (s.error) return <ErrorState message={s.error} onRetry={s.reload} />
  if (!s.data) return <EmptyState title="Hasil tidak ditemukan" body="Hasil ini mungkin tidak ada, atau kamu tidak punya akses." action={<Link to={backTo} className="text-brand-600 underline text-sm">Kembali</Link>} />
  const x = s.data
  return (
    <>
      <Crumbs items={[{ label: backTo.startsWith('/admin') ? 'Sesi' : 'Hasil saya', to: backTo }, { label: x.games?.title ?? 'Session' }]} />
      <PageHeader title={x.games?.title ?? 'Sesi game'} subtitle={`${x.profiles?.full_name || x.profiles?.email || ''} · ${fmtDate(x.started_at)}`.replace(/^ · /, '')} actions={<StatusBadge status={x.status} />} />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-8">
        <Stat label="Skor" value={x.score} />
        <Stat label="Durasi" value={fmtDuration(x.duration_seconds)} />
        <Stat label="Langkah" value={x.moves ?? '–'} />
        <Stat label="Benar" value={x.correct_count} />
        <Stat label="Salah" value={x.incorrect_count} />
      </div>
      <h2 className="text-base font-semibold mb-3">Percobaan</h2>
      {a.loading ? <Loading /> : a.error ? <ErrorState message={a.error} onRetry={a.reload} /> :
        !a.data?.length ? <EmptyState title="Belum ada percobaan tercatat" body="Percobaan disimpan saat game selesai." /> : (
          'given' in a.data[0].answer ? (
            <Table head={['#', 'Soal', 'Jawaban pemain', 'Jawaban benar', 'Waktu', 'Poin', 'Hasil']}>
              {a.data.map((r, i) => (
                <tr key={r.id}>
                  <Td className="text-ink-mute tabular-nums">{i + 1}</Td>
                  <Td>{String(r.answer.prompt)}</Td>
                  <Td>{(r.answer.given as string[]).join(', ')}</Td>
                  <Td>{(r.answer.expected as string[]).join(', ')}</Td>
                  <Td className="tabular-nums">{String(r.answer.seconds)}s</Td>
                  <Td className="tabular-nums">{String(r.answer.points)}</Td>
                  <Td><Badge tone={r.is_correct ? 'ok' : 'bad'}>{r.is_correct ? 'Benar' : 'Salah'}</Badge></Td>
                </tr>
              ))}
            </Table>
          ) : (
            <Table head={['#', 'Kartu dibalik', 'Hasil']}>
              {a.data.map((r, i) => (
                <tr key={r.id}>
                  <Td className="text-ink-mute tabular-nums">{i + 1}</Td>
                  <Td>{String(r.answer.a)} <span className="text-ink-mute">+</span> {String(r.answer.b)}</Td>
                  <Td><Badge tone={r.is_correct ? 'ok' : 'bad'}>{r.is_correct ? 'Cocok' : 'Salah'}</Badge></Td>
                </tr>
              ))}
            </Table>
          )
        )}
    </>
  )
}
