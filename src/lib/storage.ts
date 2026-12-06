import { useCallback, useSyncExternalStore } from 'react'

// One tiny store over localStorage so every component using the same key stays in sync.
const listeners = new Set<() => void>()
const cache = new Map<string, { raw: string | null; value: unknown }>()
const memory = new Map<string, string>() // used when localStorage is blocked (private mode etc.)

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null
  } catch {
    return memory.get(key) ?? null
  }
}

function snapshot<T>(key: string, fallback: T): T {
  const raw = readRaw(key)
  const hit = cache.get(key)
  if (hit && hit.raw === raw) return hit.value as T
  let value: unknown = fallback
  if (raw != null) {
    try {
      value = JSON.parse(raw)
    } catch {
      /* corrupt value: fall back */
    }
  }
  cache.set(key, { raw, value })
  return value as T
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  window.addEventListener('storage', fn) // other tabs
  return () => {
    listeners.delete(fn)
    window.removeEventListener('storage', fn)
  }
}

export function useStored<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(subscribe, () => snapshot(key, fallback))
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const v = typeof next === 'function' ? (next as (p: T) => T)(snapshot(key, fallback)) : next
      const raw = JSON.stringify(v)
      memory.set(key, raw)
      try {
        localStorage.setItem(key, raw)
      } catch {
        /* storage full or blocked: memory copy keeps this session working */
      }
      listeners.forEach((l) => l())
    },
    // fallback only matters for the first read; key identifies the slot
    [key],
  )
  return [value, set] as const
}

export function useLibrary() {
  const [favorites, setFavorites] = useStored<string[]>('gw:favorites', [])
  const [recent, setRecent] = useStored<string[]>('gw:recent', [])

  return {
    favorites,
    recent,
    isFavorite: (id: string) => favorites.includes(id),
    toggleFavorite: (id: string) =>
      setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])),
    /** Called when the player opens a game: moves it to the front of recently played. */
    recordPlay: (id: string) => setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 12)),
  }
}
