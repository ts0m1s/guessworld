// Downloads each game's site icon into public/icons/ and writes src/data/icons.json.
// Icons are stored in the repo so visitors' browsers never contact the game sites until they click Play.
// Usage: node scripts/fetch-icons.mjs [game-id ...]   (no ids = all games missing an icon; --force = refetch all)
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const games = JSON.parse(await readFile(new URL('src/data/games.json', root), 'utf8'))
const mapFile = new URL('src/data/icons.json', root)
const icons = JSON.parse(await readFile(mapFile, 'utf8').catch(() => '{}'))
await mkdir(new URL('public/icons/', root), { recursive: true })

const args = process.argv.slice(2)
const force = args.includes('--force')
const only = args.filter((a) => !a.startsWith('--'))
const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36' }
const EXT = { 'image/png': 'png', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico', 'image/svg+xml': 'svg', 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/gif': 'gif' }

/** Candidate icon URLs from the page's <link> tags, best first: apple-touch-icon, then the largest declared size, then /favicon.ico. */
function candidates(html, base) {
  const found = []
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = /\brel=["']?([^"'>]+)/i.exec(tag)?.[1].toLowerCase() ?? ''
    const href = /\bhref=["']?([^"'\s>]+)/i.exec(tag)?.[1]
    if (!href || !rel.includes('icon') || rel.includes('mask')) continue
    const size = Number(/\bsizes=["']?(\d+)/i.exec(tag)?.[1] ?? 0)
    const score = (rel.includes('apple-touch') ? 1000 : 0) + (href.endsWith('.svg') ? 500 : 0) + size
    try {
      found.push({ url: new URL(href.replaceAll('&amp;', '&'), base).href, score })
    } catch {
      /* malformed href */
    }
  }
  found.sort((a, b) => b.score - a.score)
  return [...found.map((f) => f.url), new URL('/favicon.ico', base).href]
}

async function fetchIcon(game) {
  const page = await fetch(game.url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(15000) })
  const html = page.ok ? await page.text() : ''
  for (const url of candidates(html, page.url || game.url)) {
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(15000) })
      const type = res.headers.get('content-type')?.split(';')[0].trim() ?? ''
      const ext = EXT[type]
      if (!res.ok || !ext) continue // not an image (e.g. an HTML error page)
      const bytes = Buffer.from(await res.arrayBuffer())
      if (bytes.length < 100) continue
      const file = `icons/${game.id}.${ext}`
      await writeFile(new URL(`public/${file}`, root), bytes)
      return { file, from: url }
    } catch {
      /* try the next candidate */
    }
  }
  return null
}

const todo = games.filter((g) => (only.length ? only.includes(g.id) : force || !icons[g.id]))
const results = await Promise.all(todo.map(async (g) => [g, await fetchIcon(g).catch(() => null)]))
for (const [g, r] of results) {
  if (r) {
    icons[g.id] = r.file
    console.log(`ok    ${g.id.padEnd(14)} ${r.from}`)
  } else console.warn(`miss  ${g.id.padEnd(14)} (falls back to a letter tile)`)
}
const sorted = Object.fromEntries(Object.entries(icons).sort(([a], [b]) => a.localeCompare(b)))
await writeFile(mapFile, JSON.stringify(sorted, null, 2) + '\n')
