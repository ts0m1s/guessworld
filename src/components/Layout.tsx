import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useMatch } from 'react-router-dom'
import { randomGame } from '../lib/catalog'
import { useLibrary } from '../lib/storage'
import { Icon } from './Icon'
import { Lamp } from './Lamp'

/** Picks a game and opens its site straight away. */
export function RandomButton({ big = false }: { big?: boolean }) {
  const { recordPlay } = useLibrary()
  const id = useMatch('/game/:id')?.params.id // never the game whose info page you're on
  const play = () => {
    const game = randomGame(id)
    recordPlay(game.id)
    window.open(game.url, '_blank', 'noopener,noreferrer')
  }
  return (
    <button className={`btn ${big ? 'btn-primary' : 'btn-sm'}`} onClick={play} title="Open a random game in a new tab">
      <Icon name="dice" />
      Surprise me
    </button>
  )
}

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3 py-1.5 font-semibold ${isActive ? 'bg-surface-2' : 'text-muted hover:text-ink'}`

export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0) // braces matter: scrollTo returns a Promise in new Chrome, which React would treat as cleanup
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-bg/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <NavLink to="/" className="font-display text-2xl font-semibold">
            Guessworld
          </NavLink>
          <nav className="order-3 flex w-full gap-1 sm:order-none sm:w-auto" aria-label="Main">
            <NavLink to="/" end className={navClass}>
              Home
            </NavLink>
            <NavLink to="/browse" className={navClass}>
              Browse
            </NavLink>
            <NavLink to="/library" className={navClass}>
              My games
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {/* the lamp hangs from the header's top edge, so its slot spans the header's padding */}
            <div className="relative -my-3 w-8 self-stretch">
              <Lamp />
            </div>
            <RandomButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <Outlet />
      </main>

      <footer className="border-t border-line px-4 py-8 text-center text-sm text-muted">
        Guessworld only links to games. Each one is made and hosted by its own creators.
      </footer>
    </div>
  )
}
