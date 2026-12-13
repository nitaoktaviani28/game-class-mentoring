import { Link } from 'react-router-dom'
import { levelLabel } from '../lib/format'
import type { Game } from '../lib/types'
import { GameArt } from './GameArt'
import { Badge } from './ui'

const levelTone = { Beginner: 'ok', Intermediate: 'warn', Advanced: 'grape' } as const

export function GameCard({ game, best }: { game: Game; best?: number }) {
  const ready = game.status === 'available'
  return (
    <article className={`card overflow-hidden flex flex-col transition-all ${ready ? 'hover:shadow-pop hover:-translate-y-0.5' : ''}`}>
      <div className="relative border-b border-line">
        <GameArt type={game.type} className={`w-full h-36 ${ready ? '' : 'opacity-50 grayscale'}`} />
        <div className="absolute top-3 left-3">{ready ? <Badge tone="brand">Tersedia</Badge> : <Badge>Segera hadir</Badge>}</div>
      </div>
      <div className="p-5 flex flex-col flex-1">
        <div className="text-xs text-ink-mute">{game.topics?.name}</div>
        <h3 className={`mt-1 text-base font-semibold ${ready ? '' : 'text-ink-soft'}`}>{game.title}</h3>
        <p className="mt-1 text-sm text-ink-soft flex-1">{game.description}</p>
        <div className="mt-4 flex items-center gap-2 text-xs text-ink-mute">
          {['memory_match', 'whats_missing', 'bingo', 'scenario_cards'].includes(game.type)
            ? <><Badge tone="ok">Sesi 1</Badge><Badge tone="grape">Sesi 2</Badge></>
            : <Badge tone={levelTone[game.difficulty]}>{levelLabel(game.difficulty)}</Badge>}
          <span>~{game.duration_min} mnt</span>
          {best != null && <span className="ml-auto">Terbaik <b className="text-ink tabular-nums">{best}</b></span>}
        </div>
        {ready ? (
          <Link to={`/play/${game.slug}`} className="mt-4 h-10 inline-flex items-center justify-center rounded-lg bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 transition-colors">Main</Link>
        ) : (
          <button disabled className="mt-4 h-10 rounded-lg border border-line text-sm font-medium text-ink-mute cursor-not-allowed">Segera hadir</button>
        )}
      </div>
    </article>
  )
}
