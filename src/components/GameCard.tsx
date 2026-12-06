import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { categoryById, iconFor, type Game } from '../lib/catalog'
import { useLibrary } from '../lib/storage'
import { Icon } from './Icon'
import { PlayLink } from './PlayLink'

const catStyle = (game: Game) => ({ '--cat': categoryById[game.category].color }) as CSSProperties

/** The game's own site icon on a white tile; a letter tile if we have no icon. */
export function GameIcon({ game, className = 'h-14 w-14' }: { game: Game; className?: string }) {
  const icon = iconFor(game.id)
  return icon ? (
    <span className={`icon-tile ${className}`} style={catStyle(game)}>
      <img src={icon} alt="" loading="lazy" decoding="async" />
    </span>
  ) : (
    <span className={`icon-tile letter-tile ${className}`} style={catStyle(game)} aria-hidden="true">
      <span>{game.name[0]}</span>
    </span>
  )
}

export function Cover({ game, className = '', iconClass }: { game: Game; className?: string; iconClass?: string }) {
  return (
    <div className={`cover ${className}`} style={catStyle(game)} aria-hidden="true">
      <GameIcon game={game} className={iconClass} />
    </div>
  )
}

export function CategoryLabel({ id }: { id: string }) {
  const cat = categoryById[id]
  return (
    <span className="tag">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
      {cat.name}
    </span>
  )
}

export function GameCard({ game }: { game: Game }) {
  const { isFavorite, toggleFavorite } = useLibrary()
  const fav = isFavorite(game.id)
  return (
    <div className="panel lift relative flex flex-col overflow-hidden">
      <Cover game={game} className="h-28" iconClass="h-14 w-14" />
      <button
        className={`absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-surface/90 shadow-sm ${fav ? 'text-honey' : 'text-muted hover:text-ink'}`}
        aria-pressed={fav}
        aria-label={fav ? `Remove ${game.name} from favourites` : `Add ${game.name} to favourites`}
        title={fav ? 'Remove from favourites' : 'Add to favourites'}
        onClick={() => toggleFavorite(game.id)}
      >
        <Icon name="star" filled={fav} className="h-[18px] w-[18px]" />
      </button>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="font-display text-xl font-semibold leading-tight">{game.name}</h3>
        <p className="line-clamp-2 text-sm text-muted">{game.description}</p>
        <div className="flex flex-wrap gap-1.5 pt-3">
          <CategoryLabel id={game.category} />
          {game.formats.includes('daily') && <span className="tag">Daily</span>}
          {game.price !== 'free' && <span className="tag">{game.price === 'paid' ? 'Paid' : 'Free + paid'}</span>}
        </div>
        <div className="mt-auto flex gap-2 pt-4">
          <Link to={`/game/${game.id}`} className="btn btn-sm flex-1" aria-label={`Details about ${game.name}`}>
            Details
          </Link>
          <PlayLink game={game} className="btn btn-sm btn-primary flex-1">
            Play
            <Icon name="external" className="h-3.5 w-3.5" />
          </PlayLink>
        </div>
      </div>
    </div>
  )
}

export function GameGrid({ games }: { games: Game[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {games.map((g) => (
        <GameCard key={g.id} game={g} />
      ))}
    </div>
  )
}
