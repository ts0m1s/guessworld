import gamesData from '../data/games.json'
import categoriesData from '../data/categories.json'
import iconsData from '../data/icons.json'

export const FORMATS = ['daily', 'unlimited', 'timed', 'multiplayer'] as const
export type Format = (typeof FORMATS)[number]

export type Game = {
  id: string
  name: string
  url: string
  description: string
  category: string
  tags: string[]
  formats: Format[]
  price: 'free' | 'freemium' | 'paid'
  account: 'none' | 'optional' | 'required'
  mobile: boolean
  difficulty?: 'easy' | 'medium' | 'hard'
  /** Hand-set 1–5; there is no backend to measure real popularity. */
  popularity: number
  addedAt: string
}

export type Category = { id: string; name: string; color: string }

export const games = gamesData as Game[]
export const categories = categoriesData as Category[]
export const categoryById: Record<string, Category> = Object.fromEntries(categories.map((c) => [c.id, c]))
export const gameById: Record<string, Game> = Object.fromEntries(games.map((g) => [g.id, g]))
/** Site icons downloaded by scripts/fetch-icons.mjs, relative to the site root. */
export const iconFor = (id: string): string | undefined => (iconsData as Record<string, string>)[id]

export type Sort = 'popular' | 'newest' | 'az'
export type Query = { q?: string; category?: string; format?: string; tag?: string; free?: boolean; sort?: Sort }

const byPopular = (a: Game, b: Game) => b.popularity - a.popularity || a.name.localeCompare(b.name)
const sorters: Record<Sort, (a: Game, b: Game) => number> = {
  popular: byPopular,
  newest: (a, b) => b.addedAt.localeCompare(a.addedAt) || byPopular(a, b),
  az: (a, b) => a.name.localeCompare(b.name),
}

export function filterGames(list: Game[], query: Query): Game[] {
  const q = query.q?.trim().toLowerCase()
  return list
    .filter((g) => {
      if (query.category && g.category !== query.category) return false
      if (query.format && !g.formats.includes(query.format as Format)) return false
      if (query.tag && !g.tags.includes(query.tag)) return false
      if (query.free && g.price !== 'free') return false
      if (!q) return true
      const haystack = [g.name, g.description, categoryById[g.category]?.name ?? '', ...g.tags].join(' ').toLowerCase()
      return haystack.includes(q)
    })
    .sort(sorters[query.sort ?? 'popular'])
}

/** Search-as-you-type: names that start with the query first, then names containing it, then any other match. */
export function searchGames(q: string, n = 6): Game[] {
  const needle = q.trim().toLowerCase()
  if (!needle) return []
  const rank = (g: Game) => (g.name.toLowerCase().startsWith(needle) ? 0 : g.name.toLowerCase().includes(needle) ? 1 : 2)
  return filterGames(games, { q: needle })
    .sort((a, b) => rank(a) - rank(b)) // stable, so popularity still orders each group
    .slice(0, n)
}

/** Same category weighs most, then shared tags, then shared formats. */
export function similarGames(game: Game, n = 4): Game[] {
  const score = (o: Game) =>
    (o.category === game.category ? 3 : 0) +
    o.tags.filter((t) => game.tags.includes(t)).length +
    o.formats.filter((f) => game.formats.includes(f)).length * 0.25
  return games
    .filter((o) => o.id !== game.id)
    .map((o) => ({ o, s: score(o) }))
    .filter((x) => x.s >= 1)
    .sort((a, b) => b.s - a.s || byPopular(a.o, b.o))
    .slice(0, n)
    .map((x) => x.o)
}

export const randomGame = (exceptId?: string) => {
  const pool = games.filter((g) => g.id !== exceptId)
  return pool[Math.floor(Math.random() * pool.length)]
}

export const allTags = [...new Set(games.flatMap((g) => g.tags))].sort()
