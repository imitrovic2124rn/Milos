import project from '../package.json'

const build = import.meta.url.match(/\/assets\/(index-[\w-]+)\.js/)?.[1] ?? import.meta.env.MODE

interface Entry { at: number; event: string; detail?: string }
interface Fault { at: number; kind: string; source: string; line?: number }

function pushRecent<T>(list: T[], value: T, limit: number) {
  list.push(value)
  if (list.length > limit) list.shift()
}

export class BugReport {
  private readonly recent: Entry[] = []
  private readonly errors: Fault[] = []
  private state: () => object = () => ({ mode: 'initializing' })

  constructor() {
    window.addEventListener('error', event => this.recordError(event.filename, event.error, event.lineno))
    window.addEventListener('unhandledrejection', event => this.recordError(event.reason?.stack, event.reason))
  }

  private recordError(location: unknown, problem: unknown, line?: number) {
    const path = typeof location === 'string' ? location.match(/\b(?:src\/[a-zA-Z0-9-]+\.ts|assets\/index-[a-zA-Z0-9_-]+\.js)\b/) : null
    if (!path) return
    const name = problem instanceof Error && /^[A-Za-z]{1,30}Error$/.test(problem.name) ? problem.name : 'Error'
    pushRecent(this.errors, { at: Date.now(), kind: name, source: path[0], line: line || undefined }, 8)
  }

  context(state: () => object) { this.state = state }

  event(event: string, detail?: string) { pushRecent(this.recent, { at: Date.now(), event, detail }, 20) }

  snapshot() {
    let state: object
    try { state = this.state() } catch { state = { mode: 'unavailable' } }
    return { format: 1, game: 'Vesper Underwater', version: project.version, build,
      created: new Date().toISOString(), state, reproduction: this.recent, errors: this.errors }
  }

  download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(this.snapshot(), null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'vesper-bug-report.json'
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  }
}
