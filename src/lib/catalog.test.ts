import { describe, expect, it } from 'vitest'
import { FORMATS, categories, categoryById, filterGames, games, searchGames, similarGames, gameById, iconFor } from './catalog'
import { existsSync } from 'node:fs'

// These guard the JSON catalogue, so a bad contribution fails CI instead of breaking the site.
describe('catalogue data', () => {
  it('has unique kebab-case ids', () => {
    const ids = games.map((g) => g.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it.each(games.map((g) => [g.id, g] as const))('%s is a valid entry', (_, g) => {
    expect(new URL(g.url).protocol).toBe('https:')
    expect(g.name.trim()).not.toBe('')
    expect(g.description.length).toBeGreaterThan(20)
    expect(categoryById[g.category], `unknown category "${g.category}"`).toBeDefined()
    expect(g.formats.length).toBeGreaterThan(0)
    for (const f of g.formats) expect(FORMATS).toContain(f)
    expect(['free', 'freemium', 'paid']).toContain(g.price)
    expect(['none', 'optional', 'required']).toContain(g.account)
    expect(g.popularity).toBeGreaterThanOrEqual(1)
    expect(g.popularity).toBeLessThanOrEqual(5)
    expect(g.addedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    for (const t of g.tags) expect(t).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('has unique URLs', () => {
    const urls = games.map((g) => g.url.replace(/\/$/, ''))
    expect(new Set(urls).size).toBe(urls.length)
  })

  it('uses every category', () => {
    for (const c of categories) expect(games.some((g) => g.category === c.id), c.id).toBe(true)
  })
})

describe('filterGames', () => {
  it('searches names, descriptions and tags', () => {
    expect(filterGames(games, { q: 'travle' }).map((g) => g.id)).toEqual(['travle'])
    expect(filterGames(games, { q: 'FLAGS' }).length).toBeGreaterThan(0) // category name, case-insensitive
  })

  it('combines filters', () => {
    const res = filterGames(games, { category: 'geography', format: 'daily' })
    expect(res.length).toBeGreaterThan(0)
    for (const g of res) {
      expect(g.category).toBe('geography')
      expect(g.formats).toContain('daily')
    }
  })

  it('sorts alphabetically and by popularity', () => {
    const az = filterGames(games, { sort: 'az' }).map((g) => g.name)
    expect(az).toEqual([...az].sort((a, b) => a.localeCompare(b)))
    const pop = filterGames(games, {}).map((g) => g.popularity)
    expect(pop).toEqual([...pop].sort((a, b) => b - a))
  })
})

describe('similarGames', () => {
  it('never returns the game itself and prefers its category', () => {
    const sim = similarGames(gameById.worldle)
    expect(sim.map((g) => g.id)).not.toContain('worldle')
    expect(sim[0].category).toBe('geography')
  })
})

describe('icons', () => {
  it('every mapped icon file exists in public/', () => {
    for (const g of games) {
      const icon = iconFor(g.id)
      if (icon) expect(existsSync(`public/${icon}`), icon).toBe(true)
    }
  })


  it('search-as-you-type puts name matches first and caps the list', () => {
    expect(searchGames('')).toEqual([])
    expect(searchGames('  ')).toEqual([])
    expect(searchGames('flag')[0].name.toLowerCase().startsWith('flag')).toBe(true)
    const geo = searchGames('geo', 50)
    const firstNonName = geo.findIndex((g) => !g.name.toLowerCase().includes('geo'))
    if (firstNonName >= 0) expect(geo.slice(firstNonName).every((g) => !g.name.toLowerCase().includes('geo'))).toBe(true)
    expect(searchGames('e').length).toBeLessThanOrEqual(6)
    expect(searchGames('zzzqqq')).toEqual([])
  })
})
