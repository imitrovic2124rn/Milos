import { Crossing, rules, runs } from './crossings'
import { bosses, intro, resolved } from './bosses'
import { refillLinen, fittings, place, exists, title, family } from './kit'
import { relief } from './architecture'
import { lootModel } from './loot'
import * as T from 'three'
import { areas, entry, roomAt, type Area, type Fixture, type Point, type Spawn } from './campaign'
import { approach, body, carry, clearLine, groundAhead, overlaps, type Body } from './collision'
import { attackDamage, movingStrike, overheadMove, slamReach, type Attack, type Move } from './combat'
import { districtArt } from './districtArt'
import { Enemy } from './enemies'
import { shaftChains, type Stone, type TraversalChain } from './level'
import type { TraversalSpace } from './traversal'
import { Milos, maxHealth } from './player'
import { turn } from './puzzles'
import { Rig } from './rig'
import { settleArchiveDrops, canEnd, keyFor, remember, type Progress } from './save'
import { emphasize } from './emphasis'
import type { ImpactSurface, Reflection } from './weather'
import { people } from './people'
import { knows, nextStory } from './knowledge'
import { loadHeight, loadTouches, type Noise } from './tactics'
import { encounters, nextOutcome, settled, testimonyKey, type EncounterId, type EvidenceOption, type Outcome } from './encounters'
import { towerStage } from './towerState'
import { replicas, type Replica, type SpeakingPose } from './dialogue'
import type { Practice } from './tutorial'

const portIron = new T.MeshLambertMaterial({color: 0x695045})
const portBoss = new T.MeshLambertMaterial({color: 0xc39257})
const portBar = new T.BoxGeometry(.28, 7.6, 1.2)
const portBand = new T.BoxGeometry(.35, .147, 1.38)
const shotShape = new T.BoxGeometry(1, .059, .075)
const smokeShape = new T.IcosahedronGeometry(1, 0)
const shotMaterial = new T.MeshBasicMaterial({ color: 0xffdcb1 })
const smokeMaterial = new T.MeshBasicMaterial({ color: 0xbcb39f, transparent: true, opacity: .19, depthWrite: false })

interface Hazard { kind: 'bolt' | 'censer' | 'slam'; mesh: T.Mesh; x: number; y: number; direction: number; life: number; age: number; source: Enemy; hit: boolean; slope: number }
export interface DialogueOption { label: string; select(): void }
export interface WorldEvents {
  inspect?(id:string,story?:string):void
  persist(): void
  inform(text: string): void
  cue(name: string, at?: Point, direction?: number, surface?: ImpactSurface, playerDefense?:boolean, heavyGuard?:boolean): void
  read(title: string, text: string, reaction?: string, options?: DialogueOption[], lines?: Replica[]): void
  dismiss(): void
  folio(index: number): void
  choose(): void
  transition(area: number, side: 'east' | 'west'): void
  look(at: Point): void
  practice?(kind: Practice): void
  mapChanged?(flag: string): void
  checkpoint?(id: string): void
  canTell?(at: Point): boolean
  station?(): void
}
export class District {
  private loot=new T.Group()
  private litLoot?:ReturnType<typeof lootModel>
  private dropsOnView=new Map<string,ReturnType<typeof lootModel>>()
  readonly traversal: TraversalSpace = {
    chains: [],
    occupied: (x, y, b) => this.enemies.some(e => !e.passive &&
      overlaps(x - b.width / 2, x + b.width / 2, e.b.x - e.b.width / 2, e.b.x + e.b.width / 2) &&
      overlaps(y, y + b.height, e.b.y, e.b.y + e.b.height)),
    safeLanding: (x, y) => !this.map.water?.some((pool, i) => x > pool.x && x < pool.x + pool.w && y + .7 < this.waterTops[i]) &&
      !this.map.loads?.some(load => Math.abs(x - load.x) < load.width / 2 + .55 && Math.abs(y - load.y) < 1 &&
        (!this.has(load.flag) || this.drops.has(load.flag))),
    stopRush: (b, dx) => {
      const side = Math.sign(dx)
      for (const e of this.enemies) {
        if (e.passive || (e.b.x - b.x) * side < 0 || !overlaps(b.y, b.y + b.height, e.b.y, e.b.y + e.b.height)) continue
        const clearance = Math.max(0, Math.abs(e.b.x - b.x) - (b.width + e.b.width) / 2 - .02)
        dx = side * Math.min(Math.abs(dx), clearance)
      }
      return dx
    },
  }
  readonly map
  readonly player: Milos
  readonly enemies: Enemy[]
  readonly rigs: Rig[]
  readonly art
  readonly solids: Stone[]
  private fixtures: { data: Fixture; body: Body }[]
  private witnesses = new Map<EncounterId, { fixture: Fixture; index: number }>()
  private readonly liftBodies: Stone[]
  private readonly waterTops: number[]
  readonly reflections: Reflection[]
  private readonly puzzles = new Map<string, number>()
  private readonly switches = new Set<string>()
  private readonly bells:{rope:Fixture;target:Body}[]
  crossing?:Crossing
  private grilleTime=0
  private grilleClosed=false
  private readonly signals = new Map<string, number>()
  private readonly drops = new Map<string, number>()
  private readonly hazards: Hazard[] = []
  private readonly fx = new T.Group()
  private readonly pool: Record<Hazard['kind'], T.Mesh[]> = { bolt: [], censer: [], slam: [] }
  private drown = 0
  current = ''
  private stageDelay=-1
  private strokeTime=0
  private warnedStroke?: Attack
  private rivals=new Map<Enemy,Enemy>()
  private seals: Stone[] = []
  private bars = new T.Group()
  checkpointId = ''
  deathPending = false

  constructor(readonly index: number, readonly progress: Progress, private scene: T.Scene, private events: WorldEvents,
    readonly training?: { map: Area; chains: readonly TraversalChain[]; enemies: Spawn[] }) {
    this.map = training?.map ?? areas[index]
    if (!training && index === 2 && !this.has('archive-open')) {
      const held = this.has('seal-hand') ? 2 : this.has('seal-light') ? 1 : 0
      this.puzzles.set('archive', held)
      for (const step of this.map.puzzles![0].steps.slice(0, held)) this.switches.add('puzzle:' + step)
    }
    this.grilleClosed=index===1 && this.has('quay-fell') && !this.has('quay-latch')
    this.bells=this.map.fixtures.flatMap(rope=>rope.soundAt?[{rope,target:body(rope.soundAt.x,rope.soundAt.y+1.32,.54,.86)}]:[])
    this.traversal.chains = training?.chains ?? this.map.chains ?? (index === 0 ? shaftChains : [])
    this.solids = [...this.map.floors]
    this.liftBodies = (this.map.lifts ?? []).map(lift => ({
      x: lift.x, y: (this.has(lift.upper) && this.has(lift.power) ? lift.top : lift.bottom) - .32,
      w: lift.w, h: .32, kind: 'beam', oneWay: true,
    }))
    this.waterTops = (this.map.water ?? []).map(pool => this.has(pool.release) ? pool.low : pool.high)
    this.reflections = index === 0 ? [{ x: -12, w: 64, y: -6.25 }, { x: 43.5, w: 49, y: -12.7 }]
      : (this.map.water ?? []).map((pool, i) => ({ x: pool.x, w: pool.w, y: this.waterTops[i] }))
    const anchor = this.map.checkpoints.find(cp => cp.id === progress.anchor) ??
      (training ? this.map.checkpoints[0] : entry(index, progress.anchor === 'east' ? 'east' : 'west'))
    this.player = new Milos(anchor.x, anchor.y, progress.kit)
    this.player.b.grounded = true
    this.fx.add(this.bars,this.loot)
    if (progress.anchor === 'east') this.player.facing = -1
    this.enemies = training ? training.enemies.map(spawn => new Enemy(spawn, spawn.faction ?? this.map.faction)) : this.map.enemies.map((_, i) => this.enemyAt(i))
    this.rigs = this.enemies.map(e => new Rig(e.spawn.type, e.faction,
      !!e.spawn.captain, e.spawn.encounter?.startsWith('radan-'), e.spawn.boss))
    if (progress.encounters['radan-approach']) this.rigs.forEach((rig, i) => {
      if (this.enemies[i].spawn.encounter === 'radan-court') rig.setTravelWorn(true)
    })
    scene.add(this.fx, ...this.rigs.map(rig => rig.root))
    this.art = districtArt(index, this.map, scene, flag => {
      if (flag === 'ledger-copy') return progress.witnessed.includes('2:transfer')
      if (flag === 'folio') return progress.folios.includes(index)
      if (flag.startsWith('checkpoint:')) return progress.checkpoints.includes(keyFor(index, flag.slice(11)))
      if (flag === 'rival-worn') return Boolean(progress.encounters['radan-approach'])
      if (flag === 'rival-unhelmed') return progress.encounters['radan-approach']?.damage.helmet === 3
      return this.has(flag)
    }, this.traversal.chains)
    this.art.reset()
    this.fixtures = this.map.fixtures.filter(f=>!f.item).map(data => ({ data, body: body(data.x, data.y + .33, .65, 1.04) }))
    this.enemies.forEach((enemy, i) => {
      const id = enemy.spawn.encounter
      if (!id) return
      const fixture: Fixture = { id, witness: id, kind: 'npc', label: encounters[id].name,
        person: id === 'branik' ? 'branik' : 'radan', x: enemy.b.x, y: enemy.b.y }
      this.witnesses.set(id, { fixture, index: i })
      this.fixtures.push({ data: fixture, body: enemy.b })
    })
    for(const f of this.map.fixtures) if(f.item)
      place(progress.kit,{id:f.item,area:index,x:f.x,y:f.y})
    this.syncLoot()
    this.checkpointId = progress.anchor
    this.refreshSolids()
  }

  syncLoot() {
    this.loot.clear()
    this.dropsOnView.clear()
    this.litLoot=undefined
    this.fixtures=this.fixtures.filter(f=>!f.data.item)
    for(const d of this.progress.kit.ground) if(d.area===this.index) {
      const model=lootModel(d)
      this.dropsOnView.set(d.id,model)
      this.loot.add(model)
      relief(this.loot,'shade',d.x,d.y+.024,2.34,.92,.104,.92)
      const source=this.map.fixtures.find(f=>f.item===d.id)
      const data:Fixture={id:d.id,x:d.x,y:d.y,item:family(d.id),kind:'gear',label:'Inspect '+title(d.id),text:source?.text}
      this.fixtures.push({data,body:body(d.x,d.y,.5,1)})
    }
  }

  dropSpot() {
    const b=this.player.b
    if(!b.grounded) return
    for(const dx of [.95,-.95,0,1.45,-1.45]) {
      const x=b.x+dx*this.player.facing, y=b.y
      if(x<.65||x>this.map.width-.65||!this.map.floors.some(s=>Math.abs(s.y+s.h-y)<.03&&x>s.x+.47&&x<s.x+s.w-.47)) continue
      if(this.solids.some(s=>!s.oneWay&&overlaps(x-.42,x+.42,s.x,s.x+s.w)&&overlaps(y+.03,y+1.8,s.y,s.y+s.h))) continue
      if(!this.traversal.safeLanding(x,y)||!clearLine(b.x,y+.9,x,y+.9,this.solids)) continue
      if(this.fixtures.some(f=>!f.data.item&&this.available(f.data)&&Math.abs(f.data.x-x)<.7&&Math.abs(f.data.y-y)<1.5)) continue
      if(this.progress.kit.ground.some(d=>d.area===this.index&&Math.abs(d.x-x)<.63&&Math.abs(d.y-y)<1.6)) continue
      if(this.traversal.chains.some(c=>Math.abs(x-c.x)<.82&&y>=c.bottom-.35&&y<=c.top+.35)) continue
      if(this.map.gates.some(g=>Math.abs(g.solid.x-x)<1.2)||this.enemies.some(e=>e.spawn.boss&&[bosses[e.spawn.boss].left,bosses[e.spawn.boss].right].some(side=>Math.abs(side-x)<.75))) continue
      return {area:this.index,x,y}
    }
  }

  has(flag: string): boolean {
    return flag.startsWith('!') ? !this.has(flag.slice(1))
      : this.switches.has(flag) || this.progress.flags.includes(keyFor(this.index, flag))
  }

  private enemyAt(index: number) {
    if (this.training) {
      const spawn = this.training.enemies[index]
      return new Enemy(spawn, spawn.faction ?? this.map.faction)
    }
    const spawn = this.map.enemies[index]
    const id = spawn.encounter
    const rival = id?.startsWith('radan-')
    const enemy = new Enemy(spawn, spawn.faction ?? (rival ? 'pale' : this.map.faction))
    if (id === 'radan-court') enemy.equipment.restore(this.progress.encounters['radan-approach']?.damage ?? {})
    const record = id && this.progress.encounters[id]
    if (spawn.loot && exists(this.progress.kit,spawn.loot)) { enemy.state='dead'; enemy.health=0; enemy.death=1 }
    else if (record) enemy.restore(record)
    else if (id === 'radan-approach' && this.progress.folios.includes(0)) enemy.release()
    else if (spawn.captain && this.has('captain-' + index) ||
      this.index === 0 && this.has('courtyard') && index >= 1 && id !== 'radan-approach') {
      enemy.health = 0
      enemy.state = 'dead'
      enemy.death = 1
    } else if (spawn.wake && this.has(spawn.wake)) enemy.state = 'patrol'
    return enemy
  }

  addSparring(spawn: Spawn) {
    if (!this.training || !this.canPlaceSparring(spawn.x, spawn.y)) return false
    const enemy = new Enemy(spawn, spawn.faction ?? this.map.faction)
    this.training.enemies.push(spawn)
    this.enemies.push(enemy)
    const rig = new Rig(spawn.type, enemy.faction, Boolean(spawn.captain))
    this.rigs.push(rig)
    this.scene.add(rig.root)
    return true
  }

  canPlaceSparring(x: number, y = 0) {
    if (!this.training || x < 103 || x > 118 || !groundAhead(x, y, this.solids)) return false
    return [this.player, ...this.enemies].every(actor => Math.abs(x - actor.b.x) >= 1.7 ||
      !overlaps(y, y + 2.5, actor.b.y, actor.b.y + actor.b.height)) &&
      !this.solids.some(s => !s.oneWay && overlaps(x - .65, x + .65, s.x, s.x + s.w) && overlaps(y, y + 2.5, s.y, s.y + s.h))
  }

  clearSparring() {
    if (!this.training) return
    const first = this.training.enemies.findIndex(enemy => enemy.x >= 103)
    if (first < 0) return
    this.rigs.splice(first).forEach(rig => rig.dispose())
    this.enemies.splice(first)
    this.training.enemies.splice(first)
    this.clearHazards()
  }

  respawnPatrols() {
    this.enemies.forEach((enemy, i) => {
      if (!enemy.spawn.captain && !enemy.spawn.encounter) this.enemies[i] = this.enemyAt(i)
    })
    this.clearHazards()
  }

  restartEncounter() {
    const named = this.enemies.filter(e => !e.passive && (e.spawn.captain || e.spawn.encounter))
      .sort((a, b) => Math.abs(a.b.x - this.player.b.x) - Math.abs(b.b.x - this.player.b.x))[0]
    if (!named) return false
    const i = this.enemies.indexOf(named)
    this.unseal()
    if(named.spawn.boss==='weight'){
      this.stageDelay=-1
      this.strokeTime=0
      this.warnedStroke=undefined
      this.switches.delete('stage-up')
      this.switches.delete('stroke')
    }
    this.enemies[i] = this.enemyAt(i)
    this.clearHazards()
    return true
  }

  private clearHazards() {
    for (const hazard of this.hazards) {
      this.fx.remove(hazard.mesh)
      this.pool[hazard.kind].push(hazard.mesh)
    }
    this.hazards.length = 0
  }

  room({x,y}:Point=this.player.b) {
    if (!this.training) return roomAt(this.index, x, y)
    for (let i = this.map.rooms.length - 1; i > 0; i--) if (x >= this.map.rooms[i].from) return this.map.rooms[i]
    return this.map.rooms[0]
  }

  mark(flag: string) {
    if (!remember(this.progress.flags, keyFor(this.index, flag))) return
    this.refreshSolids()
    if(this.index===2 && flag==='stack-fallen'){
      if(settleArchiveDrops(this.progress.kit,this.progress.flags))this.syncLoot()
      this.events.cue('break',{x:66.2,y:.4},-1,'wood')
    }
    this.events.persist()
    if (this.map.gates.some(gate => gate.id === flag) || this.map.bridges?.some(bridge => bridge.flag === flag)) this.events.mapChanged?.(flag)
  }

  private refreshSolids() {
    this.solids.length = 0
    this.solids.push(...this.map.floors, ...this.liftBodies, ...this.seals)
    for (const gate of this.map.gates) if (!this.has(gate.id) && (gate.id!=='quay-latch'||this.grilleClosed)) this.solids.push(gate.solid)
    for (const bridge of this.map.bridges ?? []) if (this.has(bridge.flag)) this.solids.push(bridge.solid)
  }

  moveMechanisms(dt: number) {
    const warden=this.enemies.find(e=>e.spawn.boss==='weight')
    if(warden?.second&&warden.bossActive&&!this.switches.has('stage-up')) {
      if(this.stageDelay<0) {
        this.stageDelay=1.15
        this.events.inform('Chain slipping · Brass stage rises on the left')
        this.events.cue('scrape')
      } else if((this.stageDelay-=dt)<=0) {
        this.switches.add('stage-up')
        this.events.cue('lever')
      }
    }
    if(warden?.bossActive && warden.current?.kind==='slam' && this.warnedStroke!==warden.current){
      this.warnedStroke=warden.current
      this.events.inform('Right cradle rises on impact. Jump the teeth or stand on the left stage.')
      this.events.cue('scrape',{x:warden.b.x,y:warden.b.y+1})
    }
    if(this.strokeTime>0 && (this.strokeTime-=dt)<=0)this.switches.delete('stroke')
    if(this.index===1 && !this.training && !this.grilleClosed && !this.has('quay-latch')){
      const gate=this.map.gates.find(g=>g.id==='quay-latch')!.solid
      const b=this.player.b
      if(!this.grilleTime && b.x>=16 && b.x<gate.x){
        this.grilleTime=2.25
        this.events.cue('warning')
        this.events.inform('Grille dropping · West winch or brass chain')
      }
      if(this.grilleTime){
        const under=(a:Body)=>a.y<gate.h && a.y+a.height>0 && overlaps(a.x-a.width/2,a.x+a.width/2,gate.x-.1,gate.x+gate.w+.1)
        // Brake at head clearance, without restarting the warning or snapping back up.
        let clearance=under(b)?b.y+b.height:0
        for(const e of this.enemies)if(!e.passive&&under(e.b))clearance=Math.max(clearance,e.b.y+e.b.height)
        this.grilleTime=Math.max(clearance?(clearance+.12)*1.55/5.52:0,this.grilleTime-dt)
        if(!this.grilleTime){
          this.grilleClosed=true
          this.mark('quay-fell')
          this.events.cue('ground-slam',{x:gate.x+.45,y:.09},-1,'mechanism')
        }
      }
    }
    for (const [id, time] of this.signals) {
      if (time <= dt) this.signals.delete(id)
      else this.signals.set(id, time - dt)
    }
    for (const load of this.map.loads ?? []) {
      const age = this.drops.get(load.flag)
      if (age === undefined) continue
      if (loadHeight(load, age + dt) > load.y) { this.drops.set(load.flag, age + dt); continue }
      this.drops.delete(load.flag)
      this.events.cue('load-hit', { x: load.x, y: load.y + .22 }, 0, 'stone')
      if (loadTouches(load, this.player.b, this.solids)) {
        const response = this.player.defend('cleave', load.x)
        if (response === 'hurt') this.events.cue('hurt', { x: this.player.b.x, y: this.player.b.y + 1.15 }, 0, 'armor')
      }
      this.enemies.forEach((e, i) => {
        if (e.passive || !loadTouches(load, e.b, this.solids)) return
        e.receive('fall', load.x)
        if (!e.passive) e.stagger(.96, Math.sign(e.b.x - load.x) * 3.7)
        this.saveEncounter(e, i)
      })
      this.signal(load, 'impact')
    }
    const living = [this.player.b, ...this.enemies.filter(e => !e.passive || e.state === 'yielded').map(e => e.b)]
    this.map.lifts?.forEach((lift, i) => {
      const platform = this.liftBodies[i]
      const target = this.has(lift.power) && this.has(lift.upper) ? lift.top : lift.bottom
      const delta = approach(platform.y + platform.h, target, dt * 4.9) - platform.y - platform.h
      if (Math.abs(delta) < 1e-5) return
      const riders: Body[] = []
      for (const b of living) {
        const before = b.y
        if (!carry(b, platform, delta, this.solids)) {
          for (const rider of riders) { rider.y -= delta; rider.py -= delta }
          return
        }
        if (before !== b.y) riders.push(b)
      }
      platform.y += delta
    })
    this.map.water?.forEach((pool, i) => {
      this.waterTops[i] = approach(this.waterTops[i], this.has(pool.release) ? pool.low : pool.high, dt * 2.6)
    })
  }

  private unseal() {
    this.seals.length = 0
    this.bars.clear()
    this.refreshSolids()
  }

  private challenge(enemy: Enemy) {
    const id = enemy.spawn.boss
    if (!id || enemy.passive || enemy.bossActive) return
    const spec = bosses[id]
    const left = this.training ? 102.3 : spec.left
    const right = this.training ? 118.8 : spec.right
    const base = enemy.spawn.y
    const p = this.player.b
    if (p.x < left + .78 || p.x > right - .78 || p.y < base - .3 || p.y > base + 3.25) return
    enemy.bossActive = true
    enemy.state = 'alert'
    enemy.timer = 1.08
    for (const x of [left, right]) {
      const wall: Stone = {x: x - .14, y: base, w: .28, h: 7.6, kind:'wall'}
      this.seals.push(wall)
      const bar = new T.Mesh(portBar, portIron)
      bar.position.set(x, base + 3.8, .12)
      this.bars.add(bar)
      for (const height of [.15, 1.17, 2.28, 3.46, 4.64, 5.82, 7.21]) {
        const band = new T.Mesh(portBand, portBoss)
        band.position.set(x, base + height, .12)
        this.bars.add(band)
      }
    }
    this.refreshSolids()
    if (!this.training && remember(this.progress.flags, intro(id))) {
      this.events.inform(spec.warning)
      this.events.persist()
    }
  }

  prepareRoom() {
    const b = this.player.b
    for (const enemy of this.enemies) {
      const { wakeAt, wake, y } = enemy.spawn
      if (enemy.state === 'waiting' && wake && wakeAt !== undefined && b.x >= wakeAt && Math.abs(y - b.y) < 2) this.mark(wake)
    }
    if(!this.training && this.index===1 && b.x>=41.6 && b.x<47 && !this.has('sluice-echo') && !this.has('captain-4')){
      this.mark('sluice-echo')
      this.events.cue('slam')
      this.events.inform('A hammer sounds beyond the sluice. The floor shakes. The high walks hold.')
    }
    if(!this.training && this.index===5 && b.x>=51 && b.x<56.7 && !this.has('weight-echo') && !this.has('captain-4')){
      this.mark('weight-echo')
      this.events.cue('tower-chain')
      this.events.inform('Chain, then iron. Vuk’s hammer has scored the drum in two arcs.')
    }
    if(this.index===5&&b.x>57&&b.x<64&&!this.has('drum-start')) {
      this.mark('drum-start')
      this.events.cue('scrape',{x:63,y:3})
      this.events.look({x:67,y:2})
      this.events.inform('The counterweight slips. Vuk has cut the safety chain.')
    }
    if(this.crossing){
      const run=this.crossing.run
      const finish=this.map.fixtures.find(f=>f.id===run.finish)!
      const deck=this.map.floors.find(s=>Math.abs(s.y+s.h-finish.y)<.03 && finish.x>=s.x && finish.x<=s.x+s.w)!
      if(this.crossing.landed(this.player,deck)){
        this.crossing=undefined
        if(!this.has(run.flag)){
          if(run.reward&&place(this.progress.kit,{id:run.reward,area:this.index,x:finish.x+.83,y:finish.y}))this.syncLoot()
          this.mark(run.flag)
          this.events.cue('checkpoint')
          this.events.inform(run.title+(run.reward?' · Inspect the clapper beside the tally':' · Courier record added'))
        }
      }
    }
    const room = this.room()
    if (this.current !== room.id) {
      this.current = room.id
      if (remember(this.progress.rooms, keyFor(this.index, room.id))) this.events.persist()
    }
    for (const cp of this.map.checkpoints) {
      // Both approaches share the same protected ground-level retry point.
      const overhead=this.index===5&&cp.id==='drum'&&this.near({x:cp.x,y:6},1.12,.19) ||
        this.index===2&&cp.id==='archive'&&this.near({x:cp.x,y:5.9},.75,.19)
      if (!b.grounded || !(overhead||this.near(cp, 1.12, .19)) || this.checkpointId === cp.id || cp.needs && !this.has(cp.needs)) continue
      this.checkpointId = this.progress.anchor = cp.id
      refillLinen(this.player.kit)
      if (remember(this.progress.checkpoints, keyFor(this.index, cp.id))) {
        this.player.rest()
        this.events.cue('checkpoint')
        this.events.inform(cp.name + ' · Checkpoint')
      }
      this.events.persist()
      this.events.checkpoint?.(cp.id)
    }
    return room
  }

  private near(point: Point, range = 1.85, rise = 1.23) {
    const b = this.player.b
    return Math.abs(b.x - point.x) <= range && Math.abs(b.y - point.y) <= rise
  }

  private available(f: Fixture) {
    if (!this.isDiscovered(f)) return false
    if (f.witness) {
      const enemy = this.witness(f.witness)
      return enemy.state === 'yielded' && enemy.timer <= 0
    }
    if (f.kind === 'folio' && this.progress.folios.includes(this.index)) return false
    if ((f.kind === 'salve' && this.has(f.id)) || (f.kind === 'clamp' && f.flag && this.has(f.flag))) return false
    if (f.kind === 'control' && f.flag && !f.flag.startsWith('~') && this.has(f.flag)) return false
    return true
  }

  private isDiscovered(f: Fixture) {
    if (f.cache && this.progress.witnessed.includes(keyFor(this.index,f.id))) return false
    if (f.item) return this.progress.kit.ground.some(d=>d.area===this.index&&d.id===f.id)
    if (f.person === 'sava' && resolved(this.progress,'bell')) return false
    return (!f.hideAfter || !this.has(f.hideAfter)) && knows(this.progress, this.index, f.discovery) &&
      (f.id !== 'bridgeRadan' || !this.progress.folios.includes(0)) &&
      (f.id !== 'captain' || !settled(this.progress.encounters['radan-court']?.outcome))
  }

  signal(at: Point, kind: Noise) {
    let heard = 0
    const local = this.enemies.filter(e => !e.passive && Math.abs(e.b.x - at.x) < 12)
      .sort((a, b) => Math.abs(a.b.x - at.x) - Math.abs(b.b.x - at.x))
    for (const e of local) if (e.listen(at, kind, this.solids) && ++heard >= (kind === 'bell' ? 3 : 2)) break
  }

  conversations() { return this.fixtures.flatMap(({ data }) => data.person ? [data] : []) }

  private witness(id: EncounterId) { return this.enemies[this.witnesses.get(id)!.index] }

  private saveEncounter(enemy: Enemy, index: number) {
    const boss = enemy.spawn.boss
    if (boss && enemy.passive) {
      if(boss==='weight'){this.switches.delete('stage-up');this.switches.delete('stroke');this.strokeTime=0}
      enemy.bossActive = false
      this.unseal()
      if (!this.training && !resolved(this.progress,boss)) {
        const spec = bosses[boss]
        if (spec.reward && place(this.progress.kit,{id:spec.reward,area:this.index,x:enemy.spawn.x+1.5,y:enemy.spawn.y})) this.syncLoot()
        this.events.inform(enemy.state === 'yielded' ? 'Branik yields · Spare heater at his post. E to hear his account.' : spec.result)
      }
    }
    if (this.training) return
    const {loot}=enemy.spawn
    const {x,y}=enemy.b
    if(loot&&enemy.state==='dead'&&place(this.progress.kit,{id:loot,area:this.index,
      x:enemy.b.grounded?x:enemy.spawn.x,y:enemy.b.grounded?y:enemy.spawn.y})) {
      this.syncLoot()
      this.events.persist()
    }
    const id = enemy.spawn.encounter
    if (!id || !enemy.outcome) {
      if (enemy.state === 'dead' && enemy.spawn.captain) this.mark('captain-' + index)
      return
    }
    const previous = this.progress.encounters[id]?.outcome
    const outcome = nextOutcome(previous, enemy.outcome)
    if (!outcome || previous === outcome) return
    this.progress.encounters[id] = { outcome, damage: enemy.equipment.snapshot() }
    if (outcome === 'yielded' || outcome === 'released' || outcome === 'fallen') {
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const hazard = this.hazards[i]
        if (hazard.source !== enemy) continue
        this.fx.remove(hazard.mesh)
        this.pool[hazard.kind].push(hazard.mesh)
        this.hazards.splice(i, 1)
      }
    }
    this.events.persist()
  }

  private closeEncounter(id: EncounterId, outcome: 'released' | 'fight') {
    const enemy = this.witness(id)
    if (outcome === 'released') enemy.release()
    else { enemy.resume(); this.challenge(enemy) }
    this.saveEncounter(enemy, this.witnesses.get(id)!.index)
  }

  private applyEvidence(f: Fixture, option: EvidenceOption) {
    if (!this.available(f) || !this.permitted(f) || this.has(option.flag) || !knows(this.progress, this.index, option.requires)) return
    if (option.standDown) {
      const enemy = this.witness(option.standDown)
      if (enemy.state !== 'waiting') return
      // The packet was handed over before a duel, and no testimony was given.
      enemy.release()
      this.progress.encounters[option.standDown] = { outcome: 'released', damage: enemy.equipment.snapshot() }
    }
    this.mark(option.flag)
    if (!option.standDown) this.events.cue('lever', { x: f.x, y: f.y + 1 }, 0, 'mechanism')
    this.events.read(f.person ? people[f.person].name : f.label, option.response, undefined, undefined,
      replicas(`${this.index}/${f.id}/evidence-${option.id}`, option.response))
  }

  private openWitness(id: EncounterId) {
    const { fixture } = this.witnesses.get(id)!
    if (!this.available(fixture)) return
    const entry = encounters[id]
    const spoken = this.progress.witnessed.includes(testimonyKey(id))
    const options: DialogueOption[] = []
    if ('testimony' in entry && !spoken) options.push({ label: 'Hear what he saw', select: () => {
      if (!this.available(fixture) || !remember(this.progress.witnessed, testimonyKey(id))) return
      this.events.persist()
      this.events.read(entry.name, entry.testimony, 'His account is recorded in the journal.', undefined, replicas(`${id}/testimony`, entry.testimony))
    } })
    options.push({ label: id === 'radan-approach' ? 'Accept his yield' : 'Disarm and release him', select: () => {
      if (!this.available(fixture)) return
      this.closeEncounter(id, 'released')
      const line = id === 'radan-approach'
        ? 'Radan: Take the leaf. I’ll find the next one before the March does. We will see then which of us can keep it safe.'
        : 'He leaves his sword on the stones and takes the road away.'
      this.events.read(entry.name, line, undefined, undefined, replicas(`${id}/release`, line))
    } })
    if (id !== 'radan-approach') options.push({ label: 'Challenge him to resume the fight', select: () => {
      this.events.read(entry.name, 'He reaches toward his weapon. The duel will resume if you confirm.', undefined, [
        { label: 'Confirm the challenge', select: () => {
          if (!this.available(fixture)) return
          this.closeEncounter(id, 'fight')
          this.events.dismiss()
        } },
        { label: 'Hear his terms again', select: () => this.openWitness(id) },
      ])
    } })
    this.events.look(fixture)
    this.events.read(entry.name, spoken ? 'He has given his account and waits for your answer.' : entry.offer, undefined, options)
  }

  target() {
    const b = this.player.b
    let best: Fixture | undefined
    let cost = Infinity
    for (const { data: f } of this.fixtures) {
      if (f.witness) { const at = this.witness(f.witness).b; f.x = at.x; f.y = at.y }
      if (!this.available(f) || !this.near(f)) continue
      if (!clearLine(b.x, b.y + .94, f.x, f.y + .94, this.solids)) continue
      const dx = f.x - b.x
      // A remote rope's interaction radius must not swallow the adjacent handhold.
      if(f.soundAt && Math.abs(dx)>1.05 && this.nearbyChain())continue
      const d = Math.abs(dx) + Math.abs(f.y - b.y) * .63 + (dx * this.player.facing < -.35 ? 1.25 : 0) - (f.witness ? .35 : 0)
      if (d < cost) { cost = d; best = f }
    }
    return best
  }

  prompt(f?: Fixture) {
    if (!f) return ''
    if (f.person) {
      const profile = people[f.person]
      return this.mayTalk(f) ? 'E — Talk to ' + ('address' in profile ? profile.address : profile.name) : ''
    }
    if (f.puzzle==='archive' && this.has('archive-open')) return 'Reading room open'
    if (f.flag==='~books-up') return this.has('books-up') ? 'E · Lower the book hoist' : 'E · Raise the book hoist'
    if (f.kind === 'clamp') return (f.strong ? 'Heavy · ' : 'Strike · ') + f.label
    return 'E · ' + f.label + ((f.item||f.kind==='control'||f.kind==='inscription')&&this.nearbyChain()?' · W + E to climb':'')
  }

  private permitted(f: Fixture) {
    return (f.needs ?? []).every(flag => this.has(flag)) && (f.groupClear ?? []).every(i => {
      const enemy = this.enemies[i]
      return enemy.state === 'dead' || enemy.state === 'yielded' || enemy.state === 'released'
    })
  }

  mayTalk(f: Fixture) { return Boolean(f.person) && this.available(f) && this.permitted(f) }

  showsPerson(f: Fixture, preferred?: Fixture) {
    if (f.witness) return this.available(f)
    if (!this.isDiscovered(f)) return false
    if (!f.person || f.id === preferred?.id) return true
    const encounter = this.enemies.find(e => e.spawn.captain && e.spawn.name === people[f.person!].name)
    if (!encounter || encounter.state === 'patrol' || encounter.state === 'waiting') return true
    const b = this.player.b
    return encounter.state !== 'dead' && (Math.abs(encounter.b.x - b.x) > 15 ||
      !clearLine(b.x, b.y + 1.2, encounter.b.x, encounter.b.y + 1.2, this.solids))
  }

  nearbyChain() {
    return this.traversal.chains.find(c => this.player.canGrab(c, this.solids))
  }

  chainPrompt() {
    return this.player.traversal.kind === 'chain' ? 'W / S · Climb   ← / → + Space · Launch   S + Space · Drop   E · Release' :
      this.nearbyChain() && this.player.traversal.kind === 'free' ? 'E — Grab the brass-bound chain' : ''
  }

  use(f?: Fixture) {
    if (this.player.applying) return
    if (this.player.traversal.kind === 'chain') { this.player.releaseChain(); return }
    if (this.player.traversal.kind !== 'free' && this.player.traversal.kind !== 'crouch') return
    if (!f) {
      const chain = this.nearbyChain()
      const from=this.player.launchedFrom
      if (chain && this.player.grab(chain, this.solids, this.events.practice)) {
        this.crossing?.grabbed(chain.id,from)
        this.events.practice?.('chain')
        this.events.cue('step')
      } else this.explainGate()
      return
    }
    if (!this.available(f)) return
    if (f.kind === 'clamp') { this.events.inform(f.strong ? 'The scored fitting needs a heavy strike.' : 'Strike the scored fitting.'); return }
    if (!this.permitted(f)) {
      this.events.inform(f.blocked ?? (f.kind === 'folio' ? 'The district’s mechanism still holds this leaf.' : 'The mechanism has no purchase yet.'))
      return
    }
    if(f.id==='refuge') {
      const decide=(open:boolean)=>{
        if(this.has('passage-set')) return
        remember(this.progress.flags,keyFor(this.index,'passage-set'))
        this.mark(open?'passage-open':'passage-shut')
        this.events.dismiss()
        this.events.cue('lever')
        this.events.inform(open?'The families cross. A Salt hook guard slips onto the road.':'Passage barred. The west stair stays secure.')
      }
      this.events.read('The refugee passage','Tender: Raise the bridge and the families can reach the drum shelter. The League will send a hook guard through after them. Bar it and we keep the west stair clear, but the families must wait below for the brake.',undefined,[
        {label:'Open the passage',select:()=>decide(true)},{label:'Bar the passage',select:()=>decide(false)}])
      return
    }
    if (f.witness) { this.openWitness(f.witness); return }
    if (f.item) {
      if(!this.player.freeHands) this.events.inform('Finish the action and stand to inspect equipment.')
      else this.events.inspect?.(f.id,f.text)
      return
    }
    if (f.kind === 'station') { this.events.station?.(); return }
    if (f.kind === 'folio') {
      if (remember(this.progress.folios, this.index)) {
        this.events.look(f)
        this.events.persist()
        this.events.folio(this.index)
      }
    } else if (f.kind === 'npc' || f.kind === 'inscription') {
      this.events.look(f)
      const fresh = remember(this.progress.witnessed, keyFor(this.index, f.id))
      if(f.seam && fresh){
        this.events.cue('scrape')
        if(f.cache && place(this.progress.kit,{id:f.cache,area:this.index,x:f.x-.42,y:f.y}))this.syncLoot()
      }
      if(f.id==='millRest'||f.id==='slingRest'||f.id==='garthRest')
        this.events.cue(f.id==='millRest'?'room-drip':f.id==='slingRest'?'tower-muffled':'room-paper')
      const followup = nextStory(this.progress, this.index, f.followups)
      const completed = followup?.flag && this.has(followup.flag)
      const response = completed ? followup?.later ?? followup?.text : followup?.text
      const flag = followup?.flag ?? (f.kind === 'npc' ? f.flag : undefined)
      if (flag && !this.has(flag)) this.mark(flag)
      else if (fresh) this.events.persist()
      const options = f.evidenceOptions?.filter(option => !this.has(option.flag) && knows(this.progress, this.index, option.requires))
        .map(option => ({ label: option.label, select: () => this.applyEvidence(f, option) }))
      const choices=options??[]
      const run=!this.training && runs[this.index]
      if(run && run.sign===f.id && !this.has(run.flag)){
        const start=()=>{ this.crossing=new Crossing(run);this.events.dismiss() }
        choices.push({label:'Start · '+run.title,select:start})
      }
      const gift='buckler:tender'

      if(f.id==='watch'&&!exists(this.player.kit,gift)) choices.push({label:'Ask for the watch buckler',select:()=>{
        if(place(this.player.kit,{id:gift,area:5,x:12.25,y:0})) {
          this.syncLoot()
          this.events.persist()
        }
        this.events.dismiss()
        this.events.inform('The tender sets down the watch buckler · E to inspect')
      }})
      const opening = (fresh ? f.text! : f.later ?? f.text!)+
        (run && run.sign===f.id && !this.has(run.flag)?'\n\n'+rules(run):'')
      const scope = `${this.index}/${f.id}`
      const lines = f.person ? [
        ...(!response || fresh ? replicas(`${scope}/${fresh || !f.later ? 'intro' : 'later'}`, opening) : []),
        ...(response ? replicas(`${scope}/followup-${f.followups!.indexOf(followup!)}${completed && followup?.later ? '-later' : ''}`, response) : []),
      ] : []
      this.events.read(f.label, response ? (fresh ? opening + '\n\n' + response : response) : opening, undefined, choices, lines)
    } else if (f.kind === 'salve') {
      if (this.player.health >= maxHealth && this.player.kit.charges >= this.player.kit.capacity) { this.events.inform('Keep the salve here until you need it.'); return }
      if (this.player.kit.charges < this.player.kit.capacity) {
        refillLinen(this.player.kit, 1)
        this.events.inform('Salve packed · H to bind wounds')
      } else this.player.health = Math.min(maxHealth, this.player.health + 2)
      this.mark(f.id)
      this.events.cue('heal')
    } else if (f.kind === 'choice') {
      if (canEnd(this.progress)) this.events.choose()
      else this.events.inform('The complete Chronicle and a closed brake are required.')
    } else if (f.kind === 'exit') {
      const next = f.road?.next ?? f.id === 'next'
      if (next && !this.progress.folios.includes(this.index)) {
        this.events.inform('Find the district’s folio before leaving.')
        return
      }
      this.events.transition(this.index + (next ? 1 : -1), f.road?.arrival ?? (next ? 'west' : 'east'))
    } else if (f.soundAt) {
      if (this.signals.has(f.id)) { this.events.inform('The bell is still ringing.'); return }
      this.ring(f)
    } else if (f.puzzle) {
      const puzzle = this.map.puzzles!.find(candidate => candidate.id === f.puzzle)!
      if (this.has(puzzle.result)) { this.events.inform(puzzle.complete); return }
      const result = turn(puzzle, this.puzzles.get(puzzle.id) ?? 0, f.id)
      this.puzzles.set(puzzle.id, result.next)
      if (!this.training && puzzle.id === 'archive') {
        const flags = this.progress.flags
        for (const id of ['2:seal-hand', '2:seal-light']) {
          const i = flags.indexOf(id)
          if (i >= 0) flags.splice(i, 1)
        }
        if (result.status === 'advance') flags.push(result.next === 1 ? '2:seal-light' : '2:seal-hand')
        if (result.status !== 'complete') this.events.persist()
      }
      for (const [i, id] of puzzle.steps.entries()) {
        const marker = 'puzzle:' + id
        if (i < result.next) this.switches.add(marker)
        else this.switches.delete(marker)
      }
      this.events.cue('lever', { x: f.x, y: f.y + 1 }, 0, 'mechanism')
      if (result.status === 'complete') {
        this.mark(puzzle.result)
        if (this.training) this.events.practice?.('arena-puzzle')
        this.events.inform(puzzle.complete)
      } else this.events.inform(result.status === 'reset' ? puzzle.reset : 'The catch holds · ' + result.next + ' of ' + puzzle.steps.length)
    } else if (f.flag?.startsWith('~')) {
      const flag = f.flag.slice(1)
      if (!this.switches.delete(flag)) this.switches.add(flag)
      this.events.cue('lever', { x: f.x, y: f.y + 1 }, 0, 'mechanism')
      this.events.inform(flag==='cradle-up'?(this.has(flag)?'Stone down. Cradle rising.':'Stone up. Cradle descending.'):'The hoist is moving.')
    } else if (f.flag) {
      this.mark(f.flag)
      this.events.cue('lever', { x: f.x, y: f.y + 1 }, 0, 'mechanism')
      this.events.inform(f.used ?? (f.flag === 'flood-stopped' ? 'The brake holds. The lower gates stay shut.' : 'The mechanism stands open.'))
    }
  }

  private nearbyGate() {
    const b = this.player.b
    return this.map.gates.find(({ id, solid }) => this.solids.includes(solid) && !this.has(id) && Math.abs(b.x - solid.x - solid.w / 2) < 1.75 &&
      b.y + 1 > solid.y && b.y < solid.y + solid.h)
  }

  private explainGate() {
    const gate=this.nearbyGate()
    if (!gate) return
    if (gate.style === 'cracked') this.events.inform('The masonry is cracked. A mace blow could clear it.')
    else if (gate.id === 'courtyard') this.events.inform('The courtyard gate is bolted from the hall. Look for a way down the shaft.')
    else if (gate.id === 'pressure-off') this.events.inform('Water pressure holds the gate. Check the relief pipes.')
    else if (gate.id === 'archive-open') this.events.inform('The seals still hold the reading room. Look for instructions in the archive.')
    else this.events.inform('The gate is held by a catch. Look for its control nearby or on the far side.')
  }

  private ring(rope:Fixture) {
    const at=rope.soundAt!
    this.signals.set(rope.id,7)
    this.signal(at,'bell')
    this.events.cue('bell',{x:at.x,y:at.y+1.7},0,'mechanism')
    this.events.inform('The watch bell rings. Nearby patrols can hear it.')
  }

  attackFixtures(a: Attack) {
    const p = this.player
    for(const {rope,target} of this.bells){
      if(!this.signals.has(rope.id)&&this.available(rope)&&
        movingStrike(a,p.b,p.facing,target,this.solids,p.dodge>0)!==undefined)this.ring(rope)
    }
    for (const { data, body: target } of this.fixtures) {
      if (data.kind !== 'clamp' || !this.available(data) || movingStrike(a, p.b, p.facing, target, this.solids, p.dodge > 0) === undefined) continue
      if(data.flag==='runner-span' && !(a.kind==='charge'&&a.dashRelease)){
        this.events.inform('Hold a full charge, dash, then release while moving.')
        continue
      }
      if(data.flag==='ossuary-cache') {
        if(a.technique!=='hammer') { this.events.inform('Striped iron · Fully charge the Sluice hammer'); continue }
        place(p.kit,{id:'heater:foundry',area:this.index,x:28.6,y:-4.6})
        this.syncLoot()
      }
      if (data.strong && !overheadMove(a.kind)) {
        this.events.inform('The iron holds. Use an overhead strike.')
        this.events.cue('block', { x: data.x, y: data.y + .9 }, this.player.facing, 'mechanism')
        continue
      }
      if (this.map.loads?.some(load => load.flag === data.flag)) {
        this.drops.set(data.flag!, 0)
        this.events.inform('The hoist gives way. Clear the pennants.')
      } else this.events.inform('The scored fitting gives way.')
      this.mark(data.flag!)
      this.events.practice?.('mechanism')
      const surface = this.map.gates.find(gate => gate.id === data.flag)?.style
      this.events.cue('break', { x: data.x, y: data.y + .9 }, this.player.facing,
        surface === 'cracked' ? 'stone' : surface === 'wood' ? 'wood' : 'mechanism')
    }
  }

  attackEnemies(a: Attack) {
    const p = this.player
    this.enemies.forEach((enemy, i) => {
      if (enemy.passive) return
      this.challenge(enemy)
      if (enemy.spawn.boss && !enemy.bossActive) return
      const sourceX = movingStrike(a, p.b, p.facing, enemy.b, this.solids, p.dodge > 0)
      if (sourceX === undefined) return
      const health = enemy.health
      const braced=a.technique==='spear'&&Math.abs(enemy.b.x-sourceX)>2&&enemy.b.vx*p.facing<-.35
      const hit = enemy.receive(a.kind,sourceX,true,attackDamage(a)+(braced?2:0),a.weapon,
        a.technique==='mace'||a.technique==='hammer',a.piece?fittings[a.piece]?.pressure:undefined)!
      if(a.technique) this.events.inform(braced?'Brace · Caught the advance':a.technique==='sword'?'Slip thrust':a.technique==='hammer'?'Breaker':a.technique==='mace'?'Watch return':'Set point')
      const facing = Math.sign(enemy.b.x - sourceX) || p.facing
      if(hit.interrupted){
        this.events.cue('scrape')
        this.events.inform('Preparation broken · Strike before they recover')
      }
      const broken = hit.condition === 'broken'
      if(a.piece==='mace:vesper'&&a.technique==='mace'&&!a.steadied){
        a.steadied=true
        p.posture=Math.max(0,p.posture-1)
      }
      const force=a.weapon==='hammer'?1.2:a.weapon==='sword'?.38:a.weapon==='spear'?.59:.94
      this.rigs[i].motion.contact=force*facing*enemy.facing
      if(hit.response==='block')this.rigs[i].motion.block=force
      if(hit.response==='break'||broken)this.rigs[i].motion.opened=1
      if (this.training) {
        if (broken && hit.part === 'shield') this.events.practice?.('shield-break')
        if (health > enemy.health && a.fromChain && a.landed) this.events.practice?.('chain-impact')
        if (health > enemy.health && a.kind === 'running') this.events.practice?.('running-hit')
        if (health > enemy.health && a.dashRelease && p.dodge > 0 && p.b.x !== p.b.px && enemy.spawn.name === 'Armored partner') {
          this.events.practice?.('dash-charge-hit')
        }
      }
      if (hit.part === 'shield' && overheadMove(a.kind)) this.events.practice?.('shield')
      const point={x:enemy.b.x-facing*enemy.b.width*.38,
        y:enemy.b.y+(hit.part==='helmet'?2.12:a.kind==='fall'?.64:1.17)}
      this.rigs[i].impact(point.x,point.y,hit.part??'chest',broken||a.kind==='charge'?1:overheadMove(a.kind)?.72:.16)
      this.events.cue(broken ? 'equipment' : hit.response,point,this.player.facing,
        hit.part==='spear'?'wood':hit.part??(enemy.equipment.condition('helmet')==='broken'||enemy.spawn.type==='bow'||enemy.spawn.type==='lamp'?'flesh':'armor'))
      if (enemy.state === 'yielded') this.events.inform(enemy.spawn.name + ' yields · Lower your weapon and speak')
      else if (broken) this.events.inform(hit.part === 'shield' ? 'Shield shattered · Guard broken' :
        hit.part === 'spear' ? 'Spear snapped · Watch the short blade' : 'Helmet lost · Overhead strikes hit harder')
      else if (hit.response === 'break') this.events.inform('Guard broken')
      else if (hit.condition === 'damaged') this.events.inform(hit.part === 'helmet' ? 'Helmet dented' : hit.part === 'spear' ? 'Spear haft split' : 'Shield splintering')
      else if (hit.response === 'block') this.events.inform('The shield caught the blow.')
      else if (this.training && health > enemy.health) this.events.inform(`Damage · ${Math.min(health, health - enemy.health)}`)
      this.saveEncounter(enemy, i)
    })
  }

  private defend(kind: Move, source: Enemy, x = source.b.x) {
    const response = this.player.defend(kind, x)
    if (response === 'miss') return response
    const p = this.player.b
    const facing = Math.sign(p.x - x)
    const guarded=response==='block'||response==='parry'
    if(response==='block'&&kind!=='bolt'&&source.current){
      const figure=this.rigs[this.enemies.indexOf(source)]
      if(figure)figure.motion.caught=source.current
    }
    this.events.cue(response, { x: p.x - facing * (guarded?.72:p.width*.38), y: p.y + (guarded?1.37:1.1) }, facing, 'armor',true, kind==='rush'||kind==='counter'||kind==='thrust')
    if (response === 'break') this.events.inform('Your guard is broken')
    if (response === 'block' || response === 'parry') this.events.practice?.('guard')
    if (response === 'parry') this.events.inform('Parry · Strike in the opening')
    if (this.training && response === 'parry') this.events.practice?.('parry')
    return response
  }

  advanceEnemies(dt: number, canAct: () => boolean) {
    for (const e of this.enemies) {
      const p = this.player.b
      if (!e.current && !e.engaged && (Math.abs(e.b.x - p.x) > 28 || Math.abs(e.b.y - p.y) > 13) &&
          !(this.events.canTell?.(e.b) ?? false)) continue
      if (e.state === 'waiting' && e.spawn.wake && this.has(e.spawn.wake)) e.state = 'patrol'
      this.challenge(e)
      // Lock the intended target for the full commitment. Only the gate detail can feud.
      if(e.spawn.contest&&!e.current) {
        this.rivals.delete(e)
        if(p.x>=16&&p.x<53&&Math.abs(p.y)<10&&!e.passive) {
          const rival=this.enemies.find(o=>o.spawn.contest===e.spawn.contest&&o.faction!==e.faction&&!o.passive&&
            Math.abs(o.b.y-e.b.y)<1.1&&Math.abs(o.b.x-e.b.x)<13&&
            (Math.abs(p.y-e.b.y)>2||Math.abs(p.x-e.b.x)>Math.min(4.6,Math.abs(o.b.x-e.b.x)))&&
            clearLine(e.b.x,e.b.y+1,o.b.x,o.b.y+1,this.solids))
          if(rival) this.rivals.set(e,rival)
        }
      }
      const rival=this.rivals.get(e)
      const floors=e.spawn.boss==='weight'&&e.b.y>e.spawn.y+.1&&p.y<e.b.y-1.5
        ?this.solids.filter(s=>!this.liftBodies.includes(s)):this.solids
      e.update(dt, rival??this.player, floors, this.enemies, {
        cue: name => { if (Math.abs(e.b.x - this.player.b.x) < 20) this.events.cue(name) },
        defend: (kind, source) => {
          if(!rival) return this.defend(kind,source)
          if(rival.passive) return 'miss'
          const hit=rival.receive(kind,source.b.x,true)
          this.events.cue('hit',rival.b,source.facing,'armor')
          this.saveEncounter(rival,this.enemies.indexOf(rival))
          return hit?.response==='block'?'block':'hurt'
        },
        timber: source=>{
          if(!this.byBrace(source))return false
          this.events.cue('break',{x:source.b.x+source.facing*1.35,y:-1.95},source.facing,'wood')
          this.events.inform('Hammer caught in oak')
          return true
        },
        hazard: (kind, source) => this.emit(kind, source),
        canTell: source => this.events.canTell?.(source.b) ?? true,
      })
      if (!canAct()) break
    }
    if (canAct()) this.advanceHazards(dt)
  }

  private byBrace(e:Enemy){
    const contact=e.b.x+e.facing*1.35
    return e.spawn.duty==='brace'&&e.b.grounded&&Math.abs(e.b.y+2)<.07&&contact>=63&&contact<=69
  }

  private emit(kind: Hazard['kind'], source: Enemy) {
    if (this.hazards.length >= 18) return
    const mesh = this.pool[kind].pop() ?? new T.Mesh(kind === 'censer' ? smokeShape : shotShape,
      kind === 'bolt' ? shotMaterial : smokeMaterial)
    if (kind === 'bolt' && !mesh.userData.emphasis) emphasize(mesh, 'warning', .42)
    const { x, y } = source.b
    const direction = source.facing
    const slope = source.current?.aim ?? 0
    if (kind === 'slam') {
      if(this.byBrace(source)&&!this.has('stack-fallen')){
        this.mark('stack-fallen')
        this.events.inform('Brace split · West steps open')
      }
      if(source.spawn.boss==='weight'){
        this.strokeTime=2.4
        this.switches.add('stroke')
      }
      const span = slamReach(source.b, direction, this.solids, source.current?.wave)
      mesh.position.set(x + direction * span / 2, y + .075, .6)
      mesh.scale.set(span, 1.3, 1.55)
      mesh.visible = span > 0
      this.fx.add(mesh)
      this.hazards.push({ kind, mesh, x, y, direction, life: .18, age: 0, source, hit: true, slope: 0 })
      this.events.cue('ground-slam', { x: x + direction * Math.min(span, 1.35), y: y + .1 }, direction, 'stone')
      return
    }
    mesh.position.set(x, y + 1.02, .54)
    mesh.scale.setScalar(kind === 'bolt' ? 1 : .18)
    mesh.rotation.z = kind === 'bolt' ? Math.atan(direction * slope) : 0
    mesh.visible = true
    this.fx.add(mesh)
    this.hazards.push({ kind, mesh, x, y: y + 1.02, direction, life: kind === 'bolt' ? 1.1 : 1.62, age: 0, source, hit: false, slope })
  }

  private advanceHazards(dt: number) {
    const b = this.player.b
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i]
      h.age += dt
      if (h.kind === 'bolt') {
        const next = h.x + h.direction * 20 * dt
        const nextY = h.y + h.slope * 20 * dt
        if (!clearLine(h.x, h.y, next, nextY, this.solids)) {
          h.life = 0
          this.events.cue('scrape', { x: h.x, y: h.y }, -h.direction, 'stone')
        }
        const low = Math.min(h.y, nextY)
        const high = Math.max(h.y, nextY)
        if (h.life && this.enemies.some(e => e !== h.source && !e.passive &&
          overlaps(low - .025, high + .025, e.b.y, e.b.y + e.b.height) &&
          overlaps(Math.min(h.x, next) - .02, Math.max(h.x, next) + .02, e.b.x - e.b.width / 2, e.b.x + e.b.width / 2))) h.life = 0
        if (h.life && high > b.y + .08 && low < b.y + b.height - .06 &&
            overlaps(Math.min(h.x, next) - .02, Math.max(h.x, next) + .02, b.x - b.width / 2, b.x + b.width / 2)) {
          this.defend('bolt', h.source, h.x - h.direction)
          h.life = 0
        }
        h.x = next
        h.y = nextY
        h.mesh.position.set(next, nextY, .54)
      } else if (h.kind === 'censer') {
        const radius = .3 + Math.min(2.1, h.age * 2.7)
        h.mesh.scale.set(radius, radius * .58, radius * .7)
        if (!h.hit && h.age > .23 && Math.abs(b.y + .9 - h.y) < 1.2 && Math.abs(b.x - h.x) < radius &&
            clearLine(h.x, h.y, b.x, b.y + .9, this.solids)) {
          h.hit = true
          this.defend('censer', h.source, h.x)
        }
      }
      if (h.age >= h.life) {
        this.fx.remove(h.mesh)
        this.pool[h.kind].push(h.mesh)
        this.hazards.splice(i, 1)
      }
    }
  }

  hazardsStep(dt: number) {
    const b = this.player.b
    const wet = this.map.water?.some((pool, i) =>
      b.x > pool.x && b.x < pool.x + pool.w && b.y + 1.05 < this.waterTops[i])
    this.drown = wet ? this.drown + dt : Math.max(0, this.drown - dt * 2.4)
    if (wet && this.drown > dt && this.drown < .071) this.events.inform('Deep current · Reach a ledge')
    if (b.y < this.map.bottom - 3 || this.index === 0 && b.y < -8 && b.x < 53 || this.drown > 1.45) {
      this.player.health = 0
      this.player.interrupt()
    }
  }

  private fixtureFocus(f: Fixture, preferred?: Fixture) {
    if (!this.available(f)) return 0
    if (!this.permitted(f)) return f===preferred && !f.person ? .6 : 0
    if (f.kind === 'control' && f.puzzle && this.has(this.map.puzzles!.find(p => p.id === f.puzzle)!.result)) return 0
    if (f.kind === 'salve' && this.player.health >= maxHealth && this.player.kit.charges >= this.player.kit.capacity) return 0
    const b = this.player.b
    const range = f.kind === 'folio' ? 8.5 : f.kind === 'salve' ? 2.4 : 5
    if (!this.near(f, range, 3) || !clearLine(b.x, b.y + .94, f.x, f.y + .94, this.solids)) return 0
    return f === preferred ? 1 : f.kind === 'folio' ? .71 : .34
  }

  shallowAt(x: number, y: number) {
    return this.map.wet?.some(floor => (!floor.after || this.has(floor.after)) &&
      x >= floor.x && x <= floor.x + floor.w && Math.abs(y - floor.y) < .12)
  }

  draw(time: number, dt: number, cameraX: number, flash: number, reduced: boolean, shelter: number, weather: boolean,
    particles: boolean, warning: number, speech?: SpeakingPose) {
    const traversal=this.player.traversal
    const held=traversal.kind==='chain'
    const preferred=held?undefined:this.target()
    const chain=held?traversal.chain:traversal.kind==='free'&&!preferred?this.nearbyChain():undefined
    const gate=!preferred&&!chain&&traversal.kind==='free'?this.nearbyGate():undefined
    const pickup=preferred?.item?this.dropsOnView.get(preferred.id):undefined
    if(pickup!==this.litLoot){
      if(this.litLoot)this.litLoot.intensity=1
      if(pickup)pickup.intensity=1.48
      this.litLoot=pickup
    }
    this.art.update(time, dt, cameraX, this.liftBodies.map(l => l.y + l.h), this.waterTops,
      flash, f => this.fixtureFocus(f, preferred), reduced, this.player.b.x, f => this.showsPerson(f, preferred),
      this.player.b.y, this.player.b.vx, shelter, weather, particles, f => this.isDiscovered(f), load => {
        const age = this.drops.get(load.flag)
        return age !== undefined ? loadHeight(load, age) : this.has(load.flag) ? load.y : load.start
      }, id => this.signals.has(id), towerStage(this.progress), warning, speech,
      this.grilleClosed?0:this.grilleTime?Math.min(1,this.grilleTime/1.55):1,chain,held,gate?.id)
    if (this.index !== 0) this.reflections.forEach((pool, i) => { pool.y = this.waterTops[i] })
  }

  dispose() {
    this.art.dispose()
    this.rigs.forEach(rig => rig.dispose())
    this.fx.clear()
    this.fx.removeFromParent()
  }
}
