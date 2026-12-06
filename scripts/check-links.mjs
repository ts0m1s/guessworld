// Checks every game URL in the catalogue. Exits 1 if any link is dead.
// 401/403/429 are reported as warnings: many sites block automated requests but work fine in a browser.
import { readFile } from 'node:fs/promises'

const games = JSON.parse(await readFile(new URL('../src/data/games.json', import.meta.url), 'utf8'))
const SOFT = new Set([401, 403, 429])

async function check(game) {
  try {
    const res = await fetch(game.url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; guessworld-link-check)' },
    })
    return { game, status: res.status, ok: res.ok, soft: SOFT.has(res.status) }
  } catch (err) {
    return { game, status: err.name === 'TimeoutError' ? 'timeout' : err.cause?.code ?? err.message, ok: false, soft: false }
  }
}

const results = await Promise.all(games.map(check))
let dead = 0
for (const r of results) {
  if (r.ok) continue
  if (r.soft) console.warn(`warn  ${r.game.id}  ${r.status}  ${r.game.url}`)
  else {
    dead++
    console.error(`DEAD  ${r.game.id}  ${r.status}  ${r.game.url}`)
  }
}
console.log(`${results.length} links checked, ${dead} dead.`)
process.exit(dead ? 1 : 0)
