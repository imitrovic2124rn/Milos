const bindings: Record<string, string> = {
  KeyR: 'swap', KeyH: 'bandage', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'jump', KeyJ: 'light', KeyK: 'heavy', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyE: 'use',
  KeyQ: 'guard', KeyS: 'down', ArrowDown: 'down',
  KeyW: 'up', ArrowUp: 'up', ControlLeft: 'slide', ControlRight: 'slide',
}
export function controlText(action: string) {
  return Object.keys(bindings).filter(key => bindings[key] === action && key !== 'ShiftRight' && key !== 'ControlRight')
    .map(key => key.replace(/^Key|^Arrow|Left$/, '')).join(' / ')
}
const actionFor = (code: string) => code === 'Mouse0' ? 'light' : code === 'Mouse2' ? 'heavy' : bindings[code]

// The browser can deliver a complete tap between two simulation ticks.
// Swap sets only on live ticks, so hit stop preserves edges without replaying them.
export class Buttons {
  private codes = new Set<string>()
  private held = new Set<string>()
  private presses = new Set<string>()
  private releases = new Set<string>()
  private pendingDown = new Set<string>()
  private pendingUp = new Set<string>()

  press(code: string) {
    const action = actionFor(code)
    if (!action || this.codes.has(code)) return
    this.codes.add(code)
    if (!this.held.has(action)) this.pendingDown.add(action)
    this.held.add(action)
  }
  release(code: string) {
    if (!this.codes.delete(code)) return
    const action = actionFor(code)
    for (const other of this.codes) if (actionFor(other) === action) return
    this.held.delete(action)
    this.pendingUp.add(action)
  }
  beginStep() {
    const down = this.presses, up = this.releases
    this.presses = this.pendingDown
    this.releases = this.pendingUp
    this.pendingDown = down
    this.pendingUp = up
    down.clear()
    up.clear()
  }
  down(action: string) {
    return this.held.has(action) || (action === 'left' || action === 'right' ||
      action === 'down' || action === 'up' || action === 'guard') && this.presses.has(action)
  }
  released(action: string) { return this.releases.has(action) }
  take(action: string) { return this.presses.delete(action) }
  clear() {
    this.codes.clear()
    this.held.clear()
    this.presses.clear()
    this.releases.clear()
    this.pendingDown.clear()
    this.pendingUp.clear()
  }
}

export class Input extends Buttons {
  constructor(canvas: HTMLElement, active: () => boolean, pause: () => void, debug: (code: string) => void, journal: () => boolean, usePanel: () => boolean) {
    super()
    window.addEventListener('keydown', event => {
      if (!event.repeat && event.code === 'Escape') pause()
      if (!event.repeat && !event.shiftKey && event.code === 'Tab' && journal()) event.preventDefault()
      if (!event.repeat && /^F[2-4]$/.test(event.code) && import.meta.env.DEV) {
        event.preventDefault()
        debug(event.code)
      }
      const action = bindings[event.code]
      if (!event.repeat && action === 'use' && !active() && usePanel()) { event.preventDefault(); return }
      if (!action || !active()) return
      event.preventDefault()
      if (!event.repeat) this.press(event.code)
    })
    window.addEventListener('keyup', event => this.release(event.code))
    canvas.addEventListener('pointerdown', event => {
      if (active() && (event.button === 0 || event.button === 2)) {
        this.press('Mouse' + event.button)
      }
    })
    window.addEventListener('pointerup', event => this.release('Mouse' + event.button))
    window.addEventListener('pointercancel', () => this.clear())
    canvas.addEventListener('contextmenu', event => event.preventDefault())
  }
}
