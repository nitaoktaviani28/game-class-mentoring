import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { LevelPicker } from '../../components/LevelPicker'
import { Button } from '../../components/ui'
import { fmtDuration } from '../../lib/format'
import type { AnswerFeedback, MemoryDifficulty, RoundQuestion } from '../../lib/types'

export interface MissingSummary { score: number; correct: number; incorrect: number; durationSeconds: number }

interface Props {
  /** 'scenario' shows a situation with action cards instead of a term sequence. */
  variant?: 'missing' | 'scenario'
  /** Creates the session for the chosen level and returns that level's questions. */
  onStart: (level: MemoryDifficulty) => Promise<RoundQuestion[]>
  onAnswer: (questionId: string, answer: string[], seconds: number) => Promise<AnswerFeedback>
  onComplete: (s: MissingSummary) => void
  onAbandon?: () => void
}

const shuffle = <T,>(xs: T[]) => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

export function WhatsMissing({ variant = 'missing', onStart, onAnswer, onComplete, onAbandon }: Props) {
  const [level, setLevel] = useState<MemoryDifficulty>('sesi1')
  const [questions, setQuestions] = useState<RoundQuestion[]>([])
  const [phase, setPhase] = useState<'intro' | 'playing'>('intro')
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [idx, setIdx] = useState(0)
  const [slots, setSlots] = useState<(string | null)[]>([])
  const [activeSlot, setActiveSlot] = useState(0)
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [score, setScore] = useState(0)
  const [correctN, setCorrectN] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const gameStart = useRef(0)
  const qStart = useRef(0)
  const active = useRef(false)
  const abandonCb = useRef(onAbandon)
  abandonCb.current = onAbandon

  const q = questions[idx]
  const scenario = variant === 'scenario'
  const blankCount = q ? q.sequence.filter((t) => t === null).length : 0
  const choices = useMemo(() => (q ? shuffle(q.choices) : []), [q])

  // Timer
  useEffect(() => {
    if (phase !== 'playing') return
    const id = window.setInterval(() => setElapsed(Math.round((Date.now() - gameStart.current) / 1000)), 500)
    return () => window.clearInterval(id)
  }, [phase])

  // Close the server-side session if the player leaves mid-game
  useEffect(() => {
    const leave = () => { if (active.current) { active.current = false; abandonCb.current?.() } }
    window.addEventListener('pagehide', leave)
    return () => { window.removeEventListener('pagehide', leave); leave() }
  }, [])

  function resetQuestion(n: number, list: RoundQuestion[] = questions) {
    const count = list[n].sequence.filter((t) => t === null).length
    setSlots(Array(count).fill(null)); setActiveSlot(0); setFeedback(null); qStart.current = Date.now()
  }

  async function start() {
    setStarting(true); setError(null)
    try {
      const qs = await onStart(level)
      if (!qs.length) throw new Error("Belum ada soal untuk level ini")
      setQuestions(qs)
      active.current = true
      gameStart.current = Date.now(); setElapsed(0)
      setIdx(0); setScore(0); setCorrectN(0); resetQuestion(0, qs); setPhase('playing')
    } catch (e) { setError((e as Error).message) } finally { setStarting(false) }
  }

  function pick(term: string) {
    if (feedback || submitting) return
    const next = [...slots]
    next[activeSlot] = term
    setSlots(next)
    const nextEmpty = next.findIndex((s) => s === null)
    if (nextEmpty !== -1) setActiveSlot(nextEmpty)
  }
  function pickOne(term: string) {
    if (feedback || submitting) return
    setSlots([term])
  }
  function clickSlot(i: number) {
    if (feedback || submitting) return
    if (slots[i] !== null) setSlots(slots.map((s, j) => (j === i ? null : s)))
    setActiveSlot(i)
  }

  async function check() {
    setSubmitting(true); setError(null)
    try {
      const seconds = (Date.now() - qStart.current) / 1000
      const fb = await onAnswer(q.id, slots as string[], seconds)
      setFeedback(fb); setScore(fb.score)
      if (fb.correct) setCorrectN((n) => n + 1)
    } catch (e) { setError((e as Error).message) } finally { setSubmitting(false) }
  }

  function next() {
    if (idx + 1 < questions.length) { setIdx(idx + 1); resetQuestion(idx + 1); return }
    active.current = false
    const duration = Math.max(1, Math.round((Date.now() - gameStart.current) / 1000))
    onComplete({ score, correct: correctN, incorrect: questions.length - correctN, durationSeconds: duration })
  }

  if (phase === 'intro') {
    return (
      <div className="card p-6 sm:p-8 max-w-2xl mx-auto">
        <h2 className="text-lg font-semibold">Cara bermain</h2>
        {!scenario && <div className="mt-4 rounded-lg border border-line bg-canvas p-4 flex flex-wrap items-center gap-2 text-sm" aria-hidden>
          <Chip>Dockerfile</Chip><Arrow /><Chip blank>?</Chip><Arrow /><Chip>Container</Chip>
        </div>}
        <ol className="mt-4 space-y-2 text-sm text-ink-soft">
          <li className="flex gap-3"><Step n={1} />{scenario ? 'Muncul sebuah situasi nyata beserta pertanyaan "Apa yang harus dilakukan?".' : 'Muncul urutan istilah Docker dengan satu atau dua istilah yang disembunyikan.'}</li>
          <li className="flex gap-3"><Step n={2} />{scenario ? 'Pilih satu kartu jawaban yang paling tepat, lalu tekan Periksa.' : 'Ketuk istilah dari pilihan untuk mengisi tiap kotak kosong, lalu tekan Periksa.'}</li>
          <li className="flex gap-3"><Step n={3} />Jawaban benar bernilai 100 poin, ditambah hingga 45 poin jika dijawab dalam 15 detik.</li>
        </ol>
        <div className="mt-6"><LevelPicker value={level} onChange={setLevel} hints={scenario ? { sesi1: '4 skenario · Docker & network', sesi2: '6 skenario · Dockerfile & Compose' } : { sesi1: '6 ronde', sesi2: '8 ronde' }} /></div>
        {error && <p className="mt-3 text-sm text-bad-700" role="alert">Gagal memulai: {error}</p>}
        <Button className="mt-5 w-full sm:w-auto" onClick={start} loading={starting}>Mulai game</Button>
      </div>
    )
  }

  const filled = slots.every((s) => s !== null)
  let blankIdx = -1
  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-5">
        <Metric label="Waktu" value={fmtDuration(elapsed)} />
        <Metric label="Skor" value={score} />
        <div className="flex-1 min-w-[140px]">
          <div className="flex justify-between text-xs text-ink-mute mb-1"><span>Ronde</span><span className="tabular-nums">{idx + 1} / {questions.length}</span></div>
          <div className="h-1.5 rounded-full bg-black/10 overflow-hidden" role="progressbar" aria-valuenow={idx + (feedback ? 1 : 0)} aria-valuemax={questions.length}>
            <div className="h-full bg-brand-500 transition-all duration-300" style={{ width: `${((idx + (feedback ? 1 : 0)) / questions.length) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="card p-5 sm:p-7">
        {scenario ? <h2 className="text-base font-semibold leading-relaxed">{q.prompt}</h2> : <>
        <div className="text-xs text-ink-mute">{q.prompt}</div>
        <h2 className="mt-1 text-base font-semibold">{blankCount > 1 ? 'Apa saja istilah yang hilang?' : 'Apa yang hilang?'}</h2></>}

        {!scenario && <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Urutan">
          {q.sequence.map((term, i) => {
            const arrow = i > 0 ? <Arrow key={`a${i}`} /> : null
            if (term !== null) return <span key={i} className="contents">{arrow}<Chip>{term}</Chip></span>
            blankIdx += 1
            const bi = blankIdx
            const val = slots[bi]
            const state = feedback ? (val === feedback.expected[bi] ? 'ok' : 'bad') : bi === activeSlot ? 'active' : 'idle'
            return (
              <span key={i} className="contents">
                {arrow}
                <button type="button" onClick={() => clickSlot(bi)} disabled={!!feedback}
                  aria-label={val ? `Kotak ${bi + 1}: ${val}. Tekan untuk mengosongkan` : `Kotak ${bi + 1}, kosong`}
                  className={`min-w-[88px] h-10 px-3 rounded-lg text-sm font-medium border-2 transition-colors
                    ${state === 'ok' ? 'bg-ok-50 border-ok-500 text-ok-700' : state === 'bad' ? 'bg-bad-50 border-bad-500 text-bad-700' :
                      val ? 'bg-brand-50 border-brand-500 text-brand-700' : state === 'active' ? 'border-dashed border-brand-500 bg-white text-brand-500' : 'border-dashed border-line-strong bg-white text-ink-mute'}`}>
                  {val ?? '?'}
                </button>
              </span>
            )
          })}
        </div>}

        <div className={scenario ? 'mt-5 grid grid-cols-1 gap-2' : 'mt-6 grid grid-cols-2 gap-2'}>
          {choices.map((c) => {
            const used = slots.includes(c)
            return (
              <button key={c} onClick={() => (scenario ? pickOne(c) : pick(c))} disabled={(!scenario && used) || !!feedback}
                className={`${scenario ? 'min-h-12 py-2 text-left' : 'h-11'} px-3 rounded-lg border text-sm font-medium transition-colors ${scenario && used ? 'bg-brand-50 border-brand-500 text-brand-700' : used ? 'bg-black/5 text-ink-mute border-line' : 'bg-white border-line-strong hover:border-brand-500 hover:bg-brand-50 disabled:hover:bg-white disabled:hover:border-line-strong'} disabled:opacity-60`}>
                {c}
              </button>
            )
          })}
        </div>

        <div aria-live="polite">
          {feedback && (
            <div className={`mt-5 rounded-lg p-4 text-sm ${feedback.correct ? 'bg-ok-50 text-ok-700' : 'bg-bad-50 text-bad-700'}`}>
              <div className="font-medium">
                {feedback.correct ? `Benar! +${feedback.points} poin` : <>Belum tepat. Jawabannya <b>{feedback.expected.join(', ')}</b>.</>}
              </div>
              <p className="mt-1 opacity-90">{feedback.explanation}</p>
            </div>
          )}
          {error && <p className="mt-4 text-sm text-bad-700" role="alert">{error}</p>}
        </div>

        <div className="mt-5 flex justify-end">
          {feedback
            ? <Button onClick={next}>{idx + 1 < questions.length ? 'Ronde berikutnya' : 'Lihat hasil'}</Button>
            : <Button onClick={check} disabled={!filled} loading={submitting}>Periksa jawaban</Button>}
        </div>
      </div>
    </div>
  )
}

const Chip = ({ children, blank }: { children: ReactNode; blank?: boolean }) => (
  <span className={`inline-flex items-center h-10 px-3 rounded-lg border-2 text-sm font-medium ${blank ? 'border-dashed border-brand-500 text-brand-500 bg-white' : 'border-ink bg-white'}`}>{children}</span>
)
const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A8A93" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14m-5-5 5 5-5 5" /></svg>
)
const Step = ({ n }: { n: number }) => (
  <span className="h-5 w-5 shrink-0 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold grid place-items-center mt-0.5">{n}</span>
)
const Metric = ({ label, value }: { label: string; value: string | number }) => (
  <div><div className="text-xs text-ink-mute">{label}</div><div className="text-lg font-semibold tabular-nums leading-tight">{value}</div></div>
)
