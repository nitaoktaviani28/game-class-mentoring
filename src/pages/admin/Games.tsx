import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, EmptyState, ErrorState, Field, Loading, PageHeader, Section, Table, Td } from '../../components/ui'
import { api } from '../../lib/api'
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
    if (name.trim().length < 2) return setTopicErr('Enter a topic name')
    setBusy(true); setTopicErr('')
    try { await api.createTopic(name.trim(), desc.trim()); setName(''); setDesc(''); reload() }
    catch (err) { setTopicErr((err as Error).message) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Games & topics" subtitle="Manage game content. Changes apply immediately — no rebuild needed."
        actions={<Link to="/admin/games/new" className="h-10 px-4 inline-flex items-center rounded-lg bg-brand-500 text-white text-sm font-medium hover:bg-brand-600">New game</Link>} />
      {loading ? <Loading /> : error || !data ? <ErrorState message={error ?? ''} onRetry={reload} /> : (
        <>
          <Section title="Games">
            {data.games.length === 0 ? <EmptyState title="No games" /> : (
              <Table head={['Title', 'Topic', 'Type', 'Level', 'Duration', 'Status', '']}>
                {data.games.map((g) => (
                  <tr key={g.id} className="hover:bg-canvas">
                    <Td className="font-medium">{g.title}</Td>
                    <Td>{g.topics?.name}</Td>
                    <Td className="text-ink-soft">{g.type.replace('_', ' ')}</Td>
                    <Td>{g.difficulty}</Td>
                    <Td>{g.duration_min} min</Td>
                    <Td>{g.status === 'available' ? <Badge tone="brand">Available</Badge> : <Badge>Coming soon</Badge>}</Td>
                    <Td><Link to={`/admin/games/${g.id}`} className="text-brand-600 hover:underline">Edit</Link></Td>
                  </tr>
                ))}
              </Table>
            )}
          </Section>
          <Section title="Topics">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="card divide-y divide-line">
                {data.topics.map((t) => (
                  <div key={t.id} className="p-4"><div className="font-medium text-sm">{t.name}</div><div className="text-xs text-ink-mute">{t.description || t.slug}</div></div>
                ))}
              </div>
              <form onSubmit={addTopic} className="card p-4 space-y-3" noValidate>
                <div className="font-medium text-sm">Add a topic</div>
                <Field label="Name" error={topicErr}><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Kubernetes Basics" /></Field>
                <Field label="Description"><input className="input" value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
                <Button type="submit" loading={busy} size="sm">Create topic</Button>
              </form>
            </div>
          </Section>
        </>
      )}
    </>
  )
}
