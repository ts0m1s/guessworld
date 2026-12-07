import { useEffect, useId, useRef } from 'react'
import { useStored } from '../lib/storage'

// A lamp pull hanging from the top of the header (ported from the portfolio's rope).
// Click it, or drag it down and let go, to switch the theme. It's simulated as a pendulum (angle)
// with a springy cord (stretch); every tug, swing and drag moves the same state, so it can be
// grabbed at any moment and always settles on its own.

const STRETCH = { stiffness: 170, damping: 14 }
const SWING = { stiffness: 38, damping: 2.6 }
const MOVED = 4 // px of movement before a press counts as a drag
const THRESHOLD = 28 // px of stretch needed for a drag to switch the theme
const MAX_STRETCH = 90
const MAX_ANGLE = 0.35 // radians
const AT_REST = 0.002

type Theme = 'light' | 'dark'

/** Switch theme with a circular reveal spreading out from the lamp's knob. */
function switchTheme(origin: Element, save: (t: Theme) => void) {
  const root = document.documentElement
  if (root.classList.contains('theme-switching')) return // let a running reveal finish
  const next: Theme = root.classList.contains('dark') ? 'light' : 'dark'
  const apply = () => {
    root.classList.toggle('dark', next === 'dark') // CSS variables do the rest, so this repaints at once
    save(next)
  }

  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply()

  const box = origin.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  root.classList.add('theme-switching')
  const transition = document.startViewTransition(apply)
  transition.ready.then(() =>
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.65, 0, .35, 1)', pseudoElement: '::view-transition-new(root)' },
    ),
  )
  transition.finished.finally(() => root.classList.remove('theme-switching'))
}

export function Lamp() {
  const [theme, setTheme] = useStored<string>('gw:theme', 'light')
  const dark = theme === 'dark' // anything else (incl. older saved values) means light
  const swingRef = useRef<HTMLDivElement>(null)
  const pullRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const maskId = `lamp-mask-${useId()}` // the header and home-page lamps can both be mounted

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  useEffect(() => {
    const swing = swingRef.current!
    const pull = pullRef.current!
    const button = buttonRef.current!
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
    const s = { stretch: 0, stretchSpeed: 0, angle: 0, angleSpeed: 0, frame: 0, last: 0 }
    let ignoreClicksUntil = 0 // the click that ends a drag is not a tug

    const draw = () => {
      // At rest, leave no transform behind so a settled rope draws exactly like a fresh one.
      const resting = !s.angle && !s.stretch
      swing.style.transform = resting ? '' : `rotate(${s.angle}rad)`
      pull.style.transform = resting ? '' : `translateY(${s.stretch}px)`
    }
    const atRest = () =>
      Math.abs(s.angle) < AT_REST && Math.abs(s.angleSpeed) < AT_REST * 4 && Math.abs(s.stretch) < 0.2 && Math.abs(s.stretchSpeed) < 1
    const step = (now: number) => {
      const dt = Math.min((now - s.last) / 1000, 1 / 30) // clamp so a stalled frame can't throw the rope
      s.last = now
      s.stretchSpeed += (-STRETCH.stiffness * s.stretch - STRETCH.damping * s.stretchSpeed) * dt
      s.stretch += s.stretchSpeed * dt
      s.angleSpeed += (-SWING.stiffness * s.angle - SWING.damping * s.angleSpeed) * dt
      s.angle += s.angleSpeed * dt
      if (atRest()) {
        s.stretch = s.stretchSpeed = s.angle = s.angleSpeed = 0
        s.frame = 0
      } else s.frame = requestAnimationFrame(step)
      draw()
    }
    const settle = () => {
      if (reduceMotion.matches) {
        s.stretch = s.stretchSpeed = s.angle = s.angleSpeed = 0
        return draw()
      }
      if (s.frame) return
      s.last = performance.now()
      s.frame = requestAnimationFrame(step)
    }
    const save = (t: Theme) => setTheme(t)

    const onClick = () => {
      if (performance.now() < ignoreClicksUntil) return
      // A quick pull: the cord stretches and the lamp swings a little to one side.
      s.stretchSpeed += 420
      s.angleSpeed += (Math.random() < 0.5 ? -1 : 1) * 0.35
      settle()
      switchTheme(button, save)
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      const startX = event.clientX
      const startY = event.clientY
      const startStretch = s.stretch
      const length = swing.offsetHeight
      let dragged = false
      const done = new AbortController()
      button.setPointerCapture(event.pointerId)

      const move = (e: PointerEvent) => {
        const x = e.clientX - startX
        const y = e.clientY - startY
        if (!dragged) {
          if (Math.hypot(x, y) < MOVED) return
          dragged = true
          cancelAnimationFrame(s.frame)
          s.frame = 0
          s.stretchSpeed = s.angleSpeed = 0
        }
        // The further it's pulled, the harder it gets, and it can't be pushed far upwards.
        const pulled = Math.max(-12, startStretch + y)
        s.stretch = pulled > 0 ? MAX_STRETCH * (1 - Math.exp(-pulled / MAX_STRETCH)) : pulled
        s.angle = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, -Math.atan2(x, length + s.stretch)))
        draw()
      }
      const release = () => {
        done.abort()
        if (!dragged) return // a plain press: the click handler tugs
        ignoreClicksUntil = performance.now() + 350
        if (s.stretch >= THRESHOLD) switchTheme(button, save)
        settle()
      }
      button.addEventListener('pointermove', move, { signal: done.signal })
      button.addEventListener('pointerup', release, { signal: done.signal })
      button.addEventListener('pointercancel', release, { signal: done.signal })
    }

    button.addEventListener('click', onClick)
    button.addEventListener('pointerdown', onPointerDown)
    return () => {
      button.removeEventListener('click', onClick)
      button.removeEventListener('pointerdown', onPointerDown)
      cancelAnimationFrame(s.frame)
    }
  }, [setTheme])

  return (
    <div className="rope-frame" onDragStart={(e) => e.preventDefault()}>
      <div className="rope" ref={swingRef}>
        <div className="rope__pull" ref={pullRef}>
          <span className="rope__cord" aria-hidden="true" />
          <button
            ref={buttonRef}
            type="button"
            className="theme-toggle"
            aria-label={dark ? 'Turn the lights on' : 'Turn the lights off'}
            title="Pull me"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <mask id={maskId}>
                <rect width="24" height="24" fill="#fff" />
                <circle className="theme-toggle__cut" cx="12" cy="12" r="7" fill="#000" />
              </mask>
              <circle className="theme-toggle__core" cx="12" cy="12" r="9" fill="currentColor" mask={`url(#${maskId})`} />
              <path
                className="theme-toggle__rays"
                d="M12 .5v2.2M12 21.3v2.2M3.9 3.9l1.6 1.6M18.5 18.5l1.6 1.6M.5 12h2.2M21.3 12h2.2M3.9 20.1l1.6-1.6M18.5 5.5l1.6-1.6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
