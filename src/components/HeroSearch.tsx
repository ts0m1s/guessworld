import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { categoryById, filterGames, games, randomGame, searchGames, type Game } from '../lib/catalog'
import { useLibrary } from '../lib/storage'
import { GameIcon } from './GameCard'
import { Icon } from './Icon'

/** Picks a game and opens its site straight away. */
export function SurpriseButton() {
  const { recordPlay } = useLibrary()
  const [rolling, setRolling] = useState(false)
  const play = () => {
    setRolling(true)
    const game = randomGame()
    recordPlay(game.id)
    window.open(game.url, '_blank', 'noopener,noreferrer') // must happen in the click itself or popup blockers step in
  }
  return (
    <button className="btn" type="button" onClick={play} title="Open a random game in a new tab">
      <span className={`inline-flex ${rolling ? 'dice-rolling' : ''}`} onAnimationEnd={() => setRolling(false)}>
        <Icon name="dice" className="h-[18px] w-[18px]" />
      </span>
      Surprise me
    </button>
  )
}

/**
 * The home page search box. Results drop down while you type, Spotlight-style; one click (or Enter on the
 * highlighted one) opens the game. The Search button, or "See all", goes to Browse with the query.
 * Follows the ARIA combobox pattern: focus stays in the box, arrows move the highlight.
 */
export function HeroSearch() {
  const navigate = useNavigate()
  const { recordPlay } = useLibrary()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listId = useId()

  const query = q.trim()
  const results = searchGames(query)
  const total = query ? filterGames(games, { q: query }).length : 0
  const showPanel = open && query !== ''
  const optionId = (i: number) => `${listId}-${i}`
  const browse = () => navigate(query ? `/browse?q=${encodeURIComponent(query)}` : '/browse')
  const play = (game: Game) => {
    recordPlay(game.id)
    window.open(game.url, '_blank', 'noopener,noreferrer')
    setOpen(false)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!results.length) return
      e.preventDefault()
      setOpen(true)
      setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : results.length - 1)) % results.length)
    } else if (e.key === 'Enter' && showPanel && results[active]) {
      e.preventDefault()
      play(results[active])
    } else if (e.key === 'Escape' && showPanel) {
      e.preventDefault() // close the list first; a second Esc clears the box as usual
      setOpen(false)
    }
  }

  return (
    <form
      className="mt-6 flex max-w-xl flex-wrap gap-2"
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        browse()
      }}
    >
      <div className="relative min-w-[12rem] flex-1">
        <label className="relative block">
          <span className="sr-only">Search games</span>
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">
            <Icon name="search" />
          </span>
          <input
            className="field w-full !pl-10"
            type="search"
            placeholder="Flags, music, history…"
            autoComplete="off"
            role="combobox"
            aria-expanded={showPanel}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showPanel && results[active] ? optionId(active) : undefined}
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setActive(0)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={onKeyDown}
          />
        </label>

        <p className="sr-only" aria-live="polite">
          {showPanel ? (total ? `${total} ${total === 1 ? 'game' : 'games'} found` : 'No games found') : ''}
        </p>

        {showPanel && (
          // mousedown would blur the box and close the list before the click lands
          <div className="spotlight panel" onMouseDown={(e) => e.preventDefault()}>
            {results.length ? (
              <>
                <ul id={listId} role="listbox" aria-label="Matching games">
                  {results.map((g, i) => (
                    <li
                      key={g.id}
                      id={optionId(i)}
                      role="option"
                      aria-selected={i === active}
                      className="spotlight__option"
                      onMouseEnter={() => setActive(i)}
                      onClick={() => play(g)}
                    >
                      <GameIcon game={g} className="h-10 w-10 shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{g.name}</span>
                        <span className="block truncate text-sm text-muted">{categoryById[g.category]?.name}</span>
                      </span>
                      <span className="spotlight__play text-sm font-semibold text-accent" aria-hidden="true">
                        Play <Icon name="external" className="inline h-3.5 w-3.5" />
                      </span>
                    </li>
                  ))}
                </ul>
                <Link to={`/browse?q=${encodeURIComponent(query)}`} className="spotlight__all">
                  {total > results.length ? `See all ${total} results in Browse` : 'Open in Browse'}
                </Link>
              </>
            ) : (
              <div id={listId} role="listbox" aria-label="Matching games" className="flex flex-wrap items-center justify-between gap-3 p-3">
                <p className="text-muted">No games match “{query}”.</p>
                <SurpriseButton />
              </div>
            )}
          </div>
        )}
      </div>
      <button className="btn btn-primary" type="submit">
        Search
      </button>
      <SurpriseButton />
    </form>
  )
}
