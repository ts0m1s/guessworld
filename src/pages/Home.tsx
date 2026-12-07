import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { GameGrid, GameIcon } from '../components/GameCard'
import { CategoryFolders } from '../components/CategoryFolders'
import { HeroSearch } from '../components/HeroSearch'
import { Lamp } from '../components/Lamp'
import { filterGames, games } from '../lib/catalog'
import { PlayLink } from '../components/PlayLink'



function Hero() {
  const shelf = filterGames(games, {}).slice(0, 15)
  const heroRef = useRef<HTMLElement>(null)

  // The hero lamp's cord runs from the window's top edge to just below the hero. Measure where the
  // hero sits, live, so that holds for any header height, window size, zoom or text size.
  useLayoutEffect(() => {
    const hero = heroRef.current!
    const measure = () => {
      const box = hero.getBoundingClientRect()
      hero.style.setProperty('--hero-top', `${box.top + scrollY}px`)
      hero.style.setProperty('--hero-height', `${box.height}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(hero)
    observer.observe(document.querySelector('header')!) // the header can wrap onto two rows
    return () => observer.disconnect()
  }, [])
  return (
    <section ref={heroRef} className="relative grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
      <div className="lamp-hero hidden md:block">
        <Lamp />
      </div>
      <div>
        <h1 className="font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
          Geography, trivia and word games, all in one place
        </h1>
        <p className="mt-4 max-w-[46ch] text-lg text-muted">
          {games.length} little games from around the web. Pick one and it opens straight away on its own site.
        </p>
        <HeroSearch />
      </div>

      <div className="panel p-5 sm:p-6">
        <p className="mb-4 font-display text-xl font-semibold">Popular picks</p>
        <ul className="grid grid-cols-5 gap-3 sm:gap-4" aria-label="Popular games">
          {shelf.map((g) => (
            <li key={g.id}>
              <PlayLink game={g} className="block transition-transform hover:-translate-y-0.5">
                <GameIcon game={g} className="aspect-square w-full" />
                <span className="sr-only">{g.name}</span>
              </PlayLink>
            </li>
          ))}
        </ul>
      </div>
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
  const recent = filterGames(games, { sort: 'newest' }).slice(0, 8)

  return (
    <>
      <Hero />

      <Section title="Browse by category" link={{ to: '/browse', label: 'See all games' }}>
        <CategoryFolders />
      </Section>

      <Section title="Recently added" link={{ to: '/browse?sort=newest', label: 'See all new games' }}>
        <GameGrid games={recent} />
      </Section>
    </>
  )
}
