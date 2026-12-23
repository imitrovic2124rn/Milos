import * as T from 'three'

export const emphasisLayer = 11

// Alpha packs tag and depth. Non-emissive materials can carry the
// projected pivot and angle of a moving batch in the unused RGB channels.
const profiles = {
  player:       { tag: 1, color: 0xc5def1, energy: .27 },
  friendly:     { tag: 2, color: 0xdfb782, energy: .27 },
  combatant:    { tag: 3, color: 0x9fadb2, energy: 0 },
  interactable: { tag: 4, color: 0xe7af6c, energy: .31 },
  collectible:  { tag: 5, color: 0xf5db9b, energy: .36, rate: 1.7, pulse: .13 },
  checkpoint:   { tag: 6, color: 0xebad71, energy: .31 },
  warning:      { tag: 7, color: 0xf0ae79, energy: .43 },
  impact:       { tag: 8, color: 0xe2dacf, energy: .32 },
  metal:        { tag: 15, color: 0, energy: 0 },
  timber:       { tag: 9, color: 0, energy: 0 },
  growth:       { tag: 10, color: 0, energy: 0 },
  water:        { tag: 11, color: 0, energy: 0 },
  cloth:        { tag: 12, color: 0, energy: 0 },
  fabric:       { tag: 13, color: 0, energy: 0 },
  playerCloth:  { tag: 14, color: 0xc5def1, energy: .18 },
} as const

export type EmphasisKind = keyof typeof profiles
export interface Emphasis { kind: EmphasisKind; strength: number; tint?: T.Color; actor?: boolean }

export function emphasize(mesh: T.Mesh, kind: EmphasisKind, strength = 1, tint?: number, actor = false) {
  const feature: Emphasis = { kind, strength, tint: tint === undefined ? undefined : new T.Color(tint), actor }
  mesh.userData.emphasis = feature
  mesh.layers.enable(emphasisLayer)
  return feature
}

const colors = new Map(Object.entries(profiles).map(([kind, profile]) => [kind, new T.Color(profile.color)]))

export function emphasisMaterial(depth: T.DepthTexture, size: T.Vector2) {
  const material = new T.ShaderMaterial({
    uniforms: {
      sceneDepth: { value: depth }, maskSize: { value: size },
      ink: { value: new T.Color(0) }, tag: { value: 0 },
    },
    blending: T.NoBlending,
    vertexShader: `
      uniform float tag;
      flat varying vec3 anchor;
      void main() {
        anchor = vec3(0.);
        bool geometry = (tag >= 9. && tag <= 11.) || tag == 13. || tag == 15.;
        if (geometry && (any(notEqual(modelMatrix[3].xy,vec2(0.))) || modelMatrix[0].y != 0.)) {
          anchor.xy = (projectionMatrix * modelViewMatrix[3]).xy * .5;
          anchor.z = atan(modelMatrix[0].y,modelMatrix[0].x);
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D sceneDepth;
      uniform vec2 maskSize;
      flat varying vec3 anchor;
      uniform vec3 ink;
      uniform float tag;
      void main() {
        float depth = texture2D(sceneDepth, gl_FragCoord.xy / maskSize).r;
        if (gl_FragCoord.z > depth + 0.00085 || tag < 1.0) discard;
        gl_FragColor = vec4(ink + anchor, (tag + gl_FragCoord.z) / 16.0);
      }
    `,
  })
  let time = 0
  material.onBeforeRender = (_renderer, _scene, _camera, _geometry, object) => {
    const mark = object.userData.emphasis as Emphasis
    const profile = profiles[mark.kind]
    const pulse = 'rate' in profile ? 1 + Math.sin(time * profile.rate) * profile.pulse : 1
    material.uniforms.ink.value.copy(mark.tint ?? colors.get(mark.kind)!).multiplyScalar(profile.energy * pulse * Math.max(0, mark.strength))
    material.uniforms.tag.value = mark.strength > .001 || profile.tag <= 3 || profile.tag >= 9 ? profile.tag : mark.actor ? 3 : 0
    material.uniformsNeedUpdate = true
  }
  return { material, clock(value: number) { time = value } }
}

export function distantLightning(time: number, shelter: number, reduced: boolean) {
  if (reduced || shelter > 0 || time < 9) return 0
  const age = (time - 9) % 39.7
  const roll = (peak: number, width: number) => Math.max(0, 1 - Math.abs(age - peak) / width) ** 2
  return roll(.26, .25) * .62 + roll(.62, .36) * .29
}
