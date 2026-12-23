import { relief } from './architecture'
import {Impressions} from './impressions'
import { refillLinen, shield, title, startKit, place, acquire, equip, fittings, forged, weaponIds, type Weapon } from './kit'
import { techniques } from './comparison'
import { bossIds, type Boss } from './bosses'
import { PointLight, Vector3 } from 'three'
import { View } from './render'
import { Weather, type ImpactSurface } from './weather'
import { Rig } from './rig'
import { fixed } from './locomotion'
import { Input } from './input'
import { move, type Body } from './collision'
import { Sound } from './audio'
import { Interface, type Mode } from './ui'
import { District, type DialogueOption } from './district'
import { areas, type Point } from './campaign'
import { arenaCap, arenaChains, arenaIndex, arenaMap, arenaOpponent, pitSlots, TrainingSession } from './arena'
import { maxHealth } from './player'
import { phase, slamReach } from './combat'
import { folios, type Ending } from './chronicle'
import { canEnd, fresh, keyFor, load, remember, saveKey, type Progress } from './save'
import { distantLightning } from './emphasis'
import { towerStage, warningDue } from './towerState'
import type { Replica } from './dialogue'
import { practices, tutorialHint, type Practice } from './tutorial'
import { landingBias, overlooksDrop } from './cameraGuide'
import { objective } from './objectives'
import { BugReport } from './bugReport'

const root = document.querySelector<HTMLElement>('#game')!
const report = new BugReport()
let view: View
try {
  view = new View(root)
} catch (error) {
  root.textContent = 'Vesper Underwater needs a browser with WebGL 2 enabled.'
  const download = document.createElement('button')
  download.textContent = 'Download bug report'
  download.addEventListener('click', () => report.download())
  root.append(download)
  throw error
}

const weather = new Weather(view.scene)
const sound = new Sound()
const rig = new Rig('player')
const lantern = new PointLight(0xdb9f65, 0, 4.3, 1.8)
const impressions=new Impressions(view.scene)
const tip = new Vector3()
view.scene.add(rig.root, lantern)
const loaded = load({ getItem: key => localStorage.getItem(key) })
let saved: Progress | null = loaded.progress
let previous = loaded.previous
let progress = saved ?? fresh()
let training: TrainingSession | undefined
let practiceReturn: Mode = 'playing'
let world: District
let time = 0
let hitStop = 0
let shake = 0
let nextBell = 13
let warningStrike = 0
let lastStep = 0
let notice = ''
let noticeTimer = 0
let mapTimer = 0
let areaIntro = 0
let inspectHold = 0
const lastNotice = new Map<string, number>()
const threatScreen = { x: 0, y: 0 }
let glance: { x: number; time: number } | undefined
let recoil = 0
const parryFlareTime = .16
let parryFlare = 0
let accumulated = 0
let last = performance.now()
let inventoryFrom: Mode = 'playing'
let returnMode: Mode = 'playing'
let newFrom: Mode = 'start'
let confirmKind: 'new' | 'ending' = 'new'
let dialogueOptions: DialogueOption[] = []
let dialogue: { title: string; reaction?: string; lines: Replica[]; index: number } | undefined
let debug: Awaited<ReturnType<typeof import('./debug')['debugTools']>> | undefined

const ui = new Interface(root, {
  act, pause, journal, changed: settings => sound.mix(settings),
})
sound.mix(ui.settings)
// Register before the game's key handlers. Window-targeted synthetic keys
// can run listeners in registration order even with capture enabled.
if (import.meta.env.DEV) {
  window.addEventListener('keydown',e=>debug?.lab?.outside(e),true)
  window.addEventListener('keyup',e=>debug?.lab?.outside(e),true)
}
const input = new Input(view.renderer.domElement, () => ui.mode === 'playing', pause, code => {
  if (code === 'F2') view.raw = !view.raw
  else debug?.key(code)
}, journal, () => {
  if (ui.mode === 'dead') { act('respawn'); return true }
  if (ui.mode === 'read' && dialogue && dialogue.index + 1 < dialogue.lines.length) { act('dialogue-next'); return true }
  return false
})

function persist() {
  if (training) return
  saved = progress
  previous = true
  try {
    localStorage.setItem(saveKey, JSON.stringify(progress))
    ui.persistence(true)
  } catch { ui.persistence(false) }
}

function roomAudio(shelter = world.room().shelter) {
  const audible=!document.hidden && !(import.meta.env.DEV && debug?.lab)
  sound.ambience(shelter, audible && ui.mode === 'playing', audible && ui.mode === 'read' && !!dialogue, world.index)
}

function changeMode() {
  input.clear()
  world.player.clearCommands()
  if (ui.mode !== 'playing') world.player.cancelCharge()
  accumulated = 0
  roomAudio()
}
function screen(mode: Mode) {

  dialogue = undefined
  dialogueOptions = []
  ui.screen(mode, saved, previous, Boolean(training))
  if(mode==='start'||mode==='dead'||mode==='complete'){impressions.reset();rig.resetAppearance()}
  if (mode !== 'playing') report.event('screen', mode)
  changeMode()
}
function read(title: string, text: string, reaction?: string, options: DialogueOption[] = [], lines: Replica[] = []) {

  dialogue = lines.length ? { title, reaction, lines, index: 0 } : undefined
  dialogueOptions = options
  returnMode = 'playing'
  if (dialogue) presentReplica()
  else { ui.read(title, text, reaction, options.map(option => option.label)); changeMode() }
}

function presentReplica() {
  if (!dialogue) return
  const { title, reaction, lines, index } = dialogue
  const more = index + 1 < lines.length
  ui.read(title, lines[index].subtitle, more ? undefined : reaction, more ? [] : dialogueOptions.map(option => option.label), more)
  report.event('dialogue', lines[index].id)
  changeMode()

}
function choose(pending?: Ending) {
  if (!canEnd(progress)) return
  confirmKind = 'ending'
  ui.choice(pending)
  changeMode()
}
function activateAudio() {
  void sound.start().then(() => roomAudio()).catch(console.warn)
}

function enter(retry = false, exercise?: Point, anchor?: string) {

  dialogue = undefined
  world?.dispose()
  const local = training ? fresh() : progress
  if (training) {
    local.anchor = anchor ?? 'yard'
    local.kit = training.kit
    if (training.boss) local.flags.push(keyFor(arenaIndex, 'pit-open'))
  }
  if (retry) refillLinen(local.kit)
  world = new District(training ? arenaIndex : progress.area, local, view.scene, {
    inspect:showKit, persist, inform, cue, read, choose, transition, dismiss: () => screen('playing'), practice,
    mapChanged(flag) { mapTimer = 3; ui.mapChanged(true); report.event('route opened', flag) },
    checkpoint(id) { report.event('checkpoint', id) },
    canTell(at) { return view.project(at.x, at.y + 2.7, .03, threatScreen) && threatScreen.x>28 && threatScreen.x<view.viewport.width-28 && threatScreen.y>24 },
    station() { practiceReturn = 'playing'; showTraining() },
    look(at) { glance = { x: at.x, time: .58 } },
    folio(index) {
      inform('Folio recovered · Read it in the journal (Tab)')
      report.event('folio recovered', String(index + 1))
    },
  }, training && { map: training.boss==='weight'?{...arenaMap,lifts:[{id:'returnStroke',x:111,w:3,bottom:0,top:1.58,power:'stroke',upper:'stroke'},{id:'drum',x:104,w:4,bottom:0,top:2.48,power:'stage-up',upper:'stage-up'}]}:arenaMap, chains: arenaChains, enemies: training.opponents() })
  if (training) {
    world.player.practiceInvulnerable = training.invulnerable
    if (training.boss) exercise = { x: 105.5, y: 0 }
    if (exercise) Object.assign(world.player.b, { x: exercise.x, px: exercise.x, y: exercise.y, py: exercise.y })
  }
  const { x, y } = world.player.b
  if (retry) world.player.invulnerable = .55
  ui.actors.reset(world)
  ui.trainingHud(Boolean(training))
  view.setBounds(world.map.width, world.map.bottom, world.map.top)
  view.jumpTo(x, y)
  rig.resetAppearance()
  impressions.reset()
  weather.reset()
  hitStop = shake = noticeTimer = mapTimer = inspectHold = areaIntro = 0
  lastNotice.clear()
  ui.mapChanged(false)
  glance = undefined
  recoil = 0
  parryFlare = 0
  warningStrike = 0
  lastStep = time
}

function transition(index: number, side: 'east' | 'west') {
  if (training) return
  if (!areas[index]) return
  progress.area = index
  progress.anchor = side === 'west' ? areas[index].checkpoints[0].id : 'east'
  enter()
  if (side === 'west' && remember(progress.checkpoints, keyFor(index, progress.anchor))) world.player.rest()
  persist()
  areaIntro = 2.4
  report.event('arrived', `${index}:${side}`)
  changeMode()
}

function atStation() {
  const b = world.player.b
  return world.map.fixtures.some(f => f.kind === 'station' && Math.abs(f.x - b.x) < 2.35 && Math.abs(f.y - b.y) < 1.15)
}

function showTraining(message = '') {
  if (!training) return
  ui.arena(training, atStation(), message)
  changeMode()
}

function trainingAction(action: string) {
  if (action === 'training' && ui.mode === 'start') {
    training = new TrainingSession()
    enter()
    screen('playing')
    activateAudio()
    return true
  }
  if (!training) return false
  if (action === 'title') {
    training = undefined
    enter()
    screen('start')
    return true
  }
  if (ui.mode === 'arena') training.selection = ui.trainingSelection() ?? training.selection
  if (action.startsWith('solo-') && ui.mode === 'arena') {
    const id = action.slice(5) as Boss
    training.boss = bossIds.includes(id) ? id : undefined
    enter(true, undefined, training.boss ? 'apron' : 'yard')
    screen('playing')
  } else if(action==='arena-pack'||action==='arena-loot'||action.startsWith('tech-')) {
    const lesson=action.slice(5) as Weapon
    const technique=weaponIds.includes(lesson)
    training.kit=startKit(true)
    training.boss=undefined
    training.guided=false
    if(action==='arena-loot') {
      const pieces=[...Object.keys(fittings),...Object.keys(forged)]
      for(const id of pieces.slice(0,8)) acquire(training.kit,id)
      for(const [i,id] of pieces.slice(8).entries()) place(training.kit,{id,area:arenaIndex,x:50.8+i*1.4,y:0})
    }
    if(technique) {
      equip(training.kit,lesson,0)
      training.cadence=2.8
    }
    const x=!technique?50:lesson==='hammer'?56.7:lesson==='spear'?104:69.8
    if(lesson==='spear') training.roster=[{type:'duelist',x:111,y:0,min:103,max:118,name:'Advancing partner'}]
    enter(true,{x,y:0},'apron')
    if(lesson==='spear') world.mark('pit-open')
    screen('playing')
    inform(technique?techniques[lesson]:action==='arena-loot'?'I · Pin a piece, hover another, compare slots, favorite and move. E · Exchange ground loot.':'Loan kit restored · I to equip')
  } else if (action === 'arena-switch') {
    enter(true, {x:50, y:0}, 'apron')
    screen('playing')
    inform('R swaps ready slots · Strike a partner, wait for recovery and switch. I changes the pair.')
  } else if (action === 'arena-wound') {
    world.player.rest()
    world.player.health -= 2
    screen('playing')
    inform('H on safe ground · Bind two wounds. I to select weapons, R to switch.')
  } else if (action === 'arena-clear') {
    training.roster = []
    world.clearSparring()
    ui.actors.reset(world)
    showTraining('Sparring ring cleared.')
  } else if (action === 'respawn' || action === 'arena-reset' || action === 'arena-task') {
    enter(true, action === 'arena-task' ? training.task : undefined, world.checkpointId)
    screen('playing')
  } else if ((action === 'arena-spawn' || action === 'arena-formation') && ui.mode === 'arena' && atStation()) {
    const { id, passive } = training.selection
    const count = action === 'arena-formation' ? 2 : training.selection.count
    if (!Number.isInteger(count) || count < 1 || count + training.roster.length > arenaCap) {
      showTraining(`The ring holds ${arenaCap} partners. Clear a place or choose fewer.`)
      return true
    }
    const formation = action === 'arena-formation'
    const visibleSlots = pitSlots.flatMap(x => {
      const spawn = arenaOpponent(formation ? 'warden' : id, x, passive)
      return spawn && world.canPlaceSparring(x, spawn.y) && view.project(x, spawn.y + 1.55, 0, threatScreen) ? [spawn] : []
    })
    if (formation) {
      const x = world.player.b.x
      visibleSlots.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))
    }
    const slots = visibleSlots.slice(0, count)
    if (slots.length !== count) {
      showTraining('There is not enough clear ring space in view. Choose fewer partners or stand nearer the bars.')
      return true
    }
    for (const [i, slot] of slots.entries()) {
      const spawn = formation && i === 1 ? arenaOpponent('spear', slot.x, passive)! : slot
      if (world.addSparring(spawn)) training.roster.push(spawn)
    }
    world.mark('pit-open')
    ui.actors.reset(world)
    showTraining('Partners placed. Return to the yard when ready.')
  } else if (action === 'arena-guided') {
    training.guided = !training.guided
    if (training.guided && !training.task) { training.completed.clear(); training.skipped.clear() }
    showTraining()
  } else if (action === 'arena-skip') {
    if (training.task) training.skipped.add(training.task.id)
    showTraining()
  } else if (action === 'arena-invulnerable') {
    training.invulnerable = !training.invulnerable
    world.player.practiceInvulnerable = training.invulnerable
    showTraining()
  } else if (action === 'arena-heal') {
    world.player.rest()
    showTraining('Health restored.')
  } else if (action === 'arena-instructor') {
    const rates = [0, 2.8, 2.1, 1.65]
    training.cadence = rates[(rates.indexOf(training.cadence) + 1) % rates.length]
    const instructor = world.enemies.find(enemy => enemy.spawn.name === 'Guard instructor')
    if (instructor && !instructor.passive) {
      instructor.spawn.cadence = training.cadence
      instructor.spawn.practice = training.cadence ? 'drill' : 'passive'
      instructor.current = null
      instructor.timer = training.cadence
    }
    showTraining()
  } else if (action === 'close-panel' && ui.mode === 'arena') screen(practiceReturn)
  else return false
  return true
}

window.addEventListener('keydown', event => {
  if (event.code === 'KeyI' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey &&
      ['playing','inventory','arena','pause'].includes(ui.mode)) {
    event.preventDefault()
    act('inventory')
  }
})

function showKit(ground?:string,story?:string) {
  inventoryFrom=ui.mode
  const p=world.player
  p.clearAttackBuffer()
  const source=world
  const pickup=p.kit.ground.find(d=>d.id===ground)
  const position=pickup && {x:pickup.x,y:pickup.y}
  ui.inventory(Boolean(training),p,()=>world.dropSpot(),transfer=>{
    if(transfer) world.syncLoot()
    persist()
    if(transfer) sound.cue('checkpoint')
  },()=>act('inventory'),()=>source===world && !!pickup && pickup.area===world.index &&
    pickup.x===position?.x && pickup.y===position.y && p.kit.ground.includes(pickup) && pickup.id===ground && world.target()?.id===ground,ground,story)
  changeMode()
}

function act(action: string) {
  const p = world.player
  if (action === 'inventory') {
    if (ui.mode === 'inventory') {
      if (inventoryFrom === 'arena') showTraining()
      else screen(inventoryFrom)
    } else if (ui.mode === 'playing' || ui.mode === 'arena' || ui.mode === 'pause') {
      if (p.current?.kind === 'heavy' && !p.current.released) { inform('Release the heavy strike first'); return }
      showKit()
    }
    return
  }
  if (ui.mode === 'inventory') return
  if (trainingAction(action)) return
  if (action === 'bug-report') { report.download(); return }
  if (action === 'tutorial-reset') {
    progress.tutorial = []
    if (saved) persist()
    ui.tutorialReset()

  } else if (action === 'dialogue-next' && dialogue && dialogue.index + 1 < dialogue.lines.length) {
    dialogue.index++
    presentReplica()

  } else if (action === 'continue' && saved) {
    progress = saved
    enter()
    screen(progress.ending ? 'complete' : 'playing')
    if (!progress.ending) areaIntro = 2.4
    activateAudio()
  } else if (action === 'new') {

    newFrom = ui.mode
    confirmKind = 'new'
    ui.confirmNew(previous)
    changeMode()
  } else if (action === 'new-confirm') {
    progress = fresh()
    time = 0
    nextBell = 13
    enter()
    remember(progress.checkpoints, keyFor(0, progress.anchor))
    persist()
    screen('playing')
    areaIntro = 2.4
    activateAudio()
  } else if (action === 'cancel') screen(newFrom)
  else if (action === 'resume') { screen('playing'); activateAudio() }
  else if (action === 'respawn') { report.event('retry', progress.anchor); enter(true); persist(); screen('playing') }
  else if (action === 'title') screen('start')
  else if (action === 'journal') journal()
  else if (ui.mode === 'read' && /^dialogue-\d+$/.test(action)) dialogueOptions[Number(action.slice(9))]?.select()
  else if (action === 'close-panel') screen(ui.mode === 'choice' ? 'playing' : returnMode)
  else if (action === 'choose-open' || action === 'choose-restored') choose(action === 'choose-open' ? 'open' : 'restored')
  else if (action === 'choose-back') choose()
  else if ((action === 'ending-open' || action === 'ending-restored') && canEnd(progress)) {
    progress.ending = action === 'ending-open' ? 'open' : 'restored'
    persist()
    screen('complete')
  }
}

function pause() {
  if (ui.mode === 'inventory') { act('inventory'); return }
  if (ui.mode === 'playing') screen('pause')
  else if (ui.mode === 'pause') screen('playing')
  else if (ui.mode === 'confirm') {
    if (confirmKind === 'new') screen(newFrom)
    else choose()
  } else if (ui.mode === 'arena') act('close-panel')
  else if (ui.mode === 'choice') screen('playing')
  else if (ui.mode === 'journal' || ui.mode === 'read') screen(returnMode)
}
function journal() {
  if (training) {
    if (ui.mode === 'arena') { act('close-panel'); return true }
    if (ui.mode === 'playing' || ui.mode === 'pause') { practiceReturn = ui.mode; showTraining(); return true }
    return false
  }
  if (ui.mode === 'journal') { screen(returnMode); return true }
  if (ui.mode !== 'playing' && ui.mode !== 'pause') return false

  returnMode = ui.mode
  ui.journal(progress, world.current, persist, world.crossing, ()=>{world.crossing=undefined})
  changeMode()
  return true
}
function suspend() {
  if(import.meta.env.DEV && debug?.lab)return
  input.clear()

  if (ui.mode === 'playing') screen('pause')
}
window.addEventListener('blur', suspend)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend()
  roomAudio()
})

function inform(text: string) {
  if (time - (lastNotice.get(text) ?? -Infinity) < 2.3) return
  lastNotice.set(text, time)
  notice = text
  noticeTimer = 3.75
}

function practice(kind: Practice) {
  if (training) {
    if (training.guided && training.task?.id === kind) inform('Exercise complete')
    training.completed.add(kind)
  } else {
    const milestone = practices.find(item => item === kind)
    if (milestone && remember(progress.tutorial, milestone)) persist()
  }
}
function boardAt(b:Body){
  return world.solids.some(s=>s.oneWay&&Math.abs(s.y+s.h-b.y)<.07&&b.x>s.x&&b.x<s.x+s.w)
}

function cue(kind:string,at?:Point,direction=0,surface:ImpactSurface='armor',playerDefense=false,heavyGuard=false) {
  if(kind==='bandaged'){persist();return}
  const blow=world.player.current
  const strike=kind==='hit'&&surface!=='flesh'&&surface!=='mechanism'&&surface!=='wood'&&surface!=='stone'&&blow?
    blow.kind==='charge'?'charged':blow.weapon==='sword'?'nick':blow.weapon==='spear'?'thrust':blow.weapon:undefined
  sound.cue(strike??(kind==='warning'?'tell':kind==='load-hit'||kind==='ground-slam'?'slam':
    kind==='equipment'?surface==='wood'?'split':'shatter':kind))
  const p=world.player,b=p.b,reduced=ui.settings.reducedFlashes
  const heavy=!!p.current&&['heavy','charge','fall'].includes(p.current.kind)
  if(at&&playerDefense)rig.impact(at.x,at.y,kind==='hurt'?'chest':'shield',kind==='parry'||kind==='break'?.96:.34)
  if(playerDefense&&kind==='block')rig.motion.block=heavyGuard?1.24:.63
  if(playerDefense&&kind==='parry')rig.motion.block=.27
  if(blow&&!playerDefense&&at&&(kind==='hit'||kind==='block'||kind==='equipment')){
    rig.motion.contact=blow.weapon==='spear'?-.59:blow.weapon==='hammer'?-.46:blow.weapon==='sword'?-.1:-.33
  }
  if(playerDefense&&kind==='break')rig.motion.opened=1
  const landingStrike=kind==='land'&&p.current?.kind==='fall'&&!p.current.landed
  if(ui.settings.particles&&!landingStrike&&kind!=='slide'){
    const point=kind==='miss'?rig.weaponPoint(tip):at
    const launch=kind==='chain-launch'
    const facing=launch?-Math.sign(b.vx):direction||p.facing
    const event=strike??(kind==='break'&&surface==='mechanism'?'hit':kind)
    impressions.emit(event,point?.x??b.x,point?.y??b.y+(launch?1.82:.09),facing,
      (kind==='slam'||kind==='land')&&boardAt(b)?'wood':surface,reduced,playerDefense&&kind==='block'?(heavyGuard?1.22:.79):heavy&&kind==='hit'?1.19:1)
  }
  if(!landingStrike&&(kind==='step'||kind==='land'||kind==='slam')&&world.shallowAt(b.x,b.y)){
    if(ui.settings.particles){
      impressions.emit('water',b.x,b.y+.09,0,'water',reduced)
      weather.disturbance(b.x,b.y)
    }
    sound.cue('waterstep')
  }
  if(kind==='step'&&Math.abs(b.vx)>3)world.signal(b,'step')
  if(kind==='slam'||kind==='break'||kind==='equipment'||kind==='hurt'||kind==='parry'||kind==='hit')
    world.signal(at??b,'impact')
  if(kind==='slam'||kind==='parry'||kind==='hurt')recoil=.24
  if(kind==='parry')parryFlare=parryFlareTime
  if(kind==='hurt')parryFlare=0
  // Keep existing simulation freezes. Ground attacks without a target
  // have no stop, so the next collision test is never deferred by a decal.
  if(kind==='ground-slam'||kind==='slam'){
    shake=Math.max(shake,kind==='ground-slam'?.14:.11)
    return
  }
  if(!at||kind==='lever'||kind==='bell'||kind==='scrape'||kind==='block'&&surface==='mechanism')return
  const large=kind==='break'||kind==='equipment'||kind==='parry'||kind==='hurt'||kind==='load-hit'
  const amplitude=kind==='block'?.032:kind==='equipment'||kind==='load-hit'?.15:
    kind==='parry'?.076:large||heavy?.105:.054
  shake=Math.max(shake,amplitude)
  hitStop=Math.max(hitStop,large?.067:.038)
}
function simulatedStep() {
  const p = world.player
  const b = p.b
  if (hitStop > 0) {
    hitStop -= fixed
    b.px = b.x
    b.py = b.y
    for (const { b } of world.enemies) { b.px = b.x; b.py = b.y }
    return
  }
  input.beginStep()
  time += fixed
  noticeTimer -= fixed
  areaIntro -= fixed
  if (mapTimer > 0 && (mapTimer -= fixed) <= 0) ui.mapChanged(false)
  shake = Math.max(0, shake - fixed * 1.15)
  if (time >= nextBell) {
    const stage = towerStage(progress)
    const room = world.room()
    if (!training && stage !== 4 && (progress.area === 0 || progress.area === 1 || progress.area >= 4) && room.shelter < 2) {
      sound.cue(stage >= 2 ? (room.shelter ? 'tower-muffled' : 'tower-chain') : 'distant')
    }
    nextBell = time + (stage === 2 || stage === 3 ? 11 : 31) + Math.random() * 9
  }
  if (p.health <= 0) {
    if (p.death === 0) { input.clear(); p.interrupt() }
    p.death += fixed
    b.vy = Math.max(-22, b.vy - 24 * fixed)
    b.vx *= .95
    move(b, world.solids, fixed)
    if (p.death > (training ? .18 : .55)) screen('dead')
    return
  }

  world.moveMechanisms(fixed)
  if (p.health <= 0) return
  if (input.take('swap')) {
    if (p.swap()) { inform(title(p.kit.ready[p.kit.slot]!)); persist() }
    else inform(p.kit.ready.every(Boolean) ? 'Switch after recovery on safe ground' : 'I · Assign a second weapon to slot II')
  }
  if (input.take('bandage') && !p.bandage())
    inform(!p.kit.charges ? 'No linen · Find a checkpoint' : p.health >= maxHealth ? 'Health full' : 'Bind wounds after recovery on safe ground')
  const interact = input.take('use')
  const nearby = interact ? world.target() : undefined
  const preferChain = !nearby || input.down('up') &&
    (nearby.item || nearby.kind==='control' || nearby.kind==='inscription')
  const chainUse = interact && (p.traversal.kind === 'chain' || preferChain && Boolean(world.nearbyChain()))
  if (chainUse) world.use()
  const dashing=p.dodge>0,before=p.traversal.kind
  p.update(fixed,input,world.solids,cue,practice,world.traversal)
  if(ui.settings.particles){
    const event=!dashing&&p.dodge>0?'dash':dashing&&p.dodge<=0?'stop':
      before!==p.traversal.kind&&p.traversal.kind==='kick'?'kick':
      before!==p.traversal.kind&&p.traversal.kind==='slide'?'slide':undefined
    if(event){
      const side=Math.sign(b.vx)||p.facing
      impressions.emit(event,b.x-side*.38,b.y+(event==='kick'?.73:.1),event==='kick'?side:-side,
        boardAt(b)?'wood':'stone',ui.settings.reducedFlashes)
    }
  }
  const inspecting = input.down('down') && !input.down('jump') && !p.current && p.traversal.kind === 'free' && p.stun <= 0 && p.dodge <= 0 && overlooksDrop(b, world.solids)
  inspectHold = inspecting ? Math.min(.35, inspectHold + fixed) : 0
  if (inspectHold >= .32) practice('look')
  if (p.current) {
    world.attackFixtures(p.current)
    world.attackEnemies(p.current)
  }
  if (hitStop <= 0) world.advanceEnemies(fixed, () => hitStop <= 0)
  world.hazardsStep(fixed)
  if (p.health <= 0) return
  if (b.grounded && p.traversal.kind !== 'slide' && Math.abs(b.vx) > 1.5 && time - lastStep > (Math.abs(b.vx) > 5 ? .31 : .47)) {
    lastStep = time
    cue('step')
  }
  const room = world.prepareRoom()
  if (!training && warningDue(progress, room.shelter, b.x)) {
    world.mark('tower-warning')
    warningStrike = time
    nextBell = time + 12
    sound.cue('tower-warning')
    inform('One test stroke from the tower · Find the flood brake')
  }
  const target = world.target()
  if (interact && !chainUse) {
    const current = world
    world.use(target)
    if (current !== world || ui.mode !== 'playing') return
  }
  const hint = training ? [training.invulnerable && 'Invulnerability on', training.guided &&
    (training.task?.text() ?? 'Guided course complete · Tab for free practice')].filter(Boolean).join(' · ') :
    ui.settings.tutorialHints && progress.area === 0 ? tutorialHint(progress.tutorial, b.x, b.y,
    world.enemies.some(e => e.shielded && !e.passive && Math.abs(e.b.x - b.x) < 6 && Math.abs(e.b.y - b.y) < 1.8),
    !world.has('approach-load') && b.x > 31 && b.x < 37 && b.y > -.3,
    b.x > 51 && b.x < 77 && overlooksDrop(b, world.solids)) : ''
  const prompt = p.traversal.kind === 'chain' ? world.chainPrompt() : world.prompt(world.target()) || world.chainPrompt()
  ui.equipmentHud(p.kit, p.applying ? 'Binding' : p.healing ? 'Mending' : p.stun > 0 ? 'Stagger' :
    p.current && phase(p.current) === 'recovery' ? 'Recover' : p.techniqueHint)
  ui.update(areaIntro > 0 ? world.map.name : room.name, noticeTimer > 0 ? notice : '', prompt, world.crossing?.hint??hint)
}

// A narrow dark contact patch, flush with the front coping. Its lifetime
// follows the drawable, including hidden actors and encounter disposal.
const contacts=new WeakMap<Rig,ReturnType<typeof relief>>()
function drawBody(rig: Rig, b: Body, facing: number, alpha: number) {
  rig.root.position.set(b.px + (b.x - b.px) * alpha, b.py + (b.y - b.py) * alpha, .02)
  rig.root.scale.x = facing
  let shadow=contacts.get(rig)
  if(!shadow){
    shadow=relief(rig.root,'shade',0,-.036,2.34,b.width*1.18,.107,.24)
    contacts.set(rig,shadow)
  }
  shadow.visible=b.grounded
}

const exposure=[1,.28,0]
function frame(now: number) {
  const before=time
  const dt = Math.max(0, Math.min(.075, (now - last) / 1000))
  last = now
  if (import.meta.env.DEV && debug?.lab) {
    debug.lab.draw(dt)
    animation = requestAnimationFrame(frame)
    return
  }
  if (ui.mode === 'playing') {
    accumulated += dt
    while (accumulated + 1e-10 >= fixed && ui.mode === 'playing') {
      accumulated = Math.max(0, accumulated - fixed)
      simulatedStep()
    }
  }
  const p = world.player
  const b = p.b
  const alpha = ui.mode==='playing'&&hitStop<=0?accumulated/fixed:1
  const renderTime = ui.mode === 'start' || ui.mode === 'complete' ? now / 1000 : time
  const settings = ui.settings
  const active = ui.mode === 'playing'
  const visualDt=active?Math.max(0,time-before):ui.mode==='start'||ui.mode==='complete'?dt:0
  if(impressions.track(b))rig.resetAppearance()
  impressions.update(visualDt,settings.particles&&ui.mode!=='start'&&ui.mode!=='dead'&&ui.mode!=='complete')
  if (active) {
    recoil = Math.max(0, recoil - visualDt)
    parryFlare = Math.max(0, parryFlare - visualDt)
    if (glance && (p.current || p.stun > 0 || Math.abs(b.vx) > 2.2 || (glance.time -= visualDt) <= 0)) glance = undefined
  }
  const looking = glance && !p.current && p.health > 0 ? Math.sign(glance.x - b.x) : 0
  const speaking = ui.mode === 'read' && dialogue ? dialogue.lines[dialogue.index].speaker : undefined
  drawBody(rig, b, ui.mode === 'read' && looking ? looking : p.facing, alpha)
  const rain=(body:Body)=>settings.weather?exposure[world.room(body).shelter]??0:0
  rig.pose({
    rain:rain(b),
    equipped:p.kit.ready[p.kit.slot],guardId:p.kit.shield,
    wield: p.weapon, carried: shield(p.kit.shield), binding: p.applying,
    time: renderTime, velocity: b.vx, upward: b.vy, grounded: b.grounded || ui.mode === 'start',
    landing: p.landing, dodge: Math.min(1, Math.max(0, p.dodge / .10)) * p.dodgeDirection * p.facing * (Math.abs(b.vx)<.01?.21:1),
    hurt: p.stun > 0 && p.health > 0, death: p.death,
    action: p.current, ready: false, mantle: !!p.mantle, guarding: p.guarding, parry: p.parry > 0,
    traversal: p.traversal.kind, zip: p.zipTime > 0, climb: p.traversal.kind === 'chain' ? p.traversal.climb : 0,
    chainAim: p.traversal.kind === 'chain' ? (Number(input.down('right')) - Number(input.down('left'))) * p.facing : 0,
    reducedFlashes: settings.reducedFlashes,
    parryAccent: p.health > 0 ? parryFlare / parryFlareTime : 0,
    injured: p.health === 1, recoil, attention: looking * p.facing,
    speaking: speaking === 'milos' ? now / 1000 : 0,
    dt:visualDt,
    ledgeX:p.mantle?((p.mantle.outside+p.mantle.inside)*.5-b.x)*p.facing:undefined,
    ledgeY:p.mantle?p.mantle.top-b.y:undefined,
  })
  let nearestLamp = 15
  let threatX: number | undefined
  let threatDistance = 7.2
  lantern.intensity = 0
  world.enemies.forEach((enemy, i) => {
    const figure = world.rigs[i]
    figure.root.visible = !(enemy.spawn.boss === 'bell' && !training && !enemy.bossActive && !world.has('challenge-bell')) && enemy.state !== 'released' && enemy.state !== 'waiting'
    if (!figure.root.visible) return
    drawBody(figure, enemy.b, enemy.facing, alpha)
    figure.pose({
      duty:enemy.working?enemy.spawn.duty:undefined,
      rain:rain(enemy.b),dt:visualDt,second: enemy.second,
      time: renderTime + i * .39, velocity: enemy.b.vx, upward: enemy.b.vy, grounded: enemy.b.grounded,
      landing: 0, dodge: 0, hurt: enemy.state === 'stagger', death: enemy.death,
      action: enemy.current, ready: enemy.shielded && (enemy.state === 'approach' || enemy.state === 'alert'),
      reducedFlashes: settings.reducedFlashes, yielding: enemy.state === 'yielded',
      speaking: speaking && enemy.state === 'yielded' && glance && Math.abs(glance.x - enemy.b.x) < .7 ? now / 1000 : 0,
      shield: enemy.equipment.condition('shield'), spear: enemy.equipment.condition('spear'), helmet: enemy.equipment.condition('helmet'),
      groundTell: enemy.current?.kind === 'slam' && phase(enemy.current) === 'windup' ? slamReach(enemy.b, enemy.facing, world.solids, enemy.current.wave) : 0,
    })
    if(settings.particles&&active)impressions.trace(figure,enemy.passive||enemy.state==='stagger'?null:enemy.current,enemy.b,enemy.facing,settings.reducedFlashes,world.solids)
    const distance = Math.hypot(enemy.b.x - b.x, enemy.b.y - b.y)
    if (enemy.engaged && Math.abs(enemy.b.y - b.y) < 2 && distance < threatDistance &&
      view.project(figure.root.position.x, figure.root.position.y + 1.55, .03, threatScreen)) {
      threatDistance = distance
      threatX = figure.root.position.x
    }
    if (enemy.spawn.type === 'lamp' && enemy.state !== 'dead' && distance < nearestLamp) {
      nearestLamp = distance
      lantern.position.copy(figure.weaponPoint(tip))
      lantern.position.z = -1.2
      lantern.intensity = 1.8
    }
  })
  const camera = view.center
  const room = world.room()
  const atmosphericDt=visualDt
  if(settings.particles&&active)impressions.trace(rig,p.health>0?p.current:null,b,p.facing,settings.reducedFlashes,world.solids)
  const lightning = settings.weather ? distantLightning(renderTime, room.shelter, settings.reducedFlashes) : 0
  world.draw(renderTime, atmosphericDt, camera.x, lightning, settings.reducedFlashes, room.shelter, settings.weather, settings.particles,
    warningStrike ? Math.max(0, 1 - (time - warningStrike) * .9) : 0,
    speaking && glance ? { speaker: speaking, x: glance.x, time: now / 1000 } : undefined)
  weather.update(renderTime, atmosphericDt, camera.x, camera.y, room.shelter, world.reflections, settings.weather)
  roomAudio(room.shelter)
  debug?.draw()
  view.reduced=settings.reducedFlashes
  view.render(rig.root.position.x, rig.root.position.y, b.vx, visualDt,
    settings.shake && active ? shake : 0, renderTime, settings.cell, settings.brightness, settings.glow,
    active ? (inspectHold >= .32 ? 2.25 : landingBias(b, world.solids)) : 0, threatX)
  ui.actors.update(world, view, active ? dt : 0, active, settings.enemyBars, rig.root.position)
  animation = requestAnimationFrame(frame)
}

enter()
screen('start')
report.context(() => {
  const { cell, brightness, glow, shake, reducedFlashes, weather, particles, enemyBars, mute,
    tutorialHints, masterVolume, musicVolume, ambienceVolume, rainVolume, effectsVolume } = ui.settings
  const { x, y } = world.player.b
  return { area: world.map.name, district: world.index, room: world.current, checkpoint: world.checkpointId,
    player: { x, y, health: world.player.health, facing: world.player.facing }, mode: ui.mode,
    objective: training ? training.task?.id ?? 'free-practice' : objective(progress).id,
    saveVersion: world.progress.version, folios: world.progress.folios, flags: world.progress.flags,
    encounters: world.progress.encounters, evidence: world.progress.witnessed, tutorial: world.progress.tutorial,
    settings: { cell, brightness, glow, shake, reducedFlashes, weather, particles, enemyBars, mute, tutorialHints,
      masterVolume, musicVolume, ambienceVolume, rainVolume, effectsVolume }, currentLine: dialogue?.lines[dialogue.index].id }
})
if (import.meta.env.DEV) {
  void import('./debug').then(({ debugTools }) => {
    debug = debugTools(root, view.scene, () => world, {
      labActive(open) {
        input.clear()
        if(open && ui.mode==='playing'){
          world.player.clearCommands()
          world.player.cancelCharge()
        }
        last=performance.now()
        roomAudio()
      },
      area(index) {
        if (training) return
        for (let i = 0; i < index; i++) grant(i)
        transition(index, 'west')
        screen('playing')
      },
      respawn() { enter(); screen('playing') },
      patrols() { world.respawnPatrols() },
      encounter() {
        if (world.restartEncounter()) { changeMode(); weather.reset(); impressions.reset(); rig.resetAppearance(); hitStop = shake = 0; ui.actors.reset(world); inform('Named encounter restarted') }
        else inform('No active named encounter to restart')
      },
      inspect: () => report.snapshot().state,
      grant(index) { if (training) return; for (let i = 0; i <= index; i++) grant(i); persist(); enter(); screen('playing') },
      step(n) { for (let i = 0; i < n && ui.mode === 'playing'; i++) simulatedStep() },
      progress: () => progress,
      metrics() {
        const { memory, programs } = view.renderer.info
        return { ...memory, programs: programs?.length ?? 0, sceneChildren: view.scene.children.length, surfaces:view.surfaceStats }
      },
    })
  })
}
function grant(index: number) {
  for (const puzzle of areas[index].puzzles ?? []) remember(progress.flags, keyFor(index, puzzle.result))
  for (const f of areas[index].fixtures) {
    if (!f.flag || f.flag.startsWith('~') || f.flag === 'flood-stopped') continue
    if (f.discovery || areas[index].loads?.some(load => load.flag === f.flag)) continue
    remember(progress.flags, keyFor(index, f.flag))
  }
  for (const [i, enemy] of areas[index].enemies.entries())
    if (enemy.captain) remember(progress.flags, keyFor(index, 'captain-' + i))
  remember(progress.folios, index)
}
let animation = requestAnimationFrame(frame)
window.addEventListener('pagehide', event => {
  if (event.persisted) return

  cancelAnimationFrame(animation)
  if(import.meta.env.DEV) debug?.lab?.close()
  world.dispose()
  rig.dispose()
  impressions.dispose()
  weather.dispose()
  view.dispose()
  sound.dispose()
})
