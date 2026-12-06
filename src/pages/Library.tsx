import { Link } from 'react-router-dom'
import { GameGrid } from '../components/GameCard'
import { gameById } from '../lib/catalog'
import { useLibrary } from '../lib/storage'

function Shelf({ title, ids, empty }: { title: string; ids: string[]; empty: string }) {
  const list = ids.map((id) => gameById[id]).filter(Boolean) // skip ids removed from the catalogue
  return (
    <section className="mt-12">
      <h2 className="mb-5 font-display text-3xl font-semibold">{title}</h2>
      {list.length ? (
        <GameGrid games={list} />
      ) : (
        <div className="panel flex flex-wrap items-center justify-between gap-4 p-6">
          <p className="text-muted">{empty}</p>
          <Link to="/browse" className="btn">
            Browse games
          </Link>
        </div>
      )}
    </section>
  )
}

export function Library() {
  const { favorites, recent } = useLibrary()
  return (
    <>
      <h1 className="font-display text-5xl font-semibold">My games</h1>
      <p className="mt-2 text-muted">Saved in this browser only. Nothing is sent anywhere.</p>
      <Shelf title="Starred" ids={favorites} empty="Star a game to keep it here." />
      <Shelf title="Recently played" ids={recent} empty="Games you open from Guessworld show up here." />
    </>
  )
}
