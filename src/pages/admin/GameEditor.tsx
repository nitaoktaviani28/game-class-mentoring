import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Crumbs, ErrorState, Field, Loading, PageHeader } from '../../components/ui'
import { api } from '../../lib/api'
import { LEVELS, LEVEL_IDS } from '../../lib/levels'
import type { Game, GameLevel, GameStatus, GameType, MemoryDifficulty, MemoryPair } from '../../lib/types'
import { useAsync } from '../../lib/useAsync'

const TYPES: [GameType, string][] = [
  ['memory_match', 'Kartu Pasangan'], ['whats_missing', 'Apa yang Hilang?'], ['odd_one_out', 'Cari yang Beda'], ['bingo', 'Bingo'], ['scenario_cards', 'Kartu Skenario'], ['cluster_builder', 'Cluster Builder'], ['yaml_builder', 'YAML Builder'], ['traffic_router', 'Traffic Router (Ingress)'], ['deploy_commander', 'Deploy Commander'],
]
type Pools = Record<MemoryDifficulty, MemoryPair[]>
const readPools = (c: Game['config']): Pools => ({ sesi1: c.levels?.sesi1?.pairs ?? [], sesi2: c.levels?.sesi2?.pairs ?? [] })
const PLAYABLE: GameType[] = ['memory_match', 'whats_missing', 'bingo', 'scenario_cards', 'cluster_builder', 'yaml_builder', 'traffic_router', 'deploy_commander']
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
  const [pools, setPools] = useState<Pools>({ sesi1: [], sesi2: [] })
  const [errs, setErrs] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!data) return
    const g = data.game
    if (g) { setF({ title: g.title, description: g.description, topic_id: g.topic_id, type: g.type, difficulty: g.difficulty, duration_min: g.duration_min, status: g.status }); setPools(readPools(g.config)) }
    else setF((p) => ({ ...p, topic_id: p.topic_id || data.topics[0]?.id || '' }))
  }, [data])

  if (loading) return <Loading />
  if (error || !data) return <ErrorState message={error ?? ''} onRetry={reload} />
  if (!isNew && !data.game) return <ErrorState message="Game tidak ditemukan" />

  const isMemory = f.type === 'memory_match'
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))
  const setPair = (l: MemoryDifficulty, i: number, k: 'term' | 'match', v: string) => setPools({ ...pools, [l]: pools[l].map((p, j) => (j === i ? { ...p, [k]: v } : p)) })

  async function save(e: FormEvent) {
    e.preventDefault()
    const problems: string[] = []
    if (f.title.trim().length < 3) problems.push('Judul minimal 3 karakter.')
    if (!f.topic_id) problems.push('Pilih topik (buat dulu di halaman Game).')
    if (f.duration_min < 1 || f.duration_min > 120) problems.push('Durasi harus antara 1 dan 120 menit.')
    if (isMemory) {
      LEVEL_IDS.forEach((l) => {
        if (pools[l].some((p) => !p.term.trim() || !p.match.trim())) problems.push(`${LEVELS[l].short}: setiap pasangan harus punya istilah dan arti.`)
        if (pools[l].length < 4) problems.push(`${LEVELS[l].short}: butuh minimal 4 pasangan.`)
      })
    }
    if (f.status === 'available' && !PLAYABLE.includes(f.type)) problems.push('Tipe game ini belum bisa dimainkan; biarkan berstatus Segera hadir.')
    setErrs(problems)
    if (problems.length) return
    setSaving(true)
    try {
      const clean = (l: MemoryDifficulty) => ({ pairs: pools[l].map((p, i) => ({ id: p.id || `${l}-${i + 1}`, term: p.term.trim(), match: p.match.trim() })) })
      const config = isMemory ? { levels: { sesi1: clean('sesi1'), sesi2: clean('sesi2') } } : (data!.game?.config ?? {})
      const payload: Partial<Game> = { ...f, title: f.title.trim(), config, ...(isNew ? { slug: `${slugify(f.title)}-${Math.random().toString(36).slice(2, 6)}` } : { id }) }
      await api.saveGame(payload)
      nav('/admin/games')
    } catch (err) { setErrs([(err as Error).message]) } finally { setSaving(false) }
  }

  return (
    <>
      <Crumbs items={[{ label: 'Game', to: '/admin/games' }, { label: isNew ? 'Game baru' : 'Ubah game' }]} />
      <PageHeader title={isNew ? 'Game baru' : 'Ubah game'} />
      <form onSubmit={save} className="space-y-6 max-w-2xl" noValidate>
        <div className="card p-5 grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><Field label="Judul"><input className="input" value={f.title} onChange={(e) => set('title', e.target.value)} /></Field></div>
          <div className="sm:col-span-2"><Field label="Deskripsi"><textarea className="input h-20 py-2" value={f.description} onChange={(e) => set('description', e.target.value)} /></Field></div>
          <Field label="Topik">
            <select className="input" value={f.topic_id} onChange={(e) => set('topic_id', e.target.value)}>{data.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          </Field>
          <Field label="Tipe game">
            <select className="input" value={f.type} disabled={!isNew} onChange={(e) => set('type', e.target.value as GameType)}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </Field>
          <Field label="Tingkat kesulitan">
            <select className="input" value={f.difficulty} onChange={(e) => set('difficulty', e.target.value as GameLevel)}><option value="Beginner">Pemula</option><option value="Intermediate">Menengah</option><option value="Advanced">Lanjutan</option></select>
          </Field>
          <Field label="Perkiraan durasi (menit)"><input className="input" type="number" min={1} max={120} value={f.duration_min} onChange={(e) => set('duration_min', Number(e.target.value))} /></Field>
          <Field label="Status" hint={!PLAYABLE.includes(f.type) ? 'Tipe game ini belum bisa dimainkan.' : undefined}>
            <select className="input" value={f.status} onChange={(e) => set('status', e.target.value as GameStatus)}><option value="available">Tersedia</option><option value="coming_soon">Segera hadir</option></select>
          </Field>
        </div>

        {isMemory && LEVEL_IDS.map((l) => (
          <div key={l} className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <div><div className="font-medium text-sm">Pasangan kartu</div><div className="text-xs text-ink-mute">{pools[l].length} pasang · {LEVELS[l].topics}</div></div>
              <Button type="button" variant="secondary" size="sm" onClick={() => setPools({ ...pools, [l]: [...pools[l], { id: `${l}-${Date.now()}`, term: '', match: '' }] })}>Tambah pasangan</Button>
            </div>
            <div className="space-y-2">
              {pools[l].map((p, i) => (
                <div key={p.id} className="flex gap-2 items-center">
                  <input className="input" placeholder="Istilah" aria-label={`Istilah ${i + 1}`} value={p.term} onChange={(e) => setPair(l, i, 'term', e.target.value)} />
                  <span className="text-ink-mute">↔</span>
                  <input className="input" placeholder="Arti" aria-label={`Arti ${i + 1}`} value={p.match} onChange={(e) => setPair(l, i, 'match', e.target.value)} />
                  <button type="button" className="h-10 w-10 shrink-0 rounded-lg text-ink-mute hover:bg-black/5 hover:text-bad-700" aria-label={`Hapus pasangan ${i + 1}`} onClick={() => setPools({ ...pools, [l]: pools[l].filter((_, j) => j !== i) })}>✕</button>
                </div>
              ))}
            </div>
          </div>
        ))}
        {!isMemory && <p className="text-sm text-ink-soft card p-4">{f.type === 'cluster_builder' || f.type === 'yaml_builder' ? `Konten ${f.type === 'cluster_builder' ? 'Cluster Builder' : 'YAML Builder'} sudah built-in. Langsung set Tersedia untuk mengaktifkan.` : f.type === 'whats_missing' || f.type === 'bingo' || f.type === 'scenario_cards' ? 'Konten game ini berasal dari data bawaan. Editor konten di dalam aplikasi belum tersedia.' : 'Editor konten untuk tipe game ini akan ditambahkan bersama game-nya. Kamu tetap bisa membuat game dan membiarkannya berstatus Segera hadir.'}</p>}

        {errs.length > 0 && <ul className="text-sm text-bad-700 space-y-1" role="alert">{errs.map((x) => <li key={x}>{x}</li>)}</ul>}
        <div className="flex gap-2"><Button type="submit" loading={saving}>{isNew ? 'Buat game' : 'Simpan perubahan'}</Button><Button type="button" variant="ghost" onClick={() => nav('/admin/games')}>Batal</Button></div>
      </form>
    </>
  )
}
