import * as T from 'three'
import { modelLab } from './modelLab'
import { areas } from './campaign'
import { volume } from './combat'
import type { District } from './district'
import type { Progress } from './save'

interface Commands {
  labActive(open:boolean):void
  area(index: number): void
  respawn(): void
  patrols(): void
  encounter(): void
  inspect(): object
  grant(index: number): void
  step(n: number): void
  progress(): Progress
  metrics(): { geometries: number; textures: number; programs: number; sceneChildren: number }
}

export function debugTools(root: HTMLElement, scene: T.Scene, active: () => District, commands: Commands) {
  let visible = false
  const panel = document.createElement('section')
  panel.className = 'debug-panel'
  panel.hidden = true
  panel.setAttribute('aria-label', 'Development controls')
  const select = document.createElement('select')
  select.setAttribute('aria-label', 'District / Folio')
  areas.forEach((area, index) => select.add(new Option(area.name, String(index))))
  panel.append(select)
  const button = (text: string, run: () => void) => {
    const control = document.createElement('button')
    control.type = 'button'
    control.textContent = text
    control.addEventListener('click', run)
    panel.append(control)
  }
  const { labActive, ...dev } = commands
  let lab:ReturnType<typeof modelLab>|undefined
  button('ASCII Model Lab',()=>{
    if(lab)return
    lab=modelLab(()=>{lab=undefined;labActive(false)})
    labActive(true)
  })
  button('Plate gallery',()=>void import('./gallery').then(m=>m.gallery()))
  button('Go to area', () => commands.area(Number(select.value)))
  button('Reset checkpoint', commands.respawn)
  button('Respawn patrols', commands.patrols)
  button('Restart nearest named fight', commands.encounter)
  button('Grant through folio', () => commands.grant(Number(select.value)))
  const snapshot = document.createElement('pre')
  snapshot.hidden = true
  button('Inspect checkpoint and flags', () => {
    snapshot.textContent = JSON.stringify(commands.inspect(), null, 2)
    snapshot.hidden = false
  })
  panel.append(snapshot)
  root.append(panel)

  const coords = new Float32Array(128 * 24)
  const color = new Float32Array(coords.length)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(coords, 3).setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('color', new T.BufferAttribute(color, 3).setUsage(T.DynamicDrawUsage))
  const lines = new T.LineSegments(geometry, new T.LineBasicMaterial({ vertexColors: true, depthTest: false }))
  lines.frustumCulled = false
  lines.visible = false
  scene.add(lines)
  Object.assign(window, { vesperDev: { ...dev, get world() { return active() } } })

  return {
    get lab(){return lab},
    key(code: string) {
      if (code === 'F3') lines.visible = !lines.visible
      if (code === 'F4') {
        visible = !visible
        panel.hidden = !visible
        select.value = String(active().index)
      }
    },
    draw() {
      if (!lines.visible) return
      let count = 0
      const rect = (l: number, r: number, low: number, high: number, hue: readonly number[]) => {
        const z = 2.6
        coords.set([l, low, z, r, low, z, r, low, z, r, high, z, r, high, z, l, high, z, l, high, z, l, low, z], count * 3)
        for (let i = 0; i < 8; i++) color.set(hue, (count + i) * 3)
        count += 8
      }
      const { player, enemies, solids } = active()
      for (const s of solids) rect(s.x, s.x + s.w, s.y, s.y + s.h, s.oneWay ? [.9, .7, .2] : [.23, .6, .8])
      for (const { b, facing, current } of [player, ...enemies]) {
        rect(b.x - b.width / 2, b.x + b.width / 2, b.y, b.y + b.height, [.32, .91, .45])
        if (current) {
          const v = volume(current.kind, b, facing, current.weapon, current.wave)
          rect(v.left, v.right, v.low, v.high, [1, .35, .22])
        }
      }
      geometry.setDrawRange(0, count)
      geometry.attributes.position.needsUpdate = true
      geometry.attributes.color.needsUpdate = true
    },
  }
}
