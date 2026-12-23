import * as T from 'three'
export type ImpactSurface = 'armor'|'wood'|'stone'|'mechanism'|'shield'|'helmet'|'flesh'
export interface Reflection { x: number; w: number; y: number }
export class Weather {
  private rain = new Float32Array(290 * 6)
  private ripples = new Float32Array(60 * 6)
  private steps: { x: number; y: number; age: number }[] = []
  private drops: { x: number; y: number; z: number; speed: number }[] = []
  private rainLines
  private rippleLines

  constructor(scene: T.Scene) {
    const lines = (array: Float32Array, color: number, opacity: number) => {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.BufferAttribute(array, 3).setUsage(T.DynamicDrawUsage))
      geometry.setDrawRange(0, 0)
      const result = new T.LineSegments(geometry, new T.LineBasicMaterial({ color, opacity, transparent: true, depthWrite: false }))
      result.frustumCulled = false
      scene.add(result)
      return result
    }
    this.rainLines = lines(this.rain, 0x839fab, .235)
    this.rippleLines = lines(this.ripples, 0x879d9f, .43)
    for (let i = 0; i < 290; i++) this.drops.push({
      x: Math.random() * 58, y: Math.random() * 27, z: -12 + Math.random() * 13, speed: 8 + Math.random() * 11,
    })
  }

  reset() {
    this.steps.length = 0
    this.rippleLines.geometry.setDrawRange(0, 0)
  }

  disturbance(x: number, y: number) {
    if (this.steps.length === 8) this.steps.shift()
    this.steps.push({ x, y, age: 0 })
  }

  update(time: number, dt: number, x: number, y: number, shelter: number, pools: Reflection[], weather: boolean) {
    const count = !weather ? 0 : shelter === 0 ? 290 : shelter === 1 ? 92 : 32
    for (let i = 0; i < count; i++) {
      const drop = this.drops[i]
      const fall = shelter ? (i * 17.29) % 21 : (drop.y - time * drop.speed % 27 + 27) % 27
      const local = shelter ? (fall - time * (4 + i % 4) % 21 + 21) % 21 : fall
      const rx = shelter ? Math.floor((x - 28 + drop.x) / 1.45) * 1.45 : (drop.x - time * 1.72 % 58 + 58) % 58 + x - 29
      const ry = local + y - 12
      const length = shelter ? .13 : .32 + Math.max(0, drop.z) * .11
      this.rain.set([rx, ry, drop.z, rx + (shelter ? 0 : .11), ry + length, drop.z], i * 6)
    }
    this.rainLines.geometry.setDrawRange(0, count * 2)
    this.rainLines.geometry.attributes.position.needsUpdate = true
    let reflections = 0
    for (const pool of pools) {
      for (let i = 0; i < 18 && reflections < 36; i++) {
        const phase = (time * (.23 + i % 3 * .06) + i * .3901) % 1
        const rx = pool.x + pool.w * ((i * .61803) % 1) + (phase - .5) * .62
        if (Math.abs(rx - x) > 26) continue
        const z = -4.3 + i % 5 * .89
        const ry = pool.y + .076 + (i % 3) * .026
        const size = Math.sin(phase * Math.PI) * (.13 + i % 4 * .205)
        this.ripples.set([rx - size, ry, z, rx + size, ry + .01, z], reflections++ * 6)
      }
    }
    for (let i = this.steps.length - 1; i >= 0; i--) {
      const step = this.steps[i]
      step.age += dt
      if (step.age > .5) { this.steps.splice(i, 1); continue }
      const radius = .17 + step.age * 1.37
      const y = step.y + .065
      this.ripples.set([step.x - radius, y, .69, step.x - radius * .28, y, .69], reflections++ * 6)
      this.ripples.set([step.x + radius * .28, y + .031, .72, step.x + radius, y + .031, .72], reflections++ * 6)
    }
    this.rippleLines.geometry.setDrawRange(0, reflections * 2)
    this.rippleLines.geometry.attributes.position.needsUpdate = true
  }

  dispose(){
    for(const lines of [this.rainLines,this.rippleLines]){
      lines.geometry.dispose()
      lines.material.dispose()
      lines.removeFromParent()
    }
  }
}
