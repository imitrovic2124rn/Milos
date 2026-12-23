import * as T from 'three'
import type { TowerStage } from './towerState'

const iron = new T.MeshLambertMaterial({ color: 0x66594c })
const towerStone = new T.MeshLambertMaterial({ color: 0x394950 })
const cap = new T.MeshLambertMaterial({ color: 0x53646c, emissive: 0x273942, emissiveIntensity: .26 })
const workedIron = new T.MeshBasicMaterial({ color: 0x535e63 })
const warm = new T.MeshBasicMaterial({ color: 0xb57a48 })
const dim = new T.MeshBasicMaterial({ color: 0x665741 })

export function towerArt(tower: T.Group, standAlone = false) {
  const box = new T.BoxGeometry(1, 1, 1)
  const part = (parent: T.Group, material: T.Material, x: number, y: number, z: number, w: number, h: number, d: number,
    shape: T.BufferGeometry = box, angle = 0) => {
    const mesh = new T.Mesh(shape, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    mesh.rotation.z = angle
    parent.add(mesh)
    return mesh
  }
  if (standAlone) {
    const crown = new T.CylinderGeometry(.43, 1, 1, 12)
    part(tower, towerStone, 0, -.6, 0, 7.5, 9.2, 4.3)
    part(tower, cap, 0, 4.05, 0, 8.3, .6, 4.6)
    for (const sign of [-1, 1]) {
      part(tower, towerStone, sign * 3.22, 6.24, -.2, .64, 4.22, 2.24)
      part(tower, cap, sign * 3.61, 10.12, -.3, 1.17, 1.25, 2)
      part(tower, towerStone, sign * 3.61, 5, -.3, .56, 9.91, 2)
      for (let i = 0; i < 5; i++) {
        const angle = (i + .45) * Math.PI / 10
        part(tower, i % 2 ? towerStone : cap, sign * Math.cos(angle) * 2.98, 7.75 + Math.sin(angle) * 2.05,
          -.4, 1.03, .61, 1.7, box, -sign * Math.atan2(2.05 * Math.cos(angle), 2.98 * Math.sin(angle)))
      }
    }
    part(tower, iron, 0, 6.22, -.45, 1.55, 2.62, 1.43, crown)
    part(tower, iron, 0, 4.85, -.4, .28, .55, .28)
    part(tower, cap, 0, 10.59, -.65, 4.68, 3.75, 2.8, crown)
    part(tower, iron, 0, 13.1, -.65, .15, 1.7, .15)
  }
  const lamps = [-1, 1].map(side => part(tower, warm, side * 2.12, 5.20, .46, .23, .40, .18))
  const chains = [-1, 1].map(side => {
    const line = new T.Group()
    line.position.set(side * 1.38, 7.56, .17)
    tower.add(line)
    for (let i = 0; i < 9; i++) part(line, iron, 0, -.28 * i, 0, i % 2 ? .094 : .18, .18, .098, box, side * .2)
    return line
  })
  const hammer = new T.Group()
  hammer.position.set(2.91, 6.42, .52)
  tower.add(hammer)
  part(hammer, iron, -.61, 0, 0, 1.25, .12, .14)
  part(hammer, workedIron, -1.15, 0, 0, .34, .34, .25)

  return (stage: TowerStage, time: number, warning: number, reduced: boolean) => {
    lamps.forEach((lamp, i) => {
      lamp.visible = stage !== 0 && (stage !== 4 || i === 0)
      lamp.material = stage === 4 ? dim : warm
    })
    chains.forEach((line, i) => {
      line.visible = stage >= 1
      const running = stage === 2 || stage === 3
      line.position.y = 7.56 + (running ? Math.sin(time * 1.55 + i * Math.PI) * .28 : -.2)
      line.rotation.z = running ? Math.sin(time * 1.21 + i) * .06 : 0
    })
    hammer.visible = stage >= 2
    hammer.rotation.z = stage === 4 ? .42 : stage === 3 ? -.50 + (reduced ? 0 : warning * .46) : -.12
  }
}
