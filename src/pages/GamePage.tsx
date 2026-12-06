import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CategoryLabel, Cover, GameGrid } from '../components/GameCard'
import { Icon } from '../components/Icon'
import { PlayLink } from '../components/PlayLink'
import { categoryById, gameById, similarGames } from '../lib/catalog'
import { useLibrary } from '../lib/storage'

const priceLabel = { free: 'Free', freemium: 'Free, with paid extras', paid: 'Paid' }
const accountLabel = { none: 'No account needed', optional: 'Optional account', required: 'Account required' }
const formatLabel = { daily: 'Daily', unlimited: 'Unlimited', timed: 'Timed', multiplayer: 'Multiplayer' }

export function GamePage() {
  const { id = '' } = useParams()
  const game = gameById[id]
  const lib = useLibrary()

  useEffect(() => {
    document.title = game ? `${game.name} · Guessworld` : 'Guessworld'
    return () => {
      document.title = 'Guessworld'
    }
  }, [game])

  if (!game) {
    return (
      <div className="panel p-8 text-center">
        <h1 className="font-display text-3xl font-semibold">We couldn't find that game</h1>
        <p className="mt-1 text-muted">It may have been renamed or removed from the catalogue.</p>
        <Link to="/browse" className="btn mt-4">
          Browse all games
        </Link>
      </div>
    )
  }

  const fav = lib.isFavorite(game.id)
  const facts: [string, string][] = [
    ['Category', categoryById[game.category].name],
    ['Format', game.formats.map((f) => formatLabel[f]).join(', ')],
    ['Price', priceLabel[game.price]],
    ['Account', accountLabel[game.account]],
    ['Phone', game.mobile ? 'Works on mobile' : 'Best on desktop'],
    ...(game.difficulty ? [['Difficulty', game.difficulty[0].toUpperCase() + game.difficulty.slice(1)] as [string, string]] : []),
  ]
  const similar = similarGames(game)

  return (
    <>
      <article className="panel overflow-hidden md:grid md:grid-cols-[2fr_3fr]">
        <Cover game={game} className="h-52 md:h-full" iconClass="h-28 w-28" />
        <div className="p-6 sm:p-8">
          <Link to={`/browse?category=${game.category}`}>
            <CategoryLabel id={game.category} />
          </Link>
          <h1 className="mt-3 font-display text-5xl font-semibold">{game.name}</h1>
          <p className="mt-3 max-w-prose text-lg">{game.description}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <PlayLink game={game} className="btn btn-primary px-6 text-lg">
              Play {game.name}
              <Icon name="external" />
            </PlayLink>
            <button className="btn" aria-pressed={fav} onClick={() => lib.toggleFavorite(game.id)}>
              <span className={fav ? 'text-honey' : ''}>
                <Icon name="star" filled={fav} />
              </span>
              {fav ? 'Starred' : 'Star'}
            </button>
          </div>
          <p className="mt-3 text-sm text-muted">
            Opens {new URL(game.url).hostname.replace(/^www\./, '')} in a new tab.
          </p>

          <dl className="mt-7 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            {facts.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tags">
            {game.tags.map((t) => (
              <li key={t}>
                <Link to={`/browse?tag=${t}`} className="tag hover:text-ink">
                  #{t}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </article>

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 font-display text-3xl font-semibold">If you like {game.name}</h2>
          <GameGrid games={similar} />
        </section>
      )}
    </>
  )
}
