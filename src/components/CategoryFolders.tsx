import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { categories, games, type Category } from '../lib/catalog'
import { GameIcon } from './GameCard'
import { Icon } from './Icon'
import { PlayLink } from './PlayLink'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/**
 * Category cards that open in place, like a folder on an iPhone home screen: the panel zooms out of the
 * card, and one tap on an icon plays the game. The open folder lives in the URL (?category=…), so the
 * back button closes it and a folder can be linked to.
 */
export function CategoryFolders() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const category = categories.find((c) => c.id === params.get('category'))
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cards = useRef<Record<string, HTMLButtonElement | null>>({})
  const [shown, setShown] = useState<Category>() // stays filled while the folder animates shut

  const open = (id: string) => setParams({ category: id }, { state: { folder: true } })
  const close = () => ((location.state as { folder?: boolean } | null)?.folder ? navigate(-1) : setParams({}, { replace: true }))

  useEffect(() => {
    const dialog = dialogRef.current!
    if (category) {
      const card = cards.current[category.id]?.getBoundingClientRect()
      if (card) {
        // the folder grows from the card: start the zoom at the card's centre
        dialog.style.setProperty('--from-x', `${card.left + card.width / 2 - innerWidth / 2}px`)
        dialog.style.setProperty('--from-y', `${card.top + card.height / 2 - innerHeight / 2}px`)
      }
      setShown(category)
      delete dialog.dataset.closing
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.dataset.closing = ''
      const done = () => {
        if (dialog.dataset.closing === undefined) return // reopened mid-animation
        dialog.close()
        delete dialog.dataset.closing
        if (shown) cards.current[shown.id]?.focus()
      }
      Promise.all(dialog.getAnimations({ subtree: true }).map((a) => a.finished)).then(done, done)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the folder in the URL changes
  }, [category])

  const inFolder = shown ? games.filter((g) => g.category === shown.id) : []

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {categories.map((c) => {
          const inCat = games.filter((g) => g.category === c.id)
          return (
            <button
              key={c.id}
              ref={(el) => {
                cards.current[c.id] = el
              }}
              type="button"
              onClick={() => open(c.id)}
              aria-haspopup="dialog"
              className="panel lift flex cursor-pointer flex-col gap-3 p-4 text-left"
            >
              <span className="flex -space-x-2">
                {inCat.slice(0, 4).map((g) => (
                  <GameIcon key={g.id} game={g} className="h-9 w-9 ring-2 ring-[var(--surface)]" />
                ))}
              </span>
              <span>
                <span className="flex items-center gap-2 font-display text-lg font-semibold leading-tight">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.name}
                </span>
                <span className="text-sm text-muted">{plural(inCat.length, 'game')}</span>
              </span>
            </button>
          )
        })}
      </div>

      <dialog
        ref={dialogRef}
        className="folder"
        aria-labelledby="folder-title"
        onCancel={(e) => {
          e.preventDefault() // Esc: close through the URL, with the animation
          close()
        }}
        onClick={(e) => e.target === e.currentTarget && close()} // a click on the backdrop
      >
        {shown && (
          <div className="folder__panel panel">
            <div className="flex items-center gap-3">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: shown.color }} />
              <h2 id="folder-title" className="font-display text-2xl font-semibold">
                {shown.name}
              </h2>
              <span className="text-sm text-muted">{plural(inFolder.length, 'game')}</span>
              <button type="button" className="btn btn-sm ml-auto !p-2" onClick={close} aria-label="Close">
                <Icon name="close" />
              </button>
            </div>

            <ul className="mt-6 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4">
              {inFolder.map((g) => (
                <li key={g.id}>
                  <PlayLink game={g} className="group flex flex-col items-center gap-2 rounded-2xl p-1 text-center">
                    <GameIcon game={g} className="h-16 w-16 transition-transform group-hover:-translate-y-0.5 sm:h-[4.5rem] sm:w-[4.5rem]" />
                    <span className="text-sm font-semibold leading-tight">{g.name}</span>
                  </PlayLink>
                </li>
              ))}
            </ul>

            <Link to={`/browse?category=${shown.id}`} className="mt-6 block text-center text-sm font-semibold text-muted hover:text-ink">
              See all in Browse
            </Link>
          </div>
        )}
      </dialog>
    </>
  )
}
