import type { ReactNode } from 'react'
import type { Game } from '../lib/catalog'
import { useLibrary } from '../lib/storage'

/** Opens the original site in a new tab and records the visit. */
export function PlayLink({ game, className = 'btn btn-primary', children }: { game: Game; className?: string; children?: ReactNode }) {
  const { recordPlay } = useLibrary()
  return (
    <a
      href={game.url}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => recordPlay(game.id)}
      aria-label={`Play ${game.name} (opens in a new tab)`}
      title={`Play ${game.name} on ${new URL(game.url).hostname.replace(/^www\./, '')}`}
    >
      {children ?? `Play ${game.name}`}
    </a>
  )
}
