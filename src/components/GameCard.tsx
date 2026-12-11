import { Link } from 'react-router-dom'
import type { Game } from '../lib/types'
import { Badge } from './ui'

const levelTone = { Beginner: 'ok', Intermediate: 'warn', Advanced: 'grape' } as const

export function GameCard({ game, best }: { game: Game; best?: number }) {
  const ready = game.status === 'available'
  return (
    <article className={`card p-5 flex flex-col transition-shadow ${ready ? 'hover:shadow-pop' : 'bg-white/60'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-ink-mute">{game.topics?.name}</span>
        {ready ? <Badge tone="brand">Available</Badge> : <Badge>Coming soon</Badge>}
      </div>
      <h3 className={`mt-3 text-base font-semibold ${ready ? '' : 'text-ink-soft'}`}>{game.title}</h3>
      <p className="mt-1 text-sm text-ink-soft flex-1">{game.description}</p>
      <div className="mt-4 flex items-center gap-2 text-xs text-ink-mute">
        <Badge tone={levelTone[game.difficulty]}>{game.difficulty}</Badge>
        <span>~{game.duration_min} min</span>
        {best != null && <span className="ml-auto">Best <b className="text-ink tabular-nums">{best}</b></span>}
      </div>
      {ready ? (
        <Link to={`/play/${game.slug}`} className="mt-4 h-10 inline-flex items-center justify-center rounded-lg bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 transition-colors">
          Play
        </Link>
      ) : (
        <button disabled className="mt-4 h-10 rounded-lg border border-line text-sm font-medium text-ink-mute cursor-not-allowed">Coming soon</button>
      )}
    </article>
  )
}
