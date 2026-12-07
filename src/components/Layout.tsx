import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Lamp } from './Lamp'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3 py-1.5 font-semibold ${isActive ? 'bg-surface-2' : 'text-muted hover:text-ink'}`

export function Layout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'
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
          <div className="ml-auto flex items-center">
            {/* hangs from the header's top edge; on the home page (tablet and up) the hero has its own long lamp */}
            <div className={`lamp-slot ${isHome ? 'md:hidden' : ''}`}>
              <Lamp />
            </div>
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
