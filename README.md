# Guessworld

A directory of browser-based knowledge games: geography, trivia, words, music, movies and more.
Guessworld doesn't host any games. It links you to the original sites.

- **Browse:** search, filter by category, format and price, and sort by popularity, newest or name.
- **Surprise me:** opens a random game when you can't decide.
- **My games:** your most played, starred and recently played games, saved in your browser (localStorage). No account, no tracking, no backend.
- A light theme by default, with a switch for the dark evening theme.

## Run it locally

```sh
npm install
npm run dev        # dev server
npm test           # validates the catalogue + logic
npm run build      # production build into dist/
npm run check-links
```

## Add a game

All games live in [`src/data/games.json`](src/data/games.json). Add an object like this:

```json
{
  "id": "worldle",
  "name": "Worldle",
  "url": "https://worldle.teuteuf.fr",
  "description": "Name the country from its silhouette in six tries.",
  "category": "geography",
  "tags": ["countries", "shapes"],
  "formats": ["daily"],
  "price": "free",
  "account": "none",
  "mobile": true,
  "popularity": 4,
  "addedAt": "2026-12-06"
}
```

| Field | Values |
|---|---|
| `id` | unique, lowercase-kebab-case; used in the page URL |
| `url` | the official site, `https://` only. No articles or lists about the game. |
| `category` | an `id` from [`src/data/categories.json`](src/data/categories.json) |
| `tags` | lowercase-kebab-case words |
| `formats` | any of `daily`, `unlimited`, `timed`, `multiplayer` |
| `price` | `free`, `freemium` or `paid` |
| `account` | `none`, `optional` or `required` |
| `popularity` | 1–5, a hand-set estimate (there's no backend to measure it) |
| `featured` | optional, `true` to show it in Featured on the home page |
| `difficulty` | optional: `easy`, `medium` or `hard` |

Then fetch its site icon and run the tests:

```sh
node scripts/fetch-icons.mjs worldle   # saves public/icons/worldle.* and updates src/data/icons.json
npm test
```

Icons are stored in the repo instead of loaded from the game sites, so visitors' browsers don't contact a game site until they click Play. If no icon can be found, the card shows the game's first letter.

`npm test` It checks every entry and fails on typos, duplicate ids or URLs, and unknown categories.

To add a category, add it to `categories.json` with a name and colour, plus at least one game that uses it.

## Deploy

Push to `main`. The **Deploy to GitHub Pages** workflow tests, builds and publishes `dist/`.
In the repo settings, set **Pages → Source** to **GitHub Actions** once.

The site uses hash URLs (`/#/game/worldle`) and a relative base path, so it works under any repo name with no config.

The **Check game links** workflow runs every Monday and on pull requests that change `games.json`.
