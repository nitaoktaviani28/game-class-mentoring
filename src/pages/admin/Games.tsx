import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, EmptyState, ErrorState, Field, Loading, PageHeader, Section, Table, Td } from '../../components/ui'
import { api } from '../../lib/api'
import { levelLabel, typeLabel } from '../../lib/format'
import { useAsync } from '../../lib/useAsync'

export default function AdminGames() {
  const { data, loading, error, reload } = useAsync(async () => {
    const [games, topics] = await Promise.all([api.listGames(), api.listTopics()])
    return { games, topics }
  }, [])
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [topicErr, setTopicErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function addTopic(e: FormEvent) {
    e.preventDefault()
    if (name.trim().length < 2) return setTopicErr('Masukkan nama topik')
    setBusy(true); setTopicErr('')
    try { await api.createTopic(name.trim(), desc.trim()); setName(''); setDesc(''); reload() }
    catch (err) { setTopicErr((err as Error).message) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Game & topik" subtitle="Kelola konten game. Perubahan langsung berlaku — tanpa build ulang."
        actions={<Link to="/admin/games/new" className="h-10 px-4 inline-flex items-center rounded-lg bg-brand-500 text-white text-sm font-medium hover:bg-brand-600">Game baru</Link>} />
      {loading ? <Loading /> : error || !data ? <ErrorState message={error ?? ''} onRetry={reload} /> : (
        <>
          <Section title="Game">
            {data.games.length === 0 ? <EmptyState title="Belum ada game" /> : (
              <Table head={['Judul', 'Topik', 'Tipe', 'Level', 'Durasi', 'Status', '']}>
                {data.games.map((g) => (
                  <tr key={g.id} className="hover:bg-canvas">
                    <Td className="font-medium">{g.title}</Td>
                    <Td>{g.topics?.name}</Td>
                    <Td className="text-ink-soft">{typeLabel(g.type)}</Td>
                    <Td>{levelLabel(g.difficulty)}</Td>
                    <Td>{g.duration_min} mnt</Td>
                    <Td>{g.status === 'available' ? <Badge tone="brand">Tersedia</Badge> : <Badge>Segera hadir</Badge>}</Td>
                    <Td><Link to={`/admin/games/${g.id}`} className="text-brand-600 hover:underline">Ubah</Link></Td>
                  </tr>
                ))}
              </Table>
            )}
          </Section>
          <Section title="Topik">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="card divide-y divide-line">
                {data.topics.map((t) => (
                  <div key={t.id} className="p-4"><div className="font-medium text-sm">{t.name}</div><div className="text-xs text-ink-mute">{t.description || t.slug}</div></div>
                ))}
              </div>
              <form onSubmit={addTopic} className="card p-4 space-y-3" noValidate>
                <div className="font-medium text-sm">Tambah topik</div>
                <Field label="Nama" error={topicErr}><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="mis. Dasar Kubernetes" /></Field>
                <Field label="Deskripsi"><input className="input" value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
                <Button type="submit" loading={busy} size="sm">Buat topik</Button>
              </form>
            </div>
          </Section>
        </>
      )}
    </>
  )
}
