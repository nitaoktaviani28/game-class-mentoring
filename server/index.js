import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import express from 'express'
import jwt from 'jsonwebtoken'
import mysql from 'mysql2/promise'
import { CONTENT_VERSION, GAMES, TOPIC, WHATS_MISSING } from './seeds.js'

const { DB_HOST = 'mysql', DB_USER = 'playground', DB_PASSWORD, DB_NAME = 'playground', JWT_SECRET, ADMIN_EMAIL = '', PORT = 3001 } = process.env
if (!JWT_SECRET || !DB_PASSWORD) { console.error('JWT_SECRET and DB_PASSWORD are required'); process.exit(1) }

const pool = mysql.createPool({
  host: DB_HOST, user: DB_USER, password: DB_PASSWORD, database: DB_NAME, timezone: 'Z', connectionLimit: 10,
  allowPublicKeyRetrieval: true, // safe: DB is reachable only on the private compose network
})
const q = async (sql, params = []) => (await pool.query(sql, params))[0]
const app = express()

// Applies the bundled Indonesian content once per CONTENT_VERSION (works on fresh and existing databases).
// Note: this replaces the seeded questions and the titles/descriptions/pairs of the seeded games.
async function syncContent() {
  await q('CREATE TABLE IF NOT EXISTS app_meta (k VARCHAR(50) PRIMARY KEY, v VARCHAR(50) NOT NULL)')
  const [row] = await q("SELECT v FROM app_meta WHERE k = 'content_version'")
  if (row && Number(row.v) >= CONTENT_VERSION) return
  const cols = await q("SHOW COLUMNS FROM questions LIKE 'level'")
  if (!cols.length) await q("ALTER TABLE questions ADD COLUMN level VARCHAR(20) NOT NULL DEFAULT 'sesi1'")
  await q('UPDATE topics SET name = ?, description = ? WHERE slug = ?', [TOPIC.name, TOPIC.description, TOPIC.slug])
  for (const [slug, g] of Object.entries(GAMES)) {
    await q('UPDATE games SET title = ?, description = ? WHERE slug = ?', [g.title, g.description, slug])
    if (g.config) await q('UPDATE games SET config = ? WHERE slug = ?', [JSON.stringify(g.config), slug])
  }
  const [mg] = await q("SELECT id FROM games WHERE slug = 'whats-missing'")
  if (mg) {
    await q('DELETE FROM questions WHERE game_id = ?', [mg.id])
    for (const [level, rounds] of Object.entries(WHATS_MISSING))
      for (const [i, r] of rounds.entries())
        await q('INSERT INTO questions (id, game_id, prompt, options, correct_index, explanation, sort_order, level) VALUES (?,?,?,?,0,?,?,?)',
          [crypto.randomUUID(), mg.id, r.prompt, JSON.stringify({ sequence: r.sequence, answers: r.answers, choices: r.choices }), r.explanation, i, level])
    await q("UPDATE games SET status = 'available' WHERE id = ?", [mg.id])
  }
  await q("INSERT INTO app_meta (k, v) VALUES ('content_version', ?) ON DUPLICATE KEY UPDATE v = VALUES(v)", [String(CONTENT_VERSION)])
  console.log('Content synced to version', CONTENT_VERSION)
}
app.use(express.json({ limit: '1mb' }))

const wrap = (fn) => (req, res) => fn(req, res).catch((e) => { console.error(e); res.status(500).json({ error: 'Terjadi kesalahan pada server' }) })
const publicProfile = ({ password_hash, ...p }) => p

// ---------- auth ----------
async function auth(req, res, next) {
  try {
    const h = req.headers.authorization ?? ''
    const { sub } = jwt.verify(h.replace(/^Bearer /, ''), JWT_SECRET)
    const [u] = await q('SELECT * FROM profiles WHERE id = ?', [sub])   // role is read fresh on every request
    if (!u) return res.status(401).json({ error: 'Tidak diizinkan' })
    req.user = u
    next()
  } catch { res.status(401).json({ error: 'Tidak diizinkan' }) }
}
const admin = (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Khusus admin' }))
const sign = (u) => jwt.sign({ sub: u.id }, JWT_SECRET, { expiresIn: '7d' })

app.post('/api/auth/register', wrap(async (req, res) => {
  const { full_name = '', email = '', password = '' } = req.body
  const mail = String(email).trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return res.status(400).json({ error: 'Masukkan alamat email yang valid' })
  if (String(password).length < 6) return res.status(400).json({ error: 'Kata sandi minimal 6 karakter' })
  if ((await q('SELECT id FROM profiles WHERE email = ?', [mail])).length) return res.status(409).json({ error: 'Email sudah terdaftar' })
  const role = ADMIN_EMAIL && mail === ADMIN_EMAIL.trim().toLowerCase() ? 'admin' : 'participant'
  const id = crypto.randomUUID()
  await q('INSERT INTO profiles (id, full_name, email, password_hash, role) VALUES (?,?,?,?,?)', [id, String(full_name).trim().slice(0, 120), mail, await bcrypt.hash(String(password), 10), role])
  const [u] = await q('SELECT * FROM profiles WHERE id = ?', [id])
  res.json({ token: sign(u), profile: publicProfile(u) })
}))

app.post('/api/auth/login', wrap(async (req, res) => {
  const [u] = await q('SELECT * FROM profiles WHERE email = ?', [String(req.body.email ?? '').trim().toLowerCase()])
  if (!u || !(await bcrypt.compare(String(req.body.password ?? ''), u.password_hash))) return res.status(401).json({ error: 'Email atau kata sandi salah' })
  res.json({ token: sign(u), profile: publicProfile(u) })
}))

app.get('/api/me', auth, (req, res) => res.json(publicProfile(req.user)))

// ---------- topics & games ----------
const slugify = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const gameRow = (g) => { const { t_name, t_slug, ...r } = g; return { ...r, topics: { name: t_name, slug: t_slug } } }
const GAME_SQL = 'SELECT g.*, t.name AS t_name, t.slug AS t_slug FROM games g JOIN topics t ON t.id = g.topic_id'

app.get('/api/topics', auth, wrap(async (_req, res) => res.json(await q('SELECT * FROM topics ORDER BY name'))))
app.post('/api/topics', auth, admin, wrap(async (req, res) => {
  const name = String(req.body.name ?? '').trim()
  if (name.length < 2) return res.status(400).json({ error: 'Nama topik wajib diisi' })
  const id = crypto.randomUUID()
  try { await q('INSERT INTO topics (id, slug, name, description) VALUES (?,?,?,?)', [id, slugify(name), name, String(req.body.description ?? '')]) }
  catch { return res.status(409).json({ error: 'Topik dengan nama itu sudah ada' }) }
  res.json((await q('SELECT * FROM topics WHERE id = ?', [id]))[0])
}))

app.get('/api/games', auth, wrap(async (_req, res) => res.json((await q(`${GAME_SQL} ORDER BY g.sort_order`)).map(gameRow))))
app.get('/api/games/:slug', auth, wrap(async (req, res) => {
  const [g] = await q(`${GAME_SQL} WHERE g.slug = ?`, [req.params.slug])
  res.json(g ? gameRow(g) : null)
}))

function validGame(b) {
  const types = ['memory_match', 'whats_missing', 'odd_one_out', 'bingo', 'scenario_cards']
  if (String(b.title ?? '').trim().length < 3) return 'Judul minimal 3 karakter'
  if (!types.includes(b.type)) return 'Tipe game tidak valid'
  if (!['Beginner', 'Intermediate', 'Advanced'].includes(b.difficulty)) return 'Tingkat kesulitan tidak valid'
  if (!['available', 'coming_soon'].includes(b.status)) return 'Status tidak valid'
  if (b.status === 'available' && !['memory_match', 'whats_missing'].includes(b.type)) return 'Tipe game ini belum bisa dimainkan'
  if (b.type === 'memory_match' && !['sesi1', 'sesi2'].every((l) => (b.config?.levels?.[l]?.pairs?.length ?? 0) >= 4)) return 'Kartu Pasangan butuh minimal 4 pasangan di tiap sesi'
  return null
}
app.post('/api/games', auth, admin, wrap(async (req, res) => {
  const b = req.body, err = validGame(b)
  if (err) return res.status(400).json({ error: err })
  const id = crypto.randomUUID()
  await q('INSERT INTO games (id, topic_id, slug, title, description, type, difficulty, duration_min, status, config, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?, (SELECT COALESCE(MAX(sort_order),0)+1 FROM games g2))',
    [id, b.topic_id, b.slug || `${slugify(b.title)}-${id.slice(0, 4)}`, b.title.trim(), b.description ?? '', b.type, b.difficulty, Number(b.duration_min) || 5, b.status, JSON.stringify(b.config ?? {})])
  res.json(gameRow((await q(`${GAME_SQL} WHERE g.id = ?`, [id]))[0]))
}))
app.put('/api/games/:id', auth, admin, wrap(async (req, res) => {
  const b = req.body, err = validGame(b)
  if (err) return res.status(400).json({ error: err })
  await q('UPDATE games SET topic_id=?, title=?, description=?, type=?, difficulty=?, duration_min=?, status=?, config=? WHERE id=?',
    [b.topic_id, b.title.trim(), b.description ?? '', b.type, b.difficulty, Number(b.duration_min) || 5, b.status, JSON.stringify(b.config ?? {}), req.params.id])
  res.json(gameRow((await q(`${GAME_SQL} WHERE g.id = ?`, [req.params.id]))[0]))
}))

// ---------- sessions ----------
const SESSION_SQL = `SELECT s.*, g.title AS g_title, g.type AS g_type, p.full_name AS p_name, p.email AS p_email, t.name AS t_name
  FROM game_sessions s JOIN games g ON g.id = s.game_id JOIN profiles p ON p.id = s.user_id JOIN topics t ON t.id = s.topic_id`
const sessionRow = ({ g_title, g_type, p_name, p_email, t_name, ...s }) => ({
  ...s, games: { title: g_title, type: g_type }, profiles: { full_name: p_name, email: p_email }, topics: { name: t_name },
})

app.get('/api/sessions/mine', auth, wrap(async (req, res) =>
  res.json((await q(`${SESSION_SQL} WHERE s.user_id = ? ORDER BY s.started_at DESC LIMIT 200`, [req.user.id])).map(sessionRow))))
app.get('/api/sessions', auth, admin, wrap(async (_req, res) =>
  res.json((await q(`${SESSION_SQL} ORDER BY s.started_at DESC LIMIT 1000`)).map(sessionRow))))

// A participant may only read their own session; admins may read any.
async function loadSession(req, res) {
  const [s] = await q(`${SESSION_SQL} WHERE s.id = ?`, [req.params.id])
  if (!s || (s.user_id !== req.user.id && req.user.role !== 'admin')) { res.json(null); return null }
  return s
}
app.get('/api/sessions/:id', auth, wrap(async (req, res) => { const s = await loadSession(req, res); if (s) res.json(sessionRow(s)) }))
app.get('/api/sessions/:id/answers', auth, wrap(async (req, res) => {
  const [s] = await q('SELECT user_id FROM game_sessions WHERE id = ?', [req.params.id])
  if (!s || (s.user_id !== req.user.id && req.user.role !== 'admin')) return res.json([])
  res.json((await q('SELECT * FROM game_answers WHERE session_id = ? ORDER BY seq', [req.params.id])).map((a) => ({ ...a, is_correct: !!a.is_correct })))
}))

app.post('/api/sessions', auth, wrap(async (req, res) => {
  const [g] = await q('SELECT * FROM games WHERE id = ? AND status = ?', [req.body.game_id, 'available'])
  if (!g) return res.status(400).json({ error: 'Game belum tersedia' })
  const difficulty = ['sesi1', 'sesi2'].includes(req.body.difficulty) ? req.body.difficulty : 'sesi1'
  const id = crypto.randomUUID()
  await q('INSERT INTO game_sessions (id, user_id, game_id, topic_id, difficulty, details) VALUES (?,?,?,?,?,?)', [id, req.user.id, g.id, g.topic_id, difficulty, '{}'])
  res.json(sessionRow((await q(`${SESSION_SQL} WHERE s.id = ?`, [id]))[0]))
}))

// Scoring mirrors src/games/memory/scoring.ts. The server recomputes it, so clients cannot submit arbitrary scores.
const DIFF = { sesi1: { pairs: 6, mult: 1 }, sesi2: { pairs: 8, mult: 1.5 } }
const LEVEL_MULT = { sesi1: 1, sesi2: 1.5 }
const computeScore = (pairs, mistakes, seconds, mult) =>
  Math.round(Math.max(0, pairs * 100 - mistakes * 10 + Math.max(0, pairs * 10 - seconds) * 2) * mult)

async function ownOpenSession(req, res) {
  const [s] = await q('SELECT s.*, g.config, g.type AS game_type FROM game_sessions s JOIN games g ON g.id = s.game_id WHERE s.id = ? AND s.user_id = ?', [req.params.id, req.user.id])
  if (!s) { res.status(404).json({ error: 'Sesi tidak ditemukan' }); return null }
  if (s.status !== 'in_progress') { res.status(409).json({ error: 'Sesi sudah ditutup' }); return null }
  return s
}

app.post('/api/sessions/:id/finish', auth, wrap(async (req, res) => {
  const s = await ownOpenSession(req, res); if (!s) return
  const attempts = Array.isArray(req.body.attempts) ? req.body.attempts.slice(0, 500) : []
  const d = DIFF[s.difficulty] ?? DIFF.sesi1
  const pool = s.config.levels?.[s.difficulty]?.pairs ?? s.config.pairs ?? []
  const pairs = Math.min(d.pairs, pool.length)
  const correct = attempts.filter((a) => a.correct).length
  if (correct !== pairs) return res.status(400).json({ error: 'Game belum diselesaikan' })
  const incorrect = attempts.length - correct
  const elapsed = Math.max(1, Math.round((Date.now() - new Date(s.started_at).getTime()) / 1000))
  const duration = Math.min(elapsed, Math.max(1, Math.round(Number(req.body.durationSeconds) || elapsed)))
  const score = computeScore(pairs, incorrect, duration, d.mult)
  await q(`UPDATE game_sessions SET status='completed', completed_at=NOW(3), duration_seconds=?, score=?, correct_count=?, incorrect_count=?, moves=?, details=? WHERE id=?`,
    [duration, score, correct, incorrect, attempts.length, JSON.stringify({ pairs_total: pairs, pairs_completed: correct, difficulty: s.difficulty }), s.id])
  for (const [i, a] of attempts.entries())
    await q('INSERT INTO game_answers (id, session_id, answer, is_correct, seq) VALUES (?,?,?,?,?)',
      [crypto.randomUUID(), s.id, JSON.stringify({ a: String(a.a).slice(0, 200), b: String(a.b).slice(0, 200) }), !!a.correct, i])
  res.json(sessionRow((await q(`${SESSION_SQL} WHERE s.id = ?`, [s.id]))[0]))
}))

app.post('/api/sessions/:id/abandon', auth, wrap(async (req, res) => {
  const s = await ownOpenSession(req, res); if (!s) return
  if (s.game_type !== 'memory_match') {
    await q("UPDATE game_sessions SET status='abandoned', completed_at=NOW(3), duration_seconds=? WHERE id=?", [Math.max(1, Math.round((Date.now() - new Date(s.started_at).getTime()) / 1000)), s.id])
    return res.json({ ok: true })
  }
  const n = (v) => Math.max(0, Math.min(10000, Math.round(Number(v) || 0)))
  await q(`UPDATE game_sessions SET status='abandoned', completed_at=NOW(3), duration_seconds=?, correct_count=?, incorrect_count=?, moves=? WHERE id=?`,
    [n(req.body.durationSeconds), n(req.body.correct), n(req.body.incorrect), n(req.body.moves), s.id])
  res.json({ ok: true })
}))

// ---------- question games (What's Missing?) ----------
// Questions are sent WITHOUT answers; each answer is graded here.
app.get('/api/games/:id/questions', auth, wrap(async (req, res) => {
  const level = ['sesi1', 'sesi2'].includes(req.query.level) ? req.query.level : 'sesi1'
  const rows = await q('SELECT id, prompt, options FROM questions WHERE game_id = ? AND level = ? ORDER BY RAND()', [req.params.id, level])
  res.json(rows.map((r) => ({ id: r.id, prompt: r.prompt, sequence: r.options.sequence, choices: r.options.choices })))
}))

app.post('/api/sessions/:id/answer', auth, wrap(async (req, res) => {
  const s = await ownOpenSession(req, res); if (!s) return
  const [qu] = await q('SELECT * FROM questions WHERE id = ? AND game_id = ? AND level = ?', [req.body.question_id, s.game_id, s.difficulty ?? 'sesi1'])
  if (!qu) return res.status(404).json({ error: 'Soal tidak ditemukan' })
  if ((await q('SELECT 1 FROM game_answers WHERE session_id = ? AND question_id = ?', [s.id, qu.id])).length) return res.status(409).json({ error: 'Soal sudah dijawab' })
  const expected = qu.options.answers
  const given = Array.isArray(req.body.answer) ? req.body.answer.map(String) : []
  const correct = given.length === expected.length && expected.every((e, i) => e === given[i])
  const seconds = Math.max(0, Math.min(600, Number(req.body.seconds) || 0))
  const points = correct ? Math.round((100 + Math.max(0, 15 - Math.floor(seconds)) * 3) * (LEVEL_MULT[s.difficulty] ?? 1)) : 0
  const [{ n }] = await q('SELECT COUNT(*) AS n FROM game_answers WHERE session_id = ?', [s.id])
  await q('INSERT INTO game_answers (id, session_id, question_id, answer, is_correct, seq) VALUES (?,?,?,?,?,?)',
    [crypto.randomUUID(), s.id, qu.id, JSON.stringify({ prompt: qu.prompt, given, expected, seconds: Math.round(seconds), points }), correct, n])
  await q('UPDATE game_sessions SET score = score + ?, correct_count = correct_count + ?, incorrect_count = incorrect_count + ? WHERE id = ?', [points, correct ? 1 : 0, correct ? 0 : 1, s.id])
  const [{ score }] = await q('SELECT score FROM game_sessions WHERE id = ?', [s.id])
  res.json({ correct, expected, explanation: qu.explanation, points, score })
}))

app.post('/api/sessions/:id/complete', auth, wrap(async (req, res) => {
  const s = await ownOpenSession(req, res); if (!s) return
  const [{ total }] = await q('SELECT COUNT(*) AS total FROM questions WHERE game_id = ? AND level = ?', [s.game_id, s.difficulty ?? 'sesi1'])
  const [{ answered }] = await q('SELECT COUNT(*) AS answered FROM game_answers WHERE session_id = ?', [s.id])
  if (answered < total) return res.status(400).json({ error: 'Belum semua soal dijawab' })
  const duration = Math.max(1, Math.round((Date.now() - new Date(s.started_at).getTime()) / 1000))
  await q("UPDATE game_sessions SET status='completed', completed_at=NOW(3), duration_seconds=?, details=? WHERE id=?", [duration, JSON.stringify({ questions: total }), s.id])
  res.json(sessionRow((await q(`${SESSION_SQL} WHERE s.id = ?`, [s.id]))[0]))
}))

app.get('/api/profiles', auth, admin, wrap(async (_req, res) =>
  res.json((await q('SELECT id, full_name, email, role, created_at FROM profiles ORDER BY created_at DESC')))))

// Safety net: sessions left open (browser crashed, connection lost) are closed after 30 minutes.
const sweep = () => q("UPDATE game_sessions SET status='abandoned', completed_at=NOW(3) WHERE status='in_progress' AND started_at < (UTC_TIMESTAMP(3) - INTERVAL 30 MINUTE)").catch((e) => console.error('sweep failed', e.message))
sweep(); setInterval(sweep, 60_000)

app.get('/api/health', (_req, res) => res.json({ ok: true }))
syncContent().catch((e) => console.error('content sync failed', e.message))
app.listen(PORT, () => console.log(`API listening on ${PORT}`))
