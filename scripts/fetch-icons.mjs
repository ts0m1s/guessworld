// Downloads each game's site icon into public/icons/ and writes src/data/icons.json.
// Icons are stored in the repo so visitors' browsers never contact the game sites until they click Play.
// Usage: node scripts/fetch-icons.mjs [game-id ...]   (no ids = all games missing an icon; --force = refetch all)
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'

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

/**
 * Candidate icon URLs, biggest first: <link> icons, web app manifest icons, then the usual fallbacks.
 * Size comes from the declared `sizes`; SVG counts as largest, an undeclared apple-touch-icon as 180px.
 */
async function candidates(html, base) {
  const found = []
  const add = (href, size, from = base) => {
    try {
      found.push({ url: new URL(href.replaceAll('&amp;', '&'), from).href, size })
    } catch {
      /* malformed href */
    }
  }
  const attr = (tag, name) => new RegExp(`\\b${name}=["']?([^"'>]+)`, 'i').exec(tag)?.[1]
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = attr(tag, 'rel')?.toLowerCase() ?? ''
    const href = attr(tag, 'href')?.trim()
    if (!href) continue
    if (rel === 'manifest') {
      try {
        const url = new URL(href, base)
        const manifest = await (await fetch(url, { headers: UA, signal: AbortSignal.timeout(15000) })).json()
        for (const icon of manifest.icons ?? []) {
          if (icon.purpose?.includes('maskable') && !icon.purpose.includes('any')) continue // cropped for app launchers
          add(icon.src, icon.src.endsWith('.svg') ? 9999 : Math.max(0, ...String(icon.sizes ?? '').split(/\s+/).map((s) => parseInt(s) || 0)), url)
        }
      } catch {
        /* no usable manifest */
      }
      continue
    }
    if (!rel.includes('icon') || rel.includes('mask')) continue
    const size = parseInt(attr(tag, 'sizes') ?? '') || (rel.includes('apple-touch') ? 180 : 0)
    add(href, href.endsWith('.svg') ? 9999 : size)
  }
  add('/apple-touch-icon.png', 1)
  add('/favicon.ico', 0)
  found.sort((a, b) => b.size - a.size)
  return [...new Set(found.map((f) => f.url))]
}

// Icon files we never use, per game; the next-best icon (often a small favicon) is used instead.
// No AI-generated artwork on Guessworld, and no placeholders that aren't the game's own logo.
const BLOCKED = {
  maptap: [/android-chrome-|maptap-maskable|apple-touch-icon/], // its app icons are an AI-looking globe
  tradle: [/logo(192|512)\.png/], // the default React logo, not Tradle's
  factle: [/frontofficesports\.com/], // only the publisher's logo is offered, not Factle's
  wheretaken: [/cover-main/], // a wide banner, not an icon
  sportsdle: [/sportsdle\.com/], // every icon it offers is a glossy rendered goat that looks AI-generated
  // these sites only offer their publisher's logo, not the game's own
  'factle-sports': [/frontofficesports\.com/],
  pinpoint: [/licdn\.com|linkedin\.com/],
  crossclimb: [/licdn\.com|linkedin\.com/],
  'connections-sports': [/athletic\.svg|nytimes\.com\/favicon/],
  artle: [/nga\.gov\/favicon/],
}

// Icons added by hand that the script must leave alone, with where they came from.
const MANUAL = {
  seterra: 'App Store icon; the site sits on geoguessr.com and serves GeoGuessr\'s favicon',
  factmap: 'saved through a browser: the site blocks scripts with a security check',
  'trivia-crack': 'App Store icon (Etermax); the site builds everything with JavaScript',
}

async function fetchIcon(game) {
  const page = await fetch(game.url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(15000) })
  const html = page.ok ? await page.text() : ''
  for (const url of await candidates(html, page.url || game.url)) {
    if (BLOCKED[game.id]?.some((re) => re.test(url))) continue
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

const todo = games.filter((g) => !MANUAL[g.id] && (only.length ? only.includes(g.id) : force || !icons[g.id]))
const results = await Promise.all(todo.map(async (g) => [g, await fetchIcon(g).catch(() => null)]))
for (const [g, r] of results) {
  if (r) {
    if (icons[g.id] && icons[g.id] !== r.file) await rm(new URL(`public/${icons[g.id]}`, root), { force: true }) // old format
    icons[g.id] = r.file
    console.log(`ok    ${g.id.padEnd(14)} ${r.from}`)
  } else {
    if (icons[g.id]) await rm(new URL(`public/${icons[g.id]}`, root), { force: true })
    delete icons[g.id]
    console.warn(`miss  ${g.id.padEnd(14)} (no usable icon; shows a letter tile)`)
  }
}
const sorted = Object.fromEntries(Object.entries(icons).sort(([a], [b]) => a.localeCompare(b)))
await writeFile(mapFile, JSON.stringify(sorted, null, 2) + '\n')
