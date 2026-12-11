import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Crumbs, ErrorState, Field, Loading, PageHeader } from '../../components/ui'
import { api } from '../../lib/api'
import type { Game, GameLevel, GameStatus, GameType, MemoryPair } from '../../lib/types'
import { useAsync } from '../../lib/useAsync'

const TYPES: [GameType, string][] = [
  ['memory_match', 'Memory Match'], ['whats_missing', "What's Missing?"], ['odd_one_out', 'Odd One Out'], ['bingo', 'Bingo'], ['scenario_cards', 'Scenario Cards'],
]
const PLAYABLE: GameType[] = ['memory_match', 'whats_missing']
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function GameEditor() {
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const nav = useNavigate()
  const { data, loading, error, reload } = useAsync(async () => {
    const [topics, games] = await Promise.all([api.listTopics(), api.listGames()])
    return { topics, game: isNew ? null : games.find((g) => g.id === id) ?? null }
  }, [id])

  const [f, setF] = useState({ title: '', description: '', topic_id: '', type: 'memory_match' as GameType, difficulty: 'Beginner' as GameLevel, duration_min: 5, status: 'coming_soon' as GameStatus })
  const [pairs, setPairs] = useState<MemoryPair[]>([])
  const [errs, setErrs] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!data) return
    const g = data.game
    if (g) { setF({ title: g.title, description: g.description, topic_id: g.topic_id, type: g.type, difficulty: g.difficulty, duration_min: g.duration_min, status: g.status }); setPairs(g.config.pairs ?? []) }
    else setF((p) => ({ ...p, topic_id: p.topic_id || data.topics[0]?.id || '' }))
  }, [data])

  if (loading) return <Loading />
  if (error || !data) return <ErrorState message={error ?? ''} onRetry={reload} />
  if (!isNew && !data.game) return <ErrorState message="Game not found" />

  const isMemory = f.type === 'memory_match'
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))
  const setPair = (i: number, k: 'term' | 'match', v: string) => setPairs(pairs.map((p, j) => (j === i ? { ...p, [k]: v } : p)))

  async function save(e: FormEvent) {
    e.preventDefault()
    const problems: string[] = []
    if (f.title.trim().length < 3) problems.push('Title must be at least 3 characters.')
    if (!f.topic_id) problems.push('Choose a topic (create one first on the Games page).')
    if (f.duration_min < 1 || f.duration_min > 120) problems.push('Duration must be between 1 and 120 minutes.')
    if (isMemory) {
      if (pairs.some((p) => !p.term.trim() || !p.match.trim())) problems.push('Every pair needs both a term and a meaning.')
      if (pairs.length < 4) problems.push('Memory Match needs at least 4 pairs.')
    }
    if (f.status === 'available' && !PLAYABLE.includes(f.type)) problems.push('This game type has no playable engine yet; keep it as Coming soon.')
    setErrs(problems)
    if (problems.length) return
    setSaving(true)
    try {
      const config = isMemory ? { pairs: pairs.map((p, i) => ({ id: p.id || `p${i + 1}`, term: p.term.trim(), match: p.match.trim() })) } : (data!.game?.config ?? {})
      const payload: Partial<Game> = { ...f, title: f.title.trim(), config, ...(isNew ? { slug: `${slugify(f.title)}-${Math.random().toString(36).slice(2, 6)}` } : { id }) }
      await api.saveGame(payload)
      nav('/admin/games')
    } catch (err) { setErrs([(err as Error).message]) } finally { setSaving(false) }
  }

  return (
    <>
      <Crumbs items={[{ label: 'Games', to: '/admin/games' }, { label: isNew ? 'New game' : 'Edit game' }]} />
      <PageHeader title={isNew ? 'New game' : 'Edit game'} />
      <form onSubmit={save} className="space-y-6 max-w-2xl" noValidate>
        <div className="card p-5 grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><Field label="Title"><input className="input" value={f.title} onChange={(e) => set('title', e.target.value)} /></Field></div>
          <div className="sm:col-span-2"><Field label="Description"><textarea className="input h-20 py-2" value={f.description} onChange={(e) => set('description', e.target.value)} /></Field></div>
          <Field label="Topic">
            <select className="input" value={f.topic_id} onChange={(e) => set('topic_id', e.target.value)}>{data.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          </Field>
          <Field label="Game type">
            <select className="input" value={f.type} disabled={!isNew} onChange={(e) => set('type', e.target.value as GameType)}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </Field>
          <Field label="Difficulty">
            <select className="input" value={f.difficulty} onChange={(e) => set('difficulty', e.target.value as GameLevel)}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select>
          </Field>
          <Field label="Estimated duration (min)"><input className="input" type="number" min={1} max={120} value={f.duration_min} onChange={(e) => set('duration_min', Number(e.target.value))} /></Field>
          <Field label="Status" hint={!PLAYABLE.includes(f.type) ? 'This game type has no playable engine yet.' : undefined}>
            <select className="input" value={f.status} onChange={(e) => set('status', e.target.value as GameStatus)}><option value="available">Available</option><option value="coming_soon">Coming soon</option></select>
          </Field>
        </div>

        {isMemory && (
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <div><div className="font-medium text-sm">Card pairs</div><div className="text-xs text-ink-mute">{pairs.length} pairs · difficulty levels use 4 / 6 / 8 of them</div></div>
              <Button type="button" variant="secondary" size="sm" onClick={() => setPairs([...pairs, { id: `p${Date.now()}`, term: '', match: '' }])}>Add pair</Button>
            </div>
            <div className="space-y-2">
              {pairs.map((p, i) => (
                <div key={p.id} className="flex gap-2 items-center">
                  <input className="input" placeholder="Term" aria-label={`Term ${i + 1}`} value={p.term} onChange={(e) => setPair(i, 'term', e.target.value)} />
                  <span className="text-ink-mute">↔</span>
                  <input className="input" placeholder="Meaning" aria-label={`Meaning ${i + 1}`} value={p.match} onChange={(e) => setPair(i, 'match', e.target.value)} />
                  <button type="button" className="h-10 w-10 shrink-0 rounded-lg text-ink-mute hover:bg-black/5 hover:text-bad-700" aria-label={`Remove pair ${i + 1}`} onClick={() => setPairs(pairs.filter((_, j) => j !== i))}>✕</button>
                </div>
              ))}
            </div>
          </div>
        )}
        {!isMemory && <p className="text-sm text-ink-soft card p-4">{f.type === 'whats_missing' ? 'Rounds for this game come with the seed data. An in-app round editor is not available yet.' : 'Content editing for this game type will be added with its engine. You can still create the game and keep it as Coming soon.'}</p>}

        {errs.length > 0 && <ul className="text-sm text-bad-700 space-y-1" role="alert">{errs.map((x) => <li key={x}>{x}</li>)}</ul>}
        <div className="flex gap-2"><Button type="submit" loading={saving}>{isNew ? 'Create game' : 'Save changes'}</Button><Button type="button" variant="ghost" onClick={() => nav('/admin/games')}>Cancel</Button></div>
      </form>
    </>
  )
}
