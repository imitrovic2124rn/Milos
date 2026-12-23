import { columns, courseHeight, courses } from './worldGlyphs'
import { Press } from './press'
import * as T from 'three'
import { firelight } from './carving'
import { clamp } from './collision'
import { emphasisLayer, emphasisMaterial } from './emphasis'
import type { ScreenPoint } from './actorHud'

function glyphAtlas() {
  // Stone, burnished steel, timber, growth, water and pleated fabric.
  const ramps = [
    " .,:;i+~=oxz[]#%MW",
    " .:/|()<>cxOX#%@W",
    " .-:!|/iIlrtkH#W",
    " .,';!|vyfrxYV",
    " ._-=~~=+zcs#",
    " .:'!/|ilt(){}nmuHW",
  ]
  const canvas = document.createElement('canvas')
  const w = 24
  const h = 32
  const count = columns
  canvas.width = w * count
  const rows = ramps.length + courses.length * courseHeight + 1
  canvas.height = h * rows
  const ctx = canvas.getContext('2d')!
  ctx.font = 'bold 29px Consolas, monospace'
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = .85
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff'
  ramps.forEach((ramp, row) => {
    for (let i = 0; i < count; i++)
      ctx.fillText(ramp[Math.floor(i * (ramp.length - 1) / (count - 1))], (i + .5) * w, h * (row + .52), w - 3)
  })
  courses.forEach((bank, material) => bank.forEach((line, j) => {
    const y = (ramps.length + material * courseHeight + j + .5) * h
    for (let i = 0; i < line.length; i++) {
      if (line[i] === ' ') continue
      ctx.fillText(line[i], (i + .5) * w, y, w - 4)
      ctx.strokeText(line[i], (i + .5) * w, y, w - 4)
    }
  }))
  // One quiet masonry course for distant ironwork and vaults.
  const recess='   .    -    :  .    --    .    '
  for(let i=0;i<recess.length;i++)ctx.fillText(recess[i],(i+.5)*w,(rows-.48)*h,w-4)
  const atlas = new T.CanvasTexture(canvas)
  atlas.minFilter = T.LinearMipmapLinearFilter
  return { atlas, count, rows }
}

export class View {
  readonly renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  readonly scene = new T.Scene()
  readonly camera = new T.OrthographicCamera(-14, 14, 7, -7, .1, 94)
  private output = new T.Scene()
  private screen = new T.Camera()
  private depth = new T.DepthTexture(1, 1, T.UnsignedIntType)
  private press=new Press()
  get surfaceStats(){return {...this.press.solid.stats,spatial:{...this.press.spatial.stats}}}
  private target = new T.WebGLRenderTarget(1, 1, { depthTexture: this.depth })
  private mask = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter })
  private maskSize = new T.Vector2(1, 1)
  private selective = emphasisMaterial(this.depth, this.maskSize)
  private canGlow: boolean
  private maskBackground = new T.Color(0)
  private material: T.ShaderMaterial
  private screenGeometry = new T.PlaneGeometry(2, 2)
  private size = new T.Vector2()
  private projected = new T.Vector3()
  private x = 8.7
  private y = 3.15
  private look = 0
  private pixelRatio = 0
  private width = 0
  private height = 0
  private aspect = 1
  private bounds = { width: 155, bottom: -11, top: 12 }
  raw = false

  constructor(parent: HTMLElement) {
    this.renderer.outputColorSpace = T.SRGBColorSpace
    this.canGlow = this.renderer.extensions.has('EXT_color_buffer_float')
    this.renderer.domElement.setAttribute('aria-label', 'Vesper Underwater game view')
    parent.prepend(this.renderer.domElement)
    this.scene.background = new T.Color(0x171916)
    this.scene.fog = new T.FogExp2(0x252620, .020)
    this.scene.add(new T.HemisphereLight(0xe5e3d9, 0x53483e, 1.67))
    const key = new T.DirectionalLight(0xffedce, 2.24)
    key.position.set(-10, 15, 10)
    this.scene.add(key)
    const rim = new T.DirectionalLight(0xa4bbc6, 1.58)
    rim.position.set(7, 4, -11)
    this.scene.add(rim)
    const glyphs = glyphAtlas()
    this.material = new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: {
        image: { value: this.target.texture }, atlas: { value: glyphs.atlas },
        lane: { value: new T.Vector2() },
        altitude: { value: 0 }, origin: { value: new T.Vector2() }, dimensions: { value: this.size }, cell: { value: new T.Vector2() },
        brightness: { value: 1 }, count: { value: glyphs.count },
        emission: { value: this.mask.texture }, sceneDepth: { value: this.depth },
        glow: { value: 0 }, pixel: { value: new T.Vector2() },
        hybrid: { value: this.canGlow ? 1 : 0 }, coarse: { value: 0 }, rows: { value: glyphs.rows },
      },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D image;
        uniform sampler2D atlas;
        uniform vec2 lane;
        uniform float altitude;
        uniform vec2 origin;
        uniform vec2 dimensions;
        uniform vec2 cell;
        uniform float brightness;
        uniform float count;
        uniform sampler2D emission;
        uniform sampler2D sceneDepth;
        uniform float glow;
        uniform vec2 pixel;
        uniform float hybrid;
        uniform float coarse;
        uniform float rows;
        // The opaque black mask clear has alpha 1. Only tags 1..15 are geometry.
        float kind(vec4 mark) { return mark.a >= .995 ? 0.0 : floor(mark.a * 16.0); }
        bool materialTag(float id) {
          return (id >= 9. && id <= 11.) || id == 13. || id == 15.;
        }
        float actor(vec4 mark) {
          float id = kind(mark);
          return float(id >= 1.0 && (id <= 3.0 || id == 7.0 || id == 12.0 || id == 14.0));
        }

        vec4 visibleMark(vec2 uv, float receiver) {
          vec4 mark = texture2D(emission, uv);
          // In the upper half of RGBA16F, unpacking depth from alpha
          // rounds by up to 1/256. Only allow that error on surface ink.
          float tolerance = materialTag(kind(mark)) ? .004 : .0017;
          return mark * float(fract(mark.a * 16.0) < receiver + tolerance);
        }
        vec3 rimAt(vec2 uv, vec2 physical, float receiver) {
          vec4 mark = visibleMark(uv + physical * pixel, receiver);
          return mark.rgb * float(kind(mark) == 1.0 || kind(mark) == 2.0 || kind(mark) == 14.0);
        }
        float stamp(float index, float row, vec2 cellUV) {
          // Explicit mip avoids deriving the footprint across cell boundaries.
          float lod = clamp(log2(21. / cell.x), 0., 2.5);
          return textureLod(atlas, vec2((index + mix(.025,.975,cellUV.x)) / count,
            (rows - row - 1. + mix(.025,.975,cellUV.y)) / rows), lod).a;
        }
        vec3 spill(vec2 uv, vec2 delta, float distance, float receiver) {
          vec4 mark = texture2D(emission, uv + delta * pixel);
          float encoded = mark.a * 16.0;
          float id = floor(encoded);
          if (materialTag(id)) return vec3(0.);
          float radius = id == 5.0 ? 6.0 : (id <= 2.0 || id == 6.0 ? 5.0 : (id == 8.0 ? 3.0 : 4.0));
          float separation = fract(encoded) - receiver;
          return mark.rgb * (1.0 - smoothstep(0.001, 0.002, separation))
            * (1.0 - smoothstep(0.4, max(0.41, radius + 0.6), distance));
        }
        void main() {
          vec2 grid = (gl_FragCoord.xy + origin) / cell;
          vec2 center = ((floor(grid) + 0.5) * cell - origin) / dimensions;
          vec2 tile = cell / dimensions;
          float detail = 0.0;
          if (hybrid > 0.0 && coarse > 0.0) {
            vec2 corner = tile * 0.31;
            detail = max(actor(texture2D(emission, center)), max(
              max(actor(texture2D(emission, center + corner)), actor(texture2D(emission, center - corner))),
              max(actor(texture2D(emission, center + vec2(corner.x, -corner.y))),
                  actor(texture2D(emission, center + vec2(-corner.x, corner.y))))));
            if (detail > 0.0) {
              grid *= 2.0;
              tile *= 0.5;
              center = (floor(grid) + 0.5) * tile - origin / dimensions;
            }
          }
          vec2 margin = tile * 0.26;
          vec3 color = texture2D(image, center).rgb * 0.50;
          color += texture2D(image, center + vec2(margin.x, 0.0)).rgb * 0.125;
          color += texture2D(image, center - vec2(margin.x, 0.0)).rgb * 0.125;
          color += texture2D(image, center + vec2(0.0, margin.y)).rgb * 0.125;
          color += texture2D(image, center - vec2(0.0, margin.y)).rgb * 0.125;
          vec3 ink = pow(max(color, vec3(0.001)), vec3(0.41));
          float cellDepth = texture2D(sceneDepth, center).r;
          // The orthographic depth buffer is linear. Keep the deck, its
          // edging, actors and fittings in front of the falloff.
          float behind = cellDepth * lane.y - lane.x;
          float distant = smoothstep(1.7, 9., behind);
          ink = mix(ink, vec3(dot(ink, vec3(0.2126, 0.7152, 0.0722))), distant * 0.37) * (1.0 - distant * 0.15);
          float luminance = dot(ink, vec3(0.2126, 0.7152, 0.0722));
          float glyphBrightness = brightness;
          vec3 focus = vec3(0.0);
          vec3 halo = vec3(0.0);
          vec3 edge = vec3(0.0);
          float surface = 0.0;
          vec3 anchor = vec3(0.);
          if (hybrid > 0.0) {
            vec2 uv = gl_FragCoord.xy / dimensions;
            float receiver = texture2D(sceneDepth, uv).r;
            vec4 mark = visibleMark(uv, receiver);
            vec4 centered = visibleMark(center, cellDepth);
            surface = kind(centered);
            if (materialTag(surface)) anchor = centered.rgb;
            glyphBrightness = mix(brightness, max(0.99, brightness), actor(centered));
            if (actor(mark) < 0.5) {
              edge = max(max(rimAt(uv, vec2(1.15, 0.0), receiver), rimAt(uv, vec2(-1.15, 0.0), receiver)),
                max(rimAt(uv, vec2(0.0, 1.15), receiver), rimAt(uv, vec2(0.0, -1.15), receiver))) * (0.30 + glow * 0.13);
            }
            edge += mark.rgb * float(kind(mark) == 8.0) * (0.07 + glow * 0.12);
          }
          if (glow > 0.0) {
            float depth = cellDepth;
            focus = spill(center, vec2(0.0), 0.0, depth);
            halo += spill(center, vec2( 3.2, 0.0), 3.2, depth);
            halo += spill(center, vec2(-3.2, 0.0), 3.2, depth);
            halo += spill(center, vec2(0.0,  3.2), 3.2, depth);
            halo += spill(center, vec2(0.0, -3.2), 3.2, depth);
            halo += spill(center, vec2( 3.2, 3.2), 4.52, depth);
            halo += spill(center, vec2(-3.2, 3.2), 4.52, depth);
            halo += spill(center, vec2( 3.2,-3.2), 4.52, depth);
            halo += spill(center, vec2(-3.2,-3.2), 4.52, depth);
            halo = max(halo * 0.32 - focus * 0.36, vec3(0.0)) * glow;
            focus *= glow;
          }
          float row = 0.0;
          float threshold = 0.086;
          if (surface >= 1.0 && surface <= 3.0) { row = surface == 2.0 ? 5.0 : 1.0; threshold = 0.11; }
          if (surface == 9.0) { row = 2.0; threshold = 0.135; }
          if (surface == 10.0) { row = 3.0; threshold = 0.16; }
          if (surface == 11.0) { row = 4.0; threshold = 0.10; }
          if (surface >= 12.0 && surface <= 14.0) { row = 5.0; threshold = surface == 13.0 ? 0.17 : 0.13; }
          if (surface >= 4.0 && surface <= 8.0) { row = 1.0; threshold = 0.11; }
          if (surface == 15.) row = 1.;
          // Use the near side of a depth step for the engraved lip. Keep the
          // colour sample and the glyph on the same side of an occluder.
          vec2 uv = gl_FragCoord.xy / dimensions;
          float z = texture2D(sceneDepth, uv).r;
          float lip = max(texture2D(sceneDepth, uv + vec2(0., pixel.y * 1.35)).r,
                          texture2D(sceneDepth, uv - vec2(pixel.x, 0.)).r);
          float wall = smoothstep(2.8, 8.6, z * lane.y - lane.x);
          float cut = smoothstep(.001, .009, lip - z) * (1. - wall * .56);
          float figure = float(surface == 1. || surface == 2. || surface == 3. ||
                               surface == 7. || surface == 12. || surface == 14.);
          float light = max(0., luminance - threshold);
          float level = clamp(light * mix(1.36, 1.22, figure) * glyphBrightness + length(halo) * .28, 0., 1.);
          float index = floor(level * (count - 1.) + .5);
          bool course = (surface == 0. && luminance < .66) || materialTag(surface);
          // Rotate the print with the wheel and translate it on a rising
          // gate or sluice. Do not rotate screen samples, depth or the HUD.
          if (any(notEqual(anchor, vec3(0.)))) {
            vec2 p = gl_FragCoord.xy - (anchor.xy + .5) * dimensions;
            float c = cos(anchor.z), s = sin(anchor.z);
            grid = (mat2(c,-s,s,c) * p) / cell;
          }
          if (course) {
            vec2 at = floor(grid);
            // Offset successive courses by a fixed number of characters.
            const float height = ${courseHeight}.;
            index = mod(at.x + 7. * floor(at.y / height), count);
            row = ${courses.length}. + (row + 1.) * height - 1. - mod(at.y, height);
            if (behind > 6.2 && (surface == 0. || surface == 15.)) {
              index = mod(at.x + 11. * at.y, count);
              row = rows - 1.;
            }
          }
          float glyph = smoothstep(.085, .75, stamp(index, row, fract(grid)));
          vec3 tint = mix(vec3(luminance), ink, .94);
          float stone = float(surface == 0.);
          float relief = smoothstep(.092, .27, luminance);
          float haze = smoothstep(.295, .466, cellDepth);
          float backing = smoothstep(.245, .305, cellDepth);
          if (course) {
            // Leave dark joints and deep recesses unprinted. Nearby metal,
            // water and foliage hold their own ink even with glow disabled.
            float lit = mix(smoothstep(.08, .216, luminance), smoothstep(.109, .241, luminance), stone);
            glyph *= lit * (1. - .77 * haze) * (1. - .56 * backing);
          }
          vec3 base = vec3(.019, .019, .018) + tint * (.085 + relief * (.32 + .105 * figure)) * brightness;
          vec3 printInk = (tint * (1.16 + .16 * figure) * glyphBrightness + focus * .18 + halo * .23) * glyph;
          float same = 1. - smoothstep(.004, .012, abs(z - cellDepth));
          vec3 local = pow(texture2D(image, uv).rgb, vec3(.45));
          // Restore continuous light across large cells while retaining
          // dark paper beneath the type, particularly at the coarsest setting.
          base = mix(base, .019 + local * .405 * brightness, .34 * relief);
          base += vec3(.018, .024, .024) * haze * stone;
          vec3 paper = mix(.018 + local * .35 * brightness, base + printInk, same);
          // Suppress bright backing edges in the local full-resolution
          // sample too. Keep the warm apertures and lantern cores.
          float quiet = wall * (1. - smoothstep(.36, .72, luminance));
          paper = mix(paper,vec3(dot(paper,vec3(.299,.587,.114))),quiet*.36)*(1.-quiet*.08);
          if (z > .999) {
            paper = mix(vec3(.037, .044, .046), mix(vec3(.059, .054, .046), vec3(.127, .146, .146), smoothstep(-6., 3., altitude)),
              1. - smoothstep(.18, .95, uv.y)) * brightness
              + max(local - vec3(.138), vec3(0.)) * .56 * brightness;
          }
          gl_FragColor = vec4(paper + local * cut * .56 * brightness + halo * .16 * same + edge, 1.0);
        }
      `,
    })
    const quad = new T.Mesh(this.screenGeometry, this.material)
    quad.frustumCulled = false
    this.output.add(quad)
  }

  reduced=false
  private peek = 0
  get center() { return { x: this.x, y: this.y - this.peek } }
  get viewport() { return { width: this.width, height: this.height } }

  project(x: number, y: number, z: number, out: ScreenPoint) {
    const p = this.projected.set(x, y, z).project(this.camera)
    out.x = (p.x * .5 + .5) * this.width
    out.y = (.5 - p.y * .5) * this.height
    return p.z >= -1 && p.z <= 1 && p.x > -1 && p.x < 1 && p.y > -1 && p.y < 1
  }

  setBounds(width: number, bottom: number, top: number) {
    this.bounds = { width, bottom, top }
  }

  jumpTo(x: number, y: number) {
    this.x = clamp(x + 1.9, 8.7, this.bounds.width - 8.7)
    this.y = y + 3.1
    this.look = 0
    this.peek = 0
  }

  render(x: number, y: number, vx: number, dt: number, shake: number, time: number, cellSize: number,
    brightness: number, glow: number, lower = 0, threatX?: number) {
    glow = this.canGlow ? glow : 0
    firelight.opacity = glow * .385
    const viewport = this.renderer.domElement.parentElement!
    const width = Math.max(1, viewport.clientWidth)
    const height = Math.max(1, viewport.clientHeight)
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    if (width !== this.width || height !== this.height || ratio !== this.pixelRatio) {
      this.width = width
      this.height = height
      this.pixelRatio = ratio
      this.aspect = width / height
      this.renderer.setPixelRatio(ratio)
      this.renderer.setSize(width, height, false)
      this.renderer.getDrawingBufferSize(this.size)
      this.target.setSize(this.size.x, this.size.y)
      this.maskSize.set(Math.max(1, Math.ceil(this.size.x * .5)), Math.max(1, Math.ceil(this.size.y * .5)))
      this.mask.setSize(this.maskSize.x, this.maskSize.y)
      this.material.uniforms.pixel.value.set(ratio / this.size.x, ratio / this.size.y)
      const half = Math.max(6.7, 5.4 / this.aspect)
      this.camera.left = -half * this.aspect
      this.camera.right = half * this.aspect
      this.camera.top = half
      this.camera.bottom = -half
      this.camera.updateProjectionMatrix()
    }
    const encounter = threatX === undefined ? 0 : clamp((threatX - x) * .19, -1.25, 1.25) * (1 - Math.min(1, Math.abs(vx) / 7))
    this.look += (clamp(vx * .20 + encounter, -2, 2) - this.look) * (1 - Math.exp(-7.6 * dt))
    const left = Math.min(16, Math.max(8.7, this.camera.right - 5))
    const right = Math.max(left + 2, this.bounds.width + 3 - this.camera.right)
    this.x += (clamp(x + this.look, left, right) - this.x) * (1 - Math.exp(-10 * dt))
    const offset = y + 2.55 - this.y
    const targetY = this.y + offset - clamp(offset, -1.05, 1.45)
    this.y += (clamp(targetY, this.bounds.bottom + 2.45, this.bounds.top - 5) - this.y) * (1 - Math.exp(-(offset < 0 ? 9.2 : 7) * dt))
    const maxLower = Math.max(0, this.y - Math.max(this.bounds.bottom + 2.45, y - 2.25))
    this.peek += (Math.min(lower, maxLower) - this.peek) * (1 - Math.exp(-6.4 * dt))
    this.camera.position.set(this.x + Math.sin(time * 112) * shake, this.y - this.peek + Math.sin(time * 139) * shake * .66, 21)
    Object.assign(this.press.lighting,{brightness,glow,time,reduced:this.reduced})
    if (this.raw) {
      this.renderer.render(this.scene, this.camera)
      this.press.draw(this.renderer,this.scene,this.camera,null,this.size)
      return
    }
    const cell = this.material.uniforms.cell.value as T.Vector2
    // Keep the fine end usable, and cap coarse cells at 11 logical pixels.
    const pitch = Math.round((cellSize + Math.min(2, cellSize - 2)) * ratio)
    cell.set(pitch, Math.round(pitch * 1.46))
    this.material.uniforms.altitude.value = this.camera.position.y
    const scale = this.size.y / (this.camera.top * 2)
    this.material.uniforms.origin.value.set(
      Math.round((this.camera.position.x + this.camera.left) * scale) % (columns * cell.x),
      Math.round((this.camera.position.y + this.camera.bottom) * scale) % (columns * courseHeight * cell.y))
    this.material.uniforms.brightness.value = brightness
    this.material.uniforms.lane.value.set(this.camera.position.z-this.camera.near,this.camera.far-this.camera.near)
    this.material.uniforms.glow.value = glow
    this.material.uniforms.coarse.value = cellSize >= 5 ? 1 : 0
    this.renderer.setRenderTarget(this.target)
    this.renderer.render(this.scene, this.camera)
    if (this.canGlow) {
      const background = this.scene.background
      this.selective.clock(time)
      this.scene.background = this.maskBackground
      this.scene.overrideMaterial = this.selective.material
      this.camera.layers.set(emphasisLayer)
      this.renderer.setRenderTarget(this.mask)
      this.renderer.render(this.scene, this.camera)
      this.camera.layers.set(0)
      this.scene.background = background
      this.scene.overrideMaterial = null
    }
    this.renderer.setRenderTarget(null)
    this.renderer.render(this.output, this.screen)
    this.press.draw(this.renderer,this.scene,this.camera,this.depth,this.size)
  }

  dispose() {
    this.press.dispose()
    this.target.dispose()
    this.mask.dispose()
    this.selective.material.dispose()
    this.material.uniforms.atlas.value.dispose()
    this.material.dispose()
    this.screenGeometry.dispose()
    this.renderer.dispose()
  }
}
