import { useSearchParams } from 'react-router-dom'
import { GameGrid } from '../components/GameCard'
import { Icon } from '../components/Icon'
import { FORMATS, categories, filterGames, games, type Sort } from '../lib/catalog'

const formatLabel: Record<string, string> = { daily: 'Daily', unlimited: 'Unlimited', timed: 'Timed', multiplayer: 'Multiplayer' }

export function Browse() {
  // Filters live in the URL so a filtered view can be shared or bookmarked.
  const [params, setParams] = useSearchParams()
  const query = {
    q: params.get('q') ?? '',
    category: params.get('category') ?? '',
    format: params.get('format') ?? '',
    tag: params.get('tag') ?? '',
    free: params.get('free') === '1',
    sort: (params.get('sort') as Sort) || 'popular',
  }
  const set = (key: string, value: string) =>
    setParams(
      (p) => {
        if (value) p.set(key, value)
        else p.delete(key)
        return p
      },
      { replace: true },
    )
  const results = filterGames(games, query)
  const hasFilters = query.q || query.category || query.format || query.tag || query.free

  return (
    <>
      <h1 className="font-display text-5xl font-semibold">Browse games</h1>

      <div className="mt-6 flex flex-col gap-4">
        <div>
          <label className="relative block w-full max-w-2xl">
            <span className="sr-only">Search games</span>
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">
              <Icon name="search" />
            </span>
            <input
              type="search"
              className="field w-full !pl-10"
              placeholder="Search by name, topic or tag"
              value={query.q}
              onChange={(e) => set('q', e.target.value)}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
          <button className="chip" aria-pressed={!query.category} onClick={() => set('category', '')}>
            All
          </button>
          {categories.map((c) => (
            <button key={c.id} className="chip" aria-pressed={query.category === c.id} onClick={() => set('category', query.category === c.id ? '' : c.id)}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} aria-hidden="true" />
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Format and price">
          {FORMATS.map((f) => (
            <button key={f} className="chip" aria-pressed={query.format === f} onClick={() => set('format', query.format === f ? '' : f)}>
              {formatLabel[f]}
            </button>
          ))}
          <button className="chip" aria-pressed={query.free} onClick={() => set('free', query.free ? '' : '1')}>
            Free only
          </button>
          {query.tag && (
            <button className="chip" aria-pressed="true" onClick={() => set('tag', '')} aria-label={`Remove tag filter ${query.tag}`}>
              #{query.tag} ✕
            </button>
          )}
        </div>
      </div>

      <div className="mt-8 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <p className="font-semibold text-muted" aria-live="polite">
          {results.length} {results.length === 1 ? 'game' : 'games'}
        </p>
        <label className="flex items-center gap-2 text-sm text-muted">
          Sort by
          <span className="relative">
            <select
              className="field btn-sm cursor-pointer appearance-none !py-1.5 !pl-3.5 !pr-9 font-semibold text-ink"
              value={query.sort}
              onChange={(e) => set('sort', e.target.value === 'popular' ? '' : e.target.value)}
            >
              <option value="popular">Most popular</option>
              <option value="newest">Newest</option>
              <option value="az">A to Z</option>
            </select>
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted">
              <Icon name="chevron" className="h-3.5 w-3.5" />
            </span>
          </span>
        </label>
      </div>

      {results.length ? (
        <GameGrid games={results} />
      ) : (
        <div className="panel p-8 text-center">
          <p className="font-display text-2xl font-semibold">No games match these filters</p>
          <p className="mt-1 text-muted">Try a shorter search or remove a filter.</p>
          {hasFilters && (
            <button className="btn mt-4" onClick={() => setParams({}, { replace: true })}>
              Clear filters
            </button>
          )}
        </div>
      )}
    </>
  )
}
