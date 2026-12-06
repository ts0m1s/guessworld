import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GameGrid, GameIcon } from '../components/GameCard'
import { Icon } from '../components/Icon'
import { RandomButton } from '../components/Layout'
import { categories, filterGames, games } from '../lib/catalog'
import { PlayLink } from '../components/PlayLink'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function Hero() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const shelf = filterGames(games, {}).slice(0, 15)
  return (
    <section className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
      <div>
        <h1 className="font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
          Geography, trivia and word games, all in one place
        </h1>
        <p className="mt-4 max-w-[46ch] text-lg text-muted">
          {games.length} little games from around the web. Pick one and it opens straight away on its own site.
        </p>
        <form
          className="mt-6 flex max-w-md gap-2"
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            navigate(q.trim() ? `/browse?q=${encodeURIComponent(q.trim())}` : '/browse')
          }}
        >
          <label className="relative flex-1">
            <span className="sr-only">Search games</span>
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">
              <Icon name="search" />
            </span>
            <input className="field w-full !pl-10" type="search" placeholder="Flags, music, history…" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <button className="btn btn-primary" type="submit">
            Search
          </button>
        </form>
        <div className="mt-4">
          <RandomButton />
        </div>
      </div>

      <ul className="panel grid grid-cols-5 gap-3 p-5 sm:gap-4 sm:p-6" aria-label="Popular games">
        {shelf.map((g) => (
          <li key={g.id}>
            <PlayLink game={g} className="block transition-transform hover:-translate-y-0.5">
              <GameIcon game={g} className="aspect-square w-full" />
              <span className="sr-only">{g.name}</span>
            </PlayLink>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Section({ title, intro, link, children }: { title: string; intro?: string; link?: { to: string; label: string }; children: ReactNode }) {
  return (
    <section className="mt-16">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <h2 className="font-display text-3xl font-semibold">{title}</h2>
          {intro && <p className="mt-1 text-muted">{intro}</p>}
        </div>
        {link && (
          <Link to={link.to} className="font-semibold text-accent underline-offset-4 hover:underline">
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

export function Home() {
  const featured = games.filter((g) => g.featured)
  const recent = filterGames(games, { sort: 'newest' }).slice(0, 8)

  return (
    <>
      <Hero />

      <Section title="Featured">
        <GameGrid games={featured} />
      </Section>

      <Section title="Browse by category" link={{ to: '/browse', label: 'See all games' }}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => {
            const inCat = games.filter((g) => g.category === c.id)
            return (
              <Link key={c.id} to={`/browse?category=${c.id}`} className="panel lift flex flex-col gap-3 p-4">
                <div className="flex -space-x-2">
                  {inCat.slice(0, 4).map((g) => (
                    <GameIcon key={g.id} game={g} className="h-9 w-9 ring-2 ring-[var(--surface)]" />
                  ))}
                </div>
                <div>
                  <p className="flex items-center gap-2 font-display text-lg font-semibold leading-tight">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                    {c.name}
                  </p>
                  <p className="text-sm text-muted">{plural(inCat.length, 'game')}</p>
                </div>
              </Link>
            )
          })}
        </div>
      </Section>

      <Section title="Recently added" link={{ to: '/browse?sort=newest', label: 'See all new games' }}>
        <GameGrid games={recent} />
      </Section>
    </>
  )
}
