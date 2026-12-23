import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

// Vite resolves extensionless TypeScript imports in the browser.
register(new URL('data:text/javascript,' + encodeURIComponent(`
  export async function resolve(name, context, next) {
    if (name.startsWith('.') && context.parentURL?.endsWith('.ts') && !name.endsWith('.ts')) {
      return next(name + '.ts', context)
    }
    return next(name, context)
  }
`)), import.meta.url)

const { areas, roomAt } = await import('../src/campaign.ts')
const { fresh, decode, keyFor, canEnd, load } = await import('../src/save.ts')
const { turn } = await import('../src/puzzles.ts')
const { attack, guardable, moves, movingStrike, parryable, phase, slamReach, strike } = await import('../src/combat.ts')
const { body, carry, ledge, move } = await import('../src/collision.ts')
const { Milos, maxHealth } = await import('../src/player.ts')
const { HealthMotion } = await import('../src/actorHud.ts')
const { knows, nextStory } = await import('../src/knowledge.ts')
const { hears, loadHeight, loadTouches } = await import('../src/tactics.ts')
const { Enemy } = await import('../src/enemies.ts')
const { District } = await import('../src/district.ts')
const { Scene } = await import('three')
const { nextOutcome, testimonyKey } = await import('../src/encounters.ts')
const { towerStage, warningDue, warningFlag } = await import('../src/towerState.ts')
const { replicas } = await import('../src/dialogue.ts')
const { objective } = await import('../src/objectives.ts')
const { overlooksDrop, landingBias } = await import('../src/cameraGuide.ts')
const { planVault, kickWall } = await import('../src/traversal.ts')
const { attackDamage, chainMove } = await import('../src/combat.ts')
const { stones, shaftChains, gate } = await import('../src/level.ts')
const { arenaMap, arenaChains, arenaRegistry, arenaOpponent, arenaIndex, practiceTargets, TrainingSession } = await import('../src/arena.ts')

const stoneFloor = { x: 0, y: -1, w: 20, h: 1 }

const { Buttons } = await import('../src/input.ts')
const { motion: tuning, fixed } = await import('../src/locomotion.ts')

test('input preserves a sub-tick tap, combines aliases and drops stale edges', () => {
  const keys = new Buttons()
  keys.press('KeyK')
  keys.press('Mouse2')
  keys.release('KeyK')
  keys.beginStep()
  assert.ok(keys.down('heavy') && keys.take('heavy'))
  assert.ok(!keys.take('heavy') && !keys.released('heavy'))
  keys.release('Mouse2')
  keys.press('Space')
  keys.release('Space')
  keys.beginStep()
  assert.ok(keys.released('heavy') && !keys.down('heavy'))
  assert.ok(keys.released('jump') && !keys.down('jump'))
  const p = new Milos(1, 0)
  p.b.grounded = true
  p.update(fixed, keys, [stoneFloor], () => {})
  assert.ok(p.b.vy > 0)
  keys.beginStep()
  assert.ok(!keys.take('jump') && !keys.released('jump'))
  keys.press('ShiftLeft')
  keys.press('KeyD')
  keys.clear()
  keys.beginStep()
  assert.ok(!keys.take('dodge') && !keys.down('right'))
})

test('coyote jump is single-use, expires and does not refresh while airborne', () => {
  for (const wait of [4, 16]) {
    const p = new Milos(5,0)
    drive(p, [stoneFloor], undefined, [])
    drive(p, [], undefined, [], wait)
    drive(p, [], undefined, ['jump'])
    assert.equal(p.b.vy > 0, wait === 4)
    const vy = p.b.vy
    drive(p, [], undefined, ['jump'])
    assert.ok(p.b.vy < vy)
  }
})

test('only a recent landing command survives, and clearing commands cancels it', () => {
  for (const [height,clear,launch] of [[.3,false,true],[.3,true,false],[3,false,false]]) {
    const p = new Milos(2,height)
    p.b.vy = -5
    const step = inputs(p, [stoneFloor])
    step(['jump'])
    if (clear) p.clearCommands()
    for(let i=0;i<80&&!p.b.grounded;i++)step(['jump'])
    assert.ok(p.b.grounded)
    step(['jump'])
    assert.equal(p.b.vy > 0, launch)
    step(['jump'],150)
    assert.ok(p.b.grounded)
  }
})

test('ground starts, braking and reversals are bounded and air control takes time', () => {
  const p = new Milos(5,0), step = inputs(p,[stoneFloor])
  step([])
  step(['right'],11)
  assert.equal(p.b.vx,tuning.run)
  const start=p.b.x
  step([],9)
  assert.equal(p.b.vx,0)
  assert.ok(p.b.x-start < .35)
  step(['right'],12)
  step(['left'],8)
  assert.ok(p.b.vx < 0)
  step(['left'],11)
  assert.equal(p.b.vx,-tuning.run)
  step(['right','jump'],8)
  assert.ok(p.b.vx < 0)
  step(['right','jump'],25)
  assert.ok(p.b.vx > 0 && p.b.vx <= tuning.air)
})

test('jump height responds to release and a held jump preserves campaign clearance', () => {
  const peaks = [1,14,65].map(hold=>{
    const p = new Milos(2,0)
    let peak=0
    const step = inputs(p,[stoneFloor],()=>{peak=Math.max(peak,p.b.y)})
    step([])
    step(['jump'],hold)
    step([],120)
    assert.ok(p.b.grounded)
    return peak
  })
  assert.ok(peaks[0]<peaks[1] && peaks[1]<peaks[2])
  assert.ok(peaks[2]>3 && peaks[2]<3.1)
})

test('shallow seams keep support, with no lift into a low roof or dash through a gate', () => {
  const seam = [{x:0,y:-1,w:5,h:1},{x:5,y:-1,w:1,h:1.09},{x:6,y:-1,w:4,h:1}]
  const p = new Milos(4,0)
  let high=0
  const step=inputs(p,seam,()=>{assert.ok(p.b.grounded);high=Math.max(high,p.b.y)})
  step([])
  step(['right'],54)
  assert.ok(p.b.x>7 && high>.08 && p.b.y===0)
  const roof = {x:3,y:2.26,w:4,h:.25}
  const q=new Milos(4,0)
  q.b.grounded=true
  drive(q,[...seam,roof],undefined,['right','dodge'],36)
  assert.ok(q.b.x<=4.53 && q.b.y===0)
  const gate={x:4.7,y:0,w:.01,h:6,kind:'wall'}
  const r=new Milos(3,0)
  r.b.grounded=true
  drive(r,[stoneFloor,gate],undefined,['right','dodge'],30)
  assert.equal(r.b.x,gate.x-r.b.width/2)
  assert.equal(r.b.vx,0)
})

test('late dash and committed slide feed a jump without renewing protection', () => {
  for (const ability of ['dodge','slide']) {
    const p=new Milos(3,0), step=inputs(p,[stoneFloor])
    step([])
    step(['right'],12)
    step(['right',ability],23)
    step(['right','jump'],7)
    assert.equal(p.traversal.kind,'free')
    assert.ok(p.b.vy>0 && p.b.vx>6 && p.b.vx<=tuning.run)
    assert.equal(p.defend('slash',p.b.x+1),'hurt')
  }
})

test('blocked launch stays stationary and a departed chain cannot replenish height', () => {
  const p=new Milos(5,2)
  const chain={id:'test',x:5,bottom:0,top:6}
  assert.ok(p.grab(chain,[]))
  drive(p,[{x:5.55,y:0,w:1,h:8}],undefined,['jump','right'])
  assert.equal(p.traversal.kind,'chain')
  assert.deepEqual([p.b.x,p.b.y,p.b.vx,p.b.vy],[5,2,0,0])
  drive(p,[],undefined,['jump'],52)
  assert.equal(p.traversal.kind,'free')
  assert.ok(!p.canGrab(chain,[]))
})

test('mobile profiles close on a visible target then settle outside it when a tell is unavailable', () => {
  for (const type of ['warden','spear','bow','hook','lamp','duelist','armiger']) {
    const player = new Milos(17,0), e = bout(type,2,0,{specials:false})
    const samples=[]
    for(let i=0;i<720;i++){
      enemyTick(e,player,undefined,[e],{canTell:()=>false})
      if(i>=660)samples.push(e.b.x)
    }
    assert.ok(e.b.x>3 && e.b.x<16 && !e.current,type)
    assert.ok(Math.max(...samples)-Math.min(...samples)<.02,type)
  }
})

test('navigation climbs supported low lips and holds its approach band as the target shifts', () => {
  const e = bout('spear',2,0,{specials:false})
  const p = new Milos(14,0)
  const floor = [{x:0,y:-1,w:6,h:1},{x:6,y:-1,w:14,h:1.09}]
  const step = () => enemyTick(e,p,floor,[e],{canTell:()=>false})
  for(let i=0;i<360;i++)step()
  assert.ok(e.b.x>9 && e.b.y>.08 && e.b.grounded)
  const stop = e.b.x
  p.b.x += .21
  for(let i=0;i<60;i++)step()
  assert.equal(e.b.x,stop)
  p.b.x += .4
  for(let i=0;i<60;i++)step()
  assert.ok(e.b.x>stop+.4)
})

test('a mixed pursuit queues behind the front fighter without overlap or reversals', () => {
  const player=new Milos(17,0)
  const team=['armiger','duelist','hook'].map((type,i)=>bout(type,8-i*2,0,{specials:false}))
  for(let i=0;i<600;i++){
    for(const e of team)enemyTick(e,player,undefined,team,{canTell:()=>false})
    for(let j=1;j<team.length;j++){
      const a=team[j-1].b,b=team[j].b
      assert.ok(a.x-b.x>=(a.width+b.width)/2+.27)
      assert.ok(b.vx>=0)
    }
  }
  assert.ok(team[2].b.x>10)
  assert.ok(team.every(e=>Math.abs(e.b.vx)<.01))
})

test('every moving weapon registers one charged hit across the dash and recovery', () => {
  for(const weapon of weaponIds){
    const p=new Milos(3,0,startKit(true))
    p.b.grounded=true
    assert.ok(p.change(weapon))
    const target=body(6.5,0,1,2.2)
    let hits=0
    const step=inputs(p,[stoneFloor],()=>{
      if(p.current && movingStrike(p.current,p.b,p.facing,target,[stoneFloor],p.dodge>0)!==undefined)hits++
    })
    step(['heavy'],90)
    step(['heavy','dodge','right'],7)
    const swing=p.current
    step(['right'],100)
    assert.ok(swing.dashRelease)
    assert.equal(hits,1,weapon)
  }
})


function bout(type, x, y = 0, extras = {}) {
  const enemy = new Enemy({ type, x, y, min: 1, max: 18, ...extras }, 'iron')
  enemy.state = 'approach'
  enemy.b.grounded = true
  return enemy
}

function enemyTick(enemy, player, solids = [stoneFloor], others = [enemy], overrides = {}) {
  enemy.update(1 / 120, player, solids, others, { defend: () => 'miss', cue() {}, hazard() {}, ...overrides })
}

test('a shield rush respects the attack lane, ends before a drop and disappears with the shield', () => {
  const player = new Milos(9.2, 0)
  const warden = bout('warden', 5)
  const spear = bout('spear', 7)
  enemyTick(warden, player, undefined, [warden, spear])
  assert.equal(warden.current, null)
  enemyTick(warden, player)
  assert.equal(warden.current.kind, 'rush')
  assert.equal(guardable('rush'), false)
  assert.equal(parryable('rush'), true)
  const before = warden.b.x
  warden.current.time = moves.rush.wind - .003
  enemyTick(warden, player, [{ ...stoneFloor, w: 5.52 }], undefined, {
    defend: () => assert.fail('the charge reached beyond the drop'),
  })
  assert.equal(phase(warden.current), 'recovery')
  assert.equal(warden.b.x, before)
  const bracing = bout('warden', 5)
  enemyTick(bracing, player)
  assert.equal(bracing.receive('charge', player.b.x, true).condition, 'broken')
  assert.equal(bracing.current, null)
  bracing.timer = 0
  enemyTick(bracing, player)
  assert.notEqual(bracing.current?.kind, 'rush')
})

test('shield rush finishes short of the target without shortening recovery or repeating damage', () => {
  const e = bout('warden',5)
  const p = new Milos(9,0)
  let hits = 0
  const events = { defend: () => { hits++; return 'block' } }
  enemyTick(e,p,undefined,[e],events)
  const swing = e.current
  assert.equal(swing.kind,'rush')
  for (let i=0;i<140;i++) enemyTick(e,p,undefined,[e],events)
  assert.equal(hits,1)
  assert.equal(e.current,swing)
  assert.equal(phase(swing),'recovery')
  assert.ok(Math.abs(swing.time - 140/120) < 1e-6)
  assert.ok(p.b.x-e.b.x > (e.b.width+p.b.width)/2+.15)
})

test('a spear commits to a seen aerial approach and a disarm interrupts the tell', () => {
  const spear = bout('spear', 5)
  const player = new Milos(7.8, 1.5)
  const wall = { x: 6.05, y: 0, w: .35, h: 5 }
  enemyTick(spear, player, [stoneFloor, wall])
  assert.equal(spear.current, null)
  spear.state = 'approach'
  enemyTick(spear, player)
  assert.equal(spear.current.kind, 'airThrust')
  player.b.x = 2
  enemyTick(spear, player)
  assert.equal(spear.facing, 1)
  assert.equal(spear.receive('charge', player.b.x, true).condition, 'broken')
  assert.equal(spear.current, null)
  Object.assign(player.b, { x: spear.b.x - 1.9, y: 0, grounded: true })
  spear.timer = 0
  enemyTick(spear, player)
  assert.equal(spear.current.kind, 'slash')
})

test('the armiger impact is forward, floor-bound and can only damage once', () => {
  const origin = body(5, 0, .95, 2.4)
  const player = body(7.35, 0, .9, 2.2)
  origin.grounded = player.grounded = true
  const wall = { x: 6, y: 0, w: .28, h: 3 }
  const gap = [{ ...stoneFloor, w: 6.15 }, { ...stoneFloor, x: 6.8, w: 10 }]
  assert.ok(slamReach(origin, 1, [stoneFloor]) > 2.35)
  assert.equal(strike(active('slam'), origin, 1, player, gap), false)
  assert.equal(strike(active('slam'), origin, 1, player, [stoneFloor, wall]), false)
  assert.equal(strike(active('slam'), origin, 1, { ...player, grounded: false }, [stoneFloor]), false)
  assert.equal(strike(active('slam'), origin, 1, { ...player, x: 4.95 }, [stoneFloor]), false)
  const swing = active('slam')
  assert.equal(strike(swing, origin, 1, player, [stoneFloor]), true)
  assert.equal(strike(swing, origin, 1, player, [stoneFloor]), false)
  assert.equal(parryable('slam'), false)
})

test('a crossbow commits to its initial shot lane, then reloads before repositioning', () => {
  const player = new Milos(9, 1.2)
  const enemy = bout('bow', 4, 0, { posts: [3.5, 7.4] })
  const angles = []
  const events = { hazard: (_kind, source) => angles.push(source.current.aim) }
  enemyTick(enemy, player, undefined, undefined, events)
  const aim = enemy.current.aim
  assert.ok(aim > 0)
  player.b.y = -.3
  for (let i = 0; i < 100; i++) enemyTick(enemy, player, undefined, undefined, events)
  assert.deepEqual(angles, [aim])
  assert.equal(phase(enemy.current), 'recovery')
  for (let i = 0; i < 617; i++) enemyTick(enemy, player, undefined, undefined, events)
  assert.ok(angles.length >= 2 && enemy.b.x > 5.5)
})

test('a launched bolt hits an unobstructed player but stops on masonry or an occupied lane', t => {
  for (const cover of ['clear', 'stone', 'ally']) {
    const { world } = arenaFixture(t)
    const player = world.player
    const spawn = arenaOpponent('bow', 106.5, false)
    assert.ok(world.addSparring(spawn))
    world.mark('pit-open')
    const shooter = world.enemies.at(-1)
    shooter.current = attack('bolt')
    shooter.current.time = moves.bolt.wind - .002
    shooter.facing = 1
    Object.assign(player.b, { x: 112, y: 0, grounded: true })
    if (cover === 'stone') world.solids.push({ x: 109, y: 0, w: .35, h: 4 })
    if (cover === 'ally') assert.ok(world.addSparring(arenaOpponent('warden', 109, false)))
    for (let i = 0; i < 58; i++) world.advanceEnemies(1 / 120, () => true)
    assert.equal(player.health, maxHealth - Number(cover === 'clear'))
  }
})

test('the tax loggia crossbowman can take the authored drop to pursue a visible lower route', t => {
  const { world } = district(4)
  t.after(() => world.dispose())
  const shooter = world.enemies.find(e => e.spawn.drop)
  const player = world.player
  Object.assign(shooter.b, { x: 42.5, y: .15, grounded: true })
  Object.assign(player.b, { x: 40.27, y: -.25, grounded: false })
  enemyTick(shooter, player, world.solids)
  Object.assign(player.b, { x: 40.1, y: -2.5, grounded: true })
  for (let i = 0; i < 210 && shooter.b.y > -2.5; i++) enemyTick(shooter, player, world.solids, undefined, { canTell: () => false })
  assert.equal(shooter.b.y, -2.5)
  assert.ok(shooter.b.x > 39.65 && shooter.b.x < 41.5)
})

test('the sweep follows a committed thrust and the duelist cannot retreat through a wall', () => {
  const spear = bout('spear', 5)
  const player = new Milos(8.1, 0)
  enemyTick(spear, player)
  assert.equal(spear.current.kind, 'thrust')
  for (let i = 0; i < 189; i++) enemyTick(spear, player)
  assert.equal(spear.current.kind, 'sweep')
  const duelist = bout('duelist', 6)
  const wall = { x: 5.0, y: 0, w: .45, h: 3 }
  enemyTick(duelist, player, [stoneFloor, wall])
  assert.equal(duelist.current.kind, 'duel')
  for (let i = 0; i < 168; i++) enemyTick(duelist, player, [stoneFloor, wall])
  assert.equal(duelist.current.kind, 'counter')
  for (let i = 0; i < 64; i++) enemyTick(duelist, player, [stoneFloor, wall])
  assert.ok(duelist.b.x >= wall.x + wall.w + duelist.b.width / 2)
})

test('new galleries keep their own discovered room IDs while old checkpoint anchors still load', t => {
  const names = ['watch-gallery', 'hoist-loft', 'bone-gallery', 'lime-walk', 'house-loggia', 'hammer-walk']
  for (const [i, name] of names.entries()) {
    const { rooms, checkpoints } = areas[i]
    const gallery = rooms.find(r => r.id === name)
    const { to, low, high } = gallery.gallery
    const x = (to + gallery.from) / 2
    assert.equal(roomAt(i, x, (low + high) / 2).id, name)
    assert.notEqual(roomAt(i, x, low - .25).id, name)
    const initial = checkpoints[0]
    const progress = decode(JSON.stringify({ ...fresh(), version: 2, area: i, anchor: initial.id,
      folios: Array.from({ length: i }, (_, index) => index) }))
    assert.equal(progress.anchor, initial.id)
    const { world } = district(i, progress)
    t.after(() => world.dispose())
    assert.equal(world.player.b.x, initial.x)
    assert.equal(world.player.b.y, initial.y)
  }
})

function drive(p, solids, space, keys, frames = 1) {
  const held = new Set(keys)
  for (let i = 0; i < frames; i++) p.update(1 / 120, {
    down: action => held.has(action), take: action => i === 0 && held.has(action),
  }, solids, () => {}, undefined, space)
}

function inputs(p, solids, afterStep = () => {}) {
  let previous = []
  return (held, frames = 1) => {
    const input = { down: key => held.includes(key), take: key => held.includes(key) && !previous.includes(key) }
    for (let i = 0; i < frames; i++) {
      p.update(1 / 120, input, solids, () => {})
      previous = held
      afterStep()
    }
  }
}

test('a saturated charge stays held and releases on the first or last available dash steps', () => {
  for (const heldSteps of [1, 26]) {
    const p = new Milos(4, 0)
    const tick = inputs(p, [stoneFloor])
    tick([])
    tick(['heavy'], 130)
    const swing = p.current
    assert.equal(swing.kind, 'heavy')
    assert.equal(swing.charge, .72)
    assert.equal(phase(swing), 'windup')
    tick(['heavy', 'dodge', 'right'], heldSteps)
    assert.ok(p.dodge > 0 && p.current === swing)
    assert.equal(swing.charge, .72)
    const origin = p.b.x
    tick(['right', 'dodge'])
    assert.equal(p.current, swing)
    assert.equal(swing.kind, 'charge')
    assert.equal(swing.dashRelease, true)
    assert.equal(phase(swing), 'active')
    assert.ok(Math.abs(p.b.x - origin - 12.8 / 120) < 1e-6)
    tick([], 37)
    assert.ok(p.dodge <= 0 && p.current === swing && phase(swing) === 'recovery')
    tick(['heavy', 'right'], 2)
    assert.equal(p.current, swing)
  }
})

test('dash protection lasts while charging and ends on release without removing unrelated damage protection', () => {
  const p = new Milos(4, 0)
  const tick = inputs(p, [stoneFloor])
  tick([])
  tick(['dodge', 'right'], 2)
  tick(['heavy', 'right'], 4)
  assert.equal(p.current.kind, 'heavy')
  assert.equal(phase(p.current), 'windup')
  assert.equal(p.defend('slash', 8), 'miss')
  p.invulnerable = .033
  tick(['right'])
  assert.ok(p.current.released && p.dodge > 0)
  assert.equal(p.defend('slash', 8), 'miss')
  tick(['heavy', 'right'], 5)
  assert.ok(p.dodge > 0)
  assert.ok(p.current.charge < .05)
  p.health = 1
  assert.equal(p.defend('slash', 8), 'hurt')
  assert.equal(p.current, null)
  assert.equal(p.dodge, 0)
  assert.equal(p.health, 0)
  assert.equal(new Milos(4, 0).health, maxHealth)
})

test('a dash can carry a light swing, and a later dash during recovery cannot renew attack or protection', () => {
  const p = new Milos(4, 0)
  const tick = inputs(p, [stoneFloor])
  tick([])
  tick(['light'], 16)
  const swing = p.current
  tick(['dodge', 'right'], 7)
  assert.ok(phase(swing) === 'active' && p.dodge > 0)
  assert.equal(p.current, swing)
  assert.equal(p.defend('slash', 8), 'hurt')
  const recovering = new Milos(7, 0)
  const advance = inputs(recovering, [stoneFloor])
  advance([])
  advance(['heavy'], 75)
  advance([], 23)
  const heavy = recovering.current
  assert.equal(phase(heavy), 'recovery')
  advance(['light', 'dodge', 'left'], 5)
  assert.equal(recovering.current, heavy)
  assert.ok(recovering.b.vx < 0 && recovering.facing === 1)
  assert.equal(recovering.defend('slash', 8), 'hurt')
})

test('a wall stops the dash body while its charged swing remains wall-aware', () => {
  const p = new Milos(4, 0)
  const wall = { x: 5, y: 0, w: .28, h: 3 }
  const solids = [stoneFloor, wall]
  const tick = inputs(p, solids)
  tick([])
  tick(['heavy'], 75)
  tick(['heavy', 'right', 'dodge'], 12)
  assert.equal(p.b.x, 5 - p.b.width / 2)
  assert.equal(p.current.charge, .72)
  tick(['right'])
  assert.equal(phase(p.current), 'active')
  assert.equal(movingStrike(p.current, p.b, p.facing, body(5.9, 0, .9, 2.3), solids, true), undefined)
  assert.equal(p.b.vx, 0)
})

test('the moving weapon catches a swept contact once, only during its active phase', () => {
  const origin = { ...body(8, 0, .94, 2.2), px: 4 }
  const between = body(4.9, 0, .24, 2.2)
  const neighbor = body(6.8, 0, .24, 2.2)
  assert.equal(movingStrike(attack('charge'), origin, 1, between, [stoneFloor], true), undefined)
  assert.equal(strike(active('charge'), origin, 1, between, [stoneFloor]), false)
  const swing = active('charge')
  assert.equal(movingStrike(swing, origin, 1, between, [stoneFloor], true), 4)
  assert.equal(movingStrike(swing, origin, 1, between, [stoneFloor], true), undefined)
  assert.equal(movingStrike(swing, origin, 1, neighbor, [stoneFloor], true), 4)
  assert.equal(swing.hit.size, 2)
})

test('a real dash release hits the armored arena partner and preserves single-hit equipment damage', t => {
  const { world, events } = arenaFixture(t)
  const p = world.player
  const practice = world.enemies.find(e => e.spawn.name === 'Armored partner')
  const warden = world.enemies.find(e => e.spawn.name === 'Shield partner')
  Object.assign(p.b, { x: 60.8, y: 0, grounded: true })
  Object.assign(warden.b, { x: 64.8, y: 0 })
  const tick = inputs(p, world.solids, () => { if (p.current) world.attackEnemies(p.current) })
  tick(['heavy'], 75)
  tick(['heavy', 'right', 'dodge'], 3)
  assert.equal(events.has('dash-charge-hit'), false)
  tick(['right'], 17)
  assert.ok(events.has('dash-charge-hit'))
  assert.ok(events.has('shield-break'))
  assert.equal(practice.health, practice.maxHealth - 3)
  assert.equal(warden.health, warden.maxHealth - 2)
  assert.equal(p.current.hit.size, 2)
})

function arenaFixture(t, cadence = 0) {
  const progress = fresh()
  progress.anchor = 'yard'
  const events = new Set()
  const world = new District(arenaIndex, progress, new Scene(), {
    persist() {}, inform() {}, cue() {}, read() {}, folio() {}, choose() {}, transition() {}, look() {}, dismiss() {},
    practice: action => events.add(action),
  }, { map: arenaMap, chains: arenaChains, enemies: practiceTargets(cadence) })
  t.after(() => world.dispose())
  return { world, events, progress }
}

test('directional chain jumps, neutral release, drop and wall clearance have distinct outcomes', () => {
  const c = arenaChains[0]
  for (const [keys, x, y] of [[['left', 'jump'], -1, 1], [['right', 'jump'], 1, 1], [['jump'], 0, 1], [['down', 'jump'], 0, -1]]) {
    const p = new Milos(c.x, 2.1)
    p.b.vx = x * 14
    assert.ok(p.grab(c, arenaMap.floors))
    drive(p, arenaMap.floors, undefined, keys)
    assert.equal(p.traversal.kind, 'free')
    assert.equal(Math.sign(p.b.vx), x)
    assert.equal(Math.sign(p.b.vy), y)
    assert.ok(Math.abs(p.b.vx) <= 10.55)
    assert.equal(p.canGrab(c, arenaMap.floors), false)
  }
  const p = new Milos(c.x, 2.1)
  assert.ok(p.grab(c, arenaMap.floors))
  drive(p, [{ x: c.x + .57, y: 0, w: 1, h: 9 }], undefined, ['right', 'jump'])
  assert.equal(p.traversal.kind, 'chain')
  drive(p, [{ x: c.x - 1, y: 4.45, w: 2, h: .3 }], undefined, ['jump'])
  assert.equal(p.traversal.kind, 'chain')
})

test('arena registry placements are independent and a completed drill updates only temporary state', t => {
  const { world, events, progress } = arenaFixture(t)
  const campaign = fresh()
  const before = JSON.stringify(campaign)
  const session = new TrainingSession()
  for (const entry of arenaRegistry) {
    const spawn = arenaOpponent(entry.id, 106.5, false) ?? arenaOpponent(entry.id, 114, false)
    assert.equal(spawn.encounter, undefined)
    assert.equal(world.addSparring(spawn), true)
    assert.equal(world.addSparring(spawn), false)
    assert.equal(world.enemies.at(-1).spawn.type, entry.type)
    world.clearSparring()
    assert.equal(world.enemies.length, 4)
    assert.equal(world.rigs.length, 4)
  }
  const p = world.player
  for (const id of ['hand', 'haul']) world.use(arenaMap.fixtures.find(f => f.id === id))
  assert.ok(events.has('arena-puzzle') && world.has('winch-open'))
  Object.assign(p.b, { x: 57.4, y: 0 })
  world.attackEnemies(active('charge'))
  assert.ok(events.has('shield-break'))
  assert.equal(Object.keys(progress.encounters).length, 0)
  assert.equal(JSON.stringify(campaign), before)
  assert.equal(session.task.id, 'vault')
  session.completed.add('vault')
  session.skipped.add('slide-through')
  assert.equal(session.task.id, 'mantle')
})

test('the authored yard supports a real transfer and a chain-to-ground hit', t => {
  const { world, events } = arenaFixture(t)
  const p = world.player
  const [first, middle, last] = arenaChains
  Object.assign(p.b, { x: first.x, y: first.top })
  assert.ok(p.grab(first, world.solids))
  const feedback = action => events.add(action)
  const tick = (held, press = []) => {
    p.update(1 / 120, { down: key => held.includes(key), take: key => press.includes(key) }, world.solids,
      () => {}, feedback, world.traversal)
    if (p.current) world.attackEnemies(p.current)
  }
  tick(['right', 'jump'], ['jump'])
  for (let i = 0; i < 100 && p.b.x < middle.x - .64; i++) tick(['right', 'jump'])
  assert.ok(p.grab(middle, world.solids, feedback))
  assert.ok(events.has('chain-transfer'))
  assert.equal(p.canGrab(first, world.solids), false)
  // Stage at the west handhold of the final takeoff. The attack still has to leave
  // the chain, cross the scaffold's outside edge and land on the ground beside the target.
  p.releaseChain()
  Object.assign(p.b, { x: last.x, y: last.top, vx: 0, vy: 0 })
  assert.ok(p.grab(last, world.solids))
  tick(['right', 'jump'], ['jump'])
  for (let i = 0; i < 110 && p.b.x < 51.92; i++) tick(['right', 'jump'])
  tick(['right'], ['heavy'])
  for (let i = 0; i < 100; i++) tick(['right'])
  assert.ok(events.has('chain-impact'))
})

test('the guard instructor uses real windup and defense even with practice damage disabled', t => {
  const { world, events } = arenaFixture(t, 2.1)
  const p = world.player
  Object.assign(p.b, { x: 70, y: 0, grounded: true })
  p.practiceInvulnerable = true
  const trainer = world.enemies[3]
  world.advanceEnemies(1 / 120, () => true)
  assert.equal(trainer.current.kind, 'slash')
  assert.equal(trainer.current.time, 0)
  trainer.current.time = moves.slash.wind - .005
  p.guarding = true
  p.parry = .11
  world.advanceEnemies(1 / 120, () => true)
  assert.ok(events.has('parry'))
  p.guarding = false
  assert.equal(p.defend('slash', 72), 'miss')
  p.practiceInvulnerable = false
  assert.equal(p.defend('slash', 72), 'hurt')
})

test('each arena special winds up from its actual spawn on the course', t => {
  const { world } = arenaFixture(t)
  world.mark('pit-open')
  for (const [id, kind, x, distance, y] of [
    ['rush-drill', 'rush', 104, 4.4, 0],
    ['air-drill', 'airThrust', 104, 2.25, 1.7],
    ['sweep-drill', 'sweep', 104, 2.3, 0],
    ['slam-drill', 'slam', 104, 2.15, 0],
    ['counter-drill', 'counter', 104, 2.15, 0],
    ['ranged-drill', 'bolt', 114, -4, 2.7],
  ]) {
    const player = world.player
    const spawn = arenaOpponent(id, x, false)
    Object.assign(player.b, { x: x + distance, y, grounded: kind !== 'airThrust' })
    assert.ok(world.addSparring(spawn))
    for (let i = 0; i < 30 && !world.enemies.at(-1).current; i++) world.advanceEnemies(1 / 120, () => true)
    assert.equal(world.enemies.at(-1).current?.kind, kind)
    world.clearSparring()
  }
})

test('authored coping only vaults with room overhead and a safe, empty landing', t => {
  const { world } = district(0)
  t.after(() => world.dispose())
  const p = world.player
  Object.assign(p.b, { x: 15.4, y: -.4, vx: 7, grounded: true })
  const space = world.traversal
  const vault = planVault(p.b, 1, stones, space)
  assert.ok(vault)
  assert.equal(planVault(p.b, 1, [...stones, { x: 15, y: 1.7, w: 2, h: 1 }], space), undefined)
  assert.equal(planVault(p.b, 1, [...stones, { x: vault.end, y: -.4, w: .25, h: 2 }], space), undefined)
  assert.equal(planVault(p.b, 1, stones, { ...space, safeLanding: () => false }), undefined)
  assert.equal(planVault(p.b, 1, stones, { ...space, occupied: x => x > 16.2 }), undefined)
  assert.equal(planVault({ ...p.b, x: gate.x - .85, y: 0 }, 1, [gate], space), undefined)
  drive(p, stones, space, ['right', 'jump'], 27)
  assert.equal(p.traversal.kind, 'vault')
  drive(p, stones, space, ['right', 'light'], 28)
  assert.equal(p.current?.kind, 'vaultStrike')
  assert.ok(p.b.x > 17.7)
})

test('slide clears the low beam, stays crouched when trapped and stands when clear', () => {
  const p = new Milos(25.1, .75)
  Object.assign(p.b, { vx: 7, grounded: true })
  drive(p, stones, undefined, ['right', 'slide'], 56)
  assert.ok(p.b.x > 27.8)
  assert.equal(p.b.height, 2.21)
  assert.ok(p.invulnerable <= 0)
  const trapped = new Milos(25.1, .75)
  Object.assign(trapped.b, { vx: 7, grounded: true })
  const blocked = [...stones, { x: 27, y: .75, w: .1, h: 1.28 }]
  drive(trapped, blocked, undefined, ['right', 'slide'], 72)
  assert.equal(trapped.traversal.kind, 'crouch')
  assert.ok(trapped.b.height < 1.2 && trapped.b.x <= 26.53 + .0001)
  drive(trapped, blocked, undefined, ['left'], 75)
  assert.equal(trapped.b.height, 2.21)
})

test('a wall kick requires a valid face and cannot repeat on that wall in the same airtime', () => {
  const wall = stones.find(s => s.traversal === 'kick')
  const p = new Milos(wall.x - .47, -6.8)
  Object.assign(p.b, { grounded: false, vy: -1 })
  assert.equal(kickWall(p.b, 1, stones), wall)
  assert.equal(kickWall({ ...p.b, y: -4.15 }, 1, stones), undefined)
  drive(p, stones, undefined, ['right', 'jump'])
  assert.equal(p.traversal.kind, 'kick')
  assert.ok(p.b.vx < -8 && p.b.vy > 9)
  drive(p, stones, undefined, [], 20)
  Object.assign(p.b, { x: wall.x - .47, y: -6.8, vy: -2, vx: 0, grounded: false })
  drive(p, stones, undefined, ['right', 'jump'])
  assert.equal(p.traversal.kind, 'free')
  assert.ok(p.b.vy < 0)
})

test('chain grab, climb, jump, damage interruption and fresh checkpoint bodies use world collision', t => {
  const { world } = district(0)
  t.after(() => world.dispose())
  const chain = shaftChains[0]
  const p = world.player
  Object.assign(p.b, { x: chain.x - .52, y: -2.6, grounded: false })
  world.use()
  assert.equal(p.traversal.kind, 'chain')
  drive(p, stones, world.traversal, ['up'], 30)
  assert.ok(p.b.y > -1.9)
  drive(p, stones, world.traversal, ['left', 'jump'])
  assert.equal(p.traversal.kind, 'free')
  assert.ok(p.b.vx < 0 && p.b.vy > 0)
  Object.assign(p.b, { x: chain.x, y: -2.6 })
  assert.equal(p.grab(chain, stones), false)
  const partner = new Milos(chain.x, -2.6)
  assert.ok(partner.grab(chain, stones))
  assert.equal(partner.defend('slash', partner.b.x + 1), 'hurt')
  assert.equal(partner.traversal.kind, 'free')
  assert.equal(partner.current, null)
  assert.equal(new Milos(2.5, 0).traversal.kind, 'free')
})

test('running strike stops at hostiles and shield pressure still uses a single hit', t => {
  const { world } = district(0)
  t.after(() => world.dispose())
  const p = world.player
  const warden = world.enemies[0]
  Object.assign(p.b, { x: 38.1, y: 0, grounded: true })
  drive(p, world.solids, world.traversal, ['right'], 37)
  drive(p, world.solids, world.traversal, ['right', 'light'], 25)
  assert.equal(p.current?.kind, 'running')
  world.attackEnemies(p.current)
  world.attackEnemies(p.current)
  assert.equal(warden.equipment.snapshot().shield, 1)
  drive(p, world.solids, world.traversal, ['right'], 45)
  assert.ok(p.b.x <= warden.b.x - (p.b.width + warden.b.width) / 2)
})

test('falling strike caps the drop bonus and only the two late attack links can cancel', () => {
  const fall = attack('fall')
  fall.fallDrop = 90
  assert.equal(attackDamage(fall), 2)
  fall.landed = true
  assert.equal(attackDamage(fall), 3)
  fall.fallDrop = 2
  assert.equal(attackDamage(fall), 2)
  assert.equal(chainMove({ ...attack('light'), time: .19 }, true, true), undefined)
  assert.equal(chainMove({ ...attack('light'), time: .39 }, true, false), 'follow')
  assert.equal(chainMove({ ...attack('follow'), time: .49 }, false, true), 'heavy')
  assert.equal(chainMove({ ...attack('running'), time: .49 }, true, true), undefined)
})

test('new light forms still break equipment and can produce a lawful witness surrender', t => {
  const { world } = district(0)
  t.after(() => world.dispose())
  const branik = world.enemies[2]
  Object.assign(world.player.b, { x: 99.7, y: -11 })
  world.attackEnemies(active('heavy'))
  world.attackEnemies(active('running'))
  assert.equal(branik.equipment.condition('shield'), 'broken')
  assert.equal(branik.health, 3)
  world.attackEnemies(active('vaultStrike'))
  assert.equal(branik.state, 'yielded')
  assert.equal(world.progress.encounters.branik.outcome, 'yielded')
})

test('damage clears committed movement and checkpoint reload starts free from every traversal state', t => {
  const { world, save } = district(0)
  t.after(() => world.dispose())
  const wall = stones.find(s => s.traversal === 'kick')
  const stages = [
    [{ x: 15.4, y: -.4, vx: 7, grounded: true }, ['right', 'jump'], 'vault'],
    [{ x: 25.1, y: .75, vx: 7, grounded: true }, ['right', 'slide'], 'slide'],
    [{ x: wall.x - .47, y: -6.8, vy: -1, grounded: false }, ['right', 'jump'], 'kick'],
    [{ x: shaftChains[0].x, y: -2.6, grounded: false }, [], 'chain'],
  ]
  for (const [at, keys, mode] of stages) {
    const p = new Milos(at.x, at.y)
    Object.assign(p.b, at)
    if (mode === 'chain') p.grab(shaftChains[0], world.solids)
    else drive(p, world.solids, world.traversal, keys)
    assert.equal(p.traversal.kind, mode)
    p.health = 1
    assert.equal(p.defend('slash', at.x + 1), 'hurt')
    assert.equal(p.health, 0)
    assert.ok(['free', 'crouch'].includes(p.traversal.kind))
    const restored = district(0, decode(JSON.stringify(save))).world
    assert.equal(restored.player.traversal.kind, 'free')
    assert.equal(restored.player.b.height, 2.21)
    assert.equal(restored.player.health, 5)
    restored.dispose()
  }
})

test('dialogue uses credited script paragraphs', () => {
  const mara = areas[4].fixtures.find(f => f.person === 'mara')
  const [line] = replicas('4/mara/intro', mara.text)
  assert.equal(line.speaker, 'mara')
  assert.equal(line.subtitle, mara.text)
  const cistern = areas[3].fixtures.find(f => f.person === 'radan')
  assert.deepEqual(replicas('3/winchRadan/intro', cistern.text).map(l => l.speaker), ['radan', 'milos'])
  assert.deepEqual(replicas('journal/entry', 'Hear the bell. A voice came to the tower.'), [])
})

test('look-down requires a grounded lip while an airborne descent can look ahead to a landing', () => {
  const floors = [{ x: 0, y: -1, w: 5, h: 1 }, { x: 5.4, y: -5, w: 8, h: 1 }]
  const player = body(4, 0, .94, 2.21)
  player.grounded = true
  assert.ok(overlooksDrop(player, floors))
  assert.equal(overlooksDrop({ ...player, x: 2 }, floors), false)
  assert.equal(overlooksDrop({ ...player, grounded: false }, floors), false)
  assert.equal(landingBias({ ...player, x: 6, grounded: false, vy: -8 }, floors), 1.25)
  assert.equal(landingBias({ ...player, x: 15, grounded: false, vy: -8 }, floors), 0)
})

test('known leads and alternate objectives survive migration without exposing an uncollected folio', () => {
  const legacy = { ...fresh(), version: 2, area: 4, anchor: 'courtSteps', folios: [0, 1, 2, 3], flags: ['4:court-parley'], witnessed: ['4:masonsSurvey'] }
  delete legacy.tutorial
  const save = decode(JSON.stringify(legacy))
  assert.equal(save.anchor, 'street') // the new wayshrine requires a real court bridge
  assert.deepEqual(save.tutorial, [])
  assert.equal(objective(save).id, 'claimant-packet')
  assert.equal(objective(save).leads[0], 'Take the footwalk survey back to Mara.')
  save.tutorial = ['jump', 'jump', 'invented', 'shield']
  assert.deepEqual(decode(JSON.stringify(save)).tutorial, ['jump', 'shield'])
})

test('a lost target leads to bounded local search and an unseen crossbowman cannot start a shot', () => {
  const floor = { x: 0, y: -1, w: 24, h: 1 }
  const wall = { x: 7, y: 0, w: .4, h: 5 }
  const enemy = new Enemy({ type: 'bow', x: 3, y: 0, min: 1, max: 16 }, 'salt')
  const player = new Milos(9, 0)
  const quiet = { cue() {}, defend() { return 'miss' }, hazard() {}, canTell() { return false } }
  for (let i = 0; i < 95; i++) enemy.update(1 / 120, player, [floor], [enemy], quiet)
  assert.equal(enemy.current, null)
  player.b.x = 18
  const states = new Set()
  for (let i = 0; i < 700; i++) {
    enemy.update(1 / 120, player, [floor, wall], [enemy], quiet)
    states.add(enemy.state)
    assert.ok(enemy.b.x <= wall.x - enemy.b.width / 2 + .001)
  }
  assert.ok(states.has('searching'))
  assert.ok(states.has('returning'))
  assert.equal(enemy.state, 'patrol')
})

function district(index, save = { ...fresh(), area: index, anchor: areas[index].checkpoints[0].id }) {
  const dialogue = { options: [], reads: 0 }
  const world = new District(index, save, new Scene(), {
    persist() {}, inform() {}, cue() {}, folio() {}, choose() {}, transition() {}, look() {}, dismiss() {},
    read(title, text, reaction, options = []) { Object.assign(dialogue, { title, text, reaction, options, reads: dialogue.reads + 1 }) },
  })
  return { world, save, dialogue }
}

function active(kind) {
  const swing = attack(kind)
  swing.time = moves[kind].wind
  return swing
}

test('each mace swing damages a shield once and shattering it removes frontal protection', t => {
  const { world } = district(0)
  t.after(() => world.dispose())
  const guard = world.enemies[0]
  Object.assign(world.player.b, { x: 41, y: 0 })
  world.player.facing = 1
  const light = active('light')
  world.attackEnemies(light)
  world.attackEnemies(light)
  assert.equal(guard.equipment.snapshot().shield, 1)
  assert.equal(guard.health, 4)
  world.attackEnemies(active('heavy'))
  assert.equal(guard.equipment.condition('shield'), 'broken')
  assert.equal(guard.current, null)
  guard.state = 'approach'
  world.attackEnemies(active('light'))
  assert.equal(guard.health, 2)
  assert.equal(guard.guard, 0)
})

test('an overhead punish on the spear haft interrupts its reach and makes it close with a sword', () => {
  const spearman = new Enemy({ type: 'spear', x: 6, y: 0, min: 1, max: 15 })
  const ground = [{ x: 0, y: -1, w: 16, h: 1 }]
  const milos = new Milos(4.2, 0)
  spearman.state = 'recovery'
  spearman.current = attack('thrust')
  assert.equal(spearman.receive('charge', 4, true).condition, 'broken')
  assert.equal(spearman.health, 3)
  assert.equal(spearman.current, null)
  for (let tick = 0; tick < 92; tick++) spearman.update(1 / 120, milos, ground, [spearman], {
    cue() {}, defend() { return 'miss' }, hazard() {},
  })
  for (let tick = 0; !spearman.current && tick < 120; tick++) spearman.update(1 / 120, milos, ground, [spearman], {
    cue() {}, defend() { return 'miss' }, hazard() {},
  })
  assert.equal(spearman.current?.kind, 'slash')
  assert.ok(Math.abs(milos.b.x - spearman.b.x) <= 2.37)
})

test('a captain helmet absorbs the breaking blow and adds only one damage to later overhead hits', () => {
  const captain = new Enemy(areas[5].enemies[2], 'pale')
  assert.equal(captain.receive('charge', 89, true).condition, 'broken')
  assert.equal(captain.health, 5)
  captain.receive('light', 89, true)
  assert.equal(captain.health, 4)
  captain.receive('heavy', 89, true)
  assert.equal(captain.health, 0)
})

test('Branik yields once, ignores ongoing blows and gives a single testimony that Iven can act on', t => {
  const { world, save, dialogue } = district(0)
  t.after(() => world.dispose())
  const branik = world.enemies[2]
  Object.assign(world.player.b, { x: 99.68, y: -11 })
  world.player.facing = 1
  world.attackEnemies(active('charge'))
  assert.equal(branik.state, 'yielded')
  assert.equal(branik.current, null)
  assert.equal(world.conversations().find(f => f.witness).id, 'branik')
  const landing = active('fall')
  world.attackEnemies(landing)
  assert.equal(branik.health, 2)
  assert.equal(world.target(), undefined)
  branik.timer = 0
  world.use(world.target())
  const hear = dialogue.options.find(option => option.label === 'Hear what he saw')
  hear.select()
  hear.select()
  assert.deepEqual(save.witnessed, [testimonyKey('branik')])
  world.use(world.target())
  assert.ok(!dialogue.options.some(option => option.label === 'Hear what he saw'))
  dialogue.options.find(option => option.label.includes('resume the fight')).select()
  dialogue.options[0].select()
  assert.equal(branik.equipment.condition('shield'), 'broken')
  assert.equal(save.encounters.branik.outcome, 'fight')
  world.attackEnemies(active('heavy'))
  assert.equal(save.encounters.branik.outcome, 'fallen')
  assert.equal(nextOutcome('fallen', 'yielded'), 'fallen')

  save.folios.push(0)
  const quay = district(1, { ...save, area: 1, anchor: 'quay' })
  t.after(() => quay.world.dispose())
  Object.assign(quay.world.player.b, { x: 8.1, y: 0 })
  const gantry = areas[1].bridges.find(bridge => bridge.flag === 'quay-gantry').solid
  assert.ok(!quay.world.solids.includes(gantry))
  quay.world.use(quay.world.target())
  quay.dialogue.options.find(option => option.label.includes('countersign')).select()
  assert.ok(quay.world.solids.includes(gantry))
  assert.ok(quay.save.flags.includes('1:quay-gantry'))
})

test('Radan can stand aside when confronted with the flood order and that never grants witness testimony', t => {
  const { world, save, dialogue } = district(4, { ...fresh(), area: 4, anchor: 'yard', folios: [0, 1, 2, 3], flags: ['4:court-bridge'] })
  t.after(() => world.dispose())
  Object.assign(world.player.b, { x: 92, y: 4.7 })
  world.use(world.target())
  const option = dialogue.options.find(choice => choice.label.includes('signed flood order'))
  assert.ok(option)
  option.select()
  assert.equal(world.enemies[2].state, 'released')
  assert.deepEqual(save.witnessed, ['4:captain'])
  const restored = decode(JSON.stringify(save))
  assert.equal(restored.encounters['radan-court'].outcome, 'released')
  assert.ok(restored.flags.includes('4:court-parley'))
  Object.assign(world.player.b, { x: 120, y: 4.7 })
  world.use(world.target())
  assert.ok(save.folios.includes(4))
})

test('the tower stages follow the record and the test stroke cannot replay after reload', () => {
  const save = fresh()
  assert.equal(towerStage(save), 0)
  save.folios.push(0, 1)
  assert.equal(towerStage(save), 1)
  save.folios.push(2, 3)
  assert.equal(towerStage(save), 2)
  save.folios.push(4)
  save.area = 5
  assert.equal(towerStage(save), 3)
  assert.equal(warningDue(save, 1, 12), false)
  assert.equal(warningDue(save, 0, 12), true)
  save.flags.push(warningFlag)
  const resumed = decode(JSON.stringify(save))
  assert.equal(warningDue(resumed, 0, 12), false)
  resumed.flags.push('5:flood-stopped')
  assert.equal(towerStage(resumed), 4)
})

test('Radan’s ratchet releases a cage that can carry Miloš through the whole lower shaft', t => {
  const { world, save } = district(3, { ...fresh(), area: 3, anchor: 'pressure', folios: [0, 1, 2], flags: ['3:pressure-off'] })
  t.after(() => world.dispose())
  const b = world.player.b
  Object.assign(b, { x: 98.1, y: -15, grounded: true })
  world.use(world.target())
  assert.ok(save.flags.includes('3:radan-holds'))
  Object.assign(b, { x: 101.45, y: -12.7, grounded: true })
  world.use(world.target())
  assert.ok(save.flags.includes('3:cistern-hoist'))
  Object.assign(b, { x: 105, y: -12.7, grounded: true })
  world.use(world.target())
  for (let tick = 0; tick < 300; tick++) world.moveMechanisms(1 / 120)
  assert.ok(Math.abs(b.y - -2.4) < .001)
})

test('new route and shelter flags survive an existing version-one save', () => {
  const legacy = { ...fresh(), version: 1, area: 4, anchor: 'yard', folios: [0, 1, 2, 3],
    flags: ['0:courtyard', '1:mill-routed', '3:pressure-off', '4:captain-2'], witnessed: ['2:transfer', '4:masonsSurvey'] }
  delete legacy.encounters
  const state = decode(JSON.stringify(legacy))
  assert.deepEqual(state, { ...legacy, version: 3, encounters: {
    branik: { outcome: 'fallen', damage: {} },
    'radan-approach': { outcome: 'released', damage: {} },
    'radan-court': { outcome: 'fallen', damage: {} },
  } })
  assert.ok(knows(state, 3, [{ evidence: '2:transfer' }, { flag: 'pressure-off' }]))
  const mara = areas[4].fixtures.find(fixture => fixture.id === 'mara')
  assert.equal(nextStory(state, 4, mara.followups).flag, 'mara-span')
  state.flags.push('1:public-walk', '2:archive-shelter', '3:olan-free', '4:mara-span')
  assert.deepEqual(decode(JSON.stringify(state)), state)
})

test('the public crank requires a recovered leaf independently of its physical mill power', () => {
  const crank = areas[1].fixtures.find(fixture => fixture.id === 'publicCrank')
  const state = { ...fresh(), folios: [0], flags: ['1:mill-routed'] }
  assert.equal(knows(state, 1, crank.discovery), false)
  state.folios.push(1)
  assert.equal(knows(state, 1, crank.discovery), true)
  assert.deepEqual(crank.needs, ['mill-routed'])
  assert.ok(areas[1].bridges.some(bridge => bridge.flag === crank.flag))
})

test('load warns before falling and its floor-level footprint excludes walls and upper floors', () => {
  const load = areas[0].loads[0]
  assert.equal(loadHeight(load, .25), load.start)
  assert.ok(loadHeight(load, .63) < load.start)
  assert.equal(loadHeight(load, 1), load.y)
  const target = body(45, 0, .97, 2.2)
  assert.equal(loadTouches(load, target, areas[0].floors), true)
  target.y = 3
  assert.equal(loadTouches(load, target, []), false)
  target.y = 0
  assert.equal(loadTouches(load, target, [{ x: 44, y: 0, w: .25, h: 3 }]), false)
})

test('lamp investigations expire and reject muffled or repeated cues', () => {
  const floor = { x: 0, y: -1, w: 14, h: 1 }
  const wall = { x: 5, y: 0, w: .2, h: 6 }
  const enemy = new Enemy({ type: 'lamp', x: 3, y: 0, min: 1, max: 12 }, 'lamp')
  const player = new Milos(28, 0)
  assert.equal(hears('iron', enemy.b, { x: 4, y: 0 }, 'step', [floor]), false)
  assert.equal(enemy.listen({ x: 7, y: 0 }, 'bell', [wall, floor]), false)
  assert.equal(enemy.listen({ x: 7, y: 0 }, 'bell', [floor]), true)
  assert.equal(enemy.listen({ x: 6, y: 0 }, 'impact', [floor]), false)
  const quiet = { cue() {}, defend() { return 'miss' }, hazard() {} }
  for (let tick = 0; tick < 360; tick++) enemy.update(1 / 120, player, [floor], [enemy], quiet)
  assert.equal(enemy.state, 'patrol')
  assert.ok(enemy.b.x > 4)
})

test('a Pale duelist adapts to completed repetitions without canceling a committed attack', () => {
  const floor = { x: 0, y: -1, w: 14, h: 1 }
  const enemy = new Enemy({ type: 'duelist', x: 6, y: 0, min: 3, max: 13 }, 'pale')
  const milos = new Milos(4, 0)
  const quiet = { cue() {}, defend() { return 'miss' }, hazard() {} }
  const advance = () => enemy.update(1 / 120, milos, [floor], [enemy], quiet)
  enemy.state = 'alert'
  enemy.timer = 1
  for (const kind of ['light', 'follow']) {
    const committed = attack(kind)
    committed.time = moves[kind].wind
    milos.current = committed
    advance()
  }
  enemy.timer = 0
  advance()
  assert.equal(enemy.current.kind, 'cleave')
  const committed = enemy.current
  milos.current = attack('heavy')
  milos.current.time = moves.heavy.wind
  advance()
  assert.equal(enemy.current, committed)
})

test('health fills update immediately and leave a short damage trail until healing or death', () => {
  const display = new HealthMotion()
  display.update(5, 5, 0)
  assert.equal(display.update(3, 5, .01), true)
  assert.deepEqual([display.current, display.trailing], [3, 5])
  display.update(3, 5, .15)
  assert.equal(display.trailing, 5)
  display.update(3, 5, .16)
  assert.ok(display.trailing < 5 && display.trailing > 3)
  display.update(4, 5, 0)
  assert.deepEqual([display.current, display.trailing], [4, 4])
  display.update(-2, 5, 0)
  assert.deepEqual([display.current, display.trailing], [0, 0])
  display.reset()
  display.update(5, 5, 0)
  assert.deepEqual([display.current, display.trailing], [5, 5])
})

test('reload keeps a legal checkpoint, the recovered record and permanent changes', () => {
  const save = { ...fresh(), area: 3, anchor: 'pressure', folios: [0, 1, 2],
    flags: [keyFor(1, 'mill-routed'), keyFor(2, 'archive-postern')],
    witnessed: [keyFor(3, 'diagram')], checkpoints: [keyFor(3, 'pressure')] }
  assert.deepEqual(decode(JSON.stringify(save)), save)
})

test('corrupt, unsupported, and out-of-order data cannot strand a player', () => {
  assert.equal(decode('{broken'), null)
  assert.equal(decode(JSON.stringify({ version: 4 })), null)
  const storage = { getItem: () => '{broken' }
  assert.deepEqual(load(storage), { progress: null, previous: true })
  const saved = decode(JSON.stringify({ ...fresh(), folios: [0, 2], area: 5, anchor: 'east',
    flags: ['5:flood-stopped', '1:invalid'], ending: 'open' }))
  assert.equal(saved.area, 1)
  assert.equal(saved.anchor, 'quay')
  assert.deepEqual(saved.folios, [0])
  assert.deepEqual(saved.flags, [])
  assert.equal(saved.ending, null)
})

test('each ending requires all six folios and a closed flood brake', () => {
  const whole = { ...fresh(), folios: [0, 1, 2, 3, 4, 5], area: 5, anchor: 'bell' }
  assert.equal(canEnd(whole), false)
  for (const ending of ['open', 'restored']) {
    const saved = { ...whole, flags: ['5:flood-stopped'], ending }
    assert.equal(canEnd(saved), true)
    assert.equal(decode(JSON.stringify(saved)).ending, ending)
  }
  assert.equal(canEnd({ ...whole, folios: whole.folios.slice(0, 5), flags: ['5:flood-stopped'] }), false)
})

for (const district of areas) {
  for (const puzzle of district.puzzles ?? []) {
    test(district.name + ' resets a wrong sequence and remains solvable', () => {
      const first = turn(puzzle, 0, puzzle.steps[0])
      assert.equal(first.status, 'advance')
      const reset = turn(puzzle, first.next, puzzle.steps[0])
      assert.deepEqual(reset, { status: 'reset', next: 0 })
      let position = reset.next
      for (const control of puzzle.steps) position = turn(puzzle, position, control).next
      assert.equal(turn(puzzle, position, 'anything').status, 'complete')
    })
  }
}

test('a swing cannot record damage early, twice, or through masonry', () => {
  const origin = body(0, 0, 1, 2)
  const target = body(2.1, 0, 1, 2)
  const wall = { x: 1, y: 0, w: .2, h: 3 }
  const a = attack('light')
  assert.equal(strike(a, origin, 1, target, []), false)
  a.time = moves.light.wind
  assert.equal(strike(a, origin, 1, target, [wall]), false)
  assert.equal(strike(a, origin, 1, body(2.1, 2.5, 1, 2), []), false)
  assert.equal(strike(a, origin, 1, target, []), true)
  assert.equal(strike(a, origin, 1, target, []), false)
})

test('guarding, parrying, and strikes that bypass guard are directional', () => {
  const milos = new Milos(0, 0)
  milos.guarding = true
  milos.parry = .08
  assert.equal(milos.defend('hook', 1), 'parry')
  assert.equal(milos.defend('slash', 1), 'block')
  milos.invulnerable = 0
  assert.equal(milos.defend('slash', -1), 'hurt')
  milos.invulnerable = 0
  milos.guarding = true
  milos.parry = .07
  assert.equal(milos.defend('cleave', 1), 'hurt')
  assert.equal(milos.health, 2)
})

test('mantle needs a clear approach and enough space to stand', () => {
  const milos = body(.5, .3, .94, 2.21)
  const stone = { x: 1, y: 0, w: 4, h: 1.7 }
  assert.equal(ledge(milos, 1, [stone]).top, 1.7)
  const roof = { x: .4, y: 3.45, w: 4, h: .5 }
  assert.equal(ledge(milos, 1, [stone, roof]), undefined)
  assert.equal(ledge(milos, 1, [{ ...stone, oneWay: true }]), undefined)
})

test('a hoist carries a rider and refuses to push through a ceiling', () => {
  const lift = { x: 1, y: 0, w: 4, h: .32, oneWay: true }
  const milos = body(2, .32, .94, 2.21)
  milos.grounded = true
  const roof = { x: 0, y: 2.6, w: 5, h: .8 }
  assert.equal(carry(milos, lift, .07, [lift, roof]), true)
  lift.y += .07
  assert.equal(carry(milos, lift, .08, [lift, roof]), false)
  assert.equal(milos.y, .39)
})

test('marked boards support a fall and can be dropped through deliberately', () => {
  const floor = { x: 0, y: -1, w: 6, h: .5, oneWay: true }
  const milos = body(2, 0, .9, 2)
  milos.vy = -6
  move(milos, [floor], .1)
  assert.equal(milos.y, -.5)
  assert.equal(milos.grounded, true)
  milos.vy = -2
  move(milos, [floor], .1, floor)
  assert.ok(milos.y < -.5)
  assert.equal(milos.grounded, false)
})

const { pack, equip, unready, collect, discard, place, retrieve, activeWeapon, startKit, acquire, defense, readKit, shields, weaponIds } = await import('../src/kit.ts')
const { timingFor } = await import('../src/combat.ts')
const { resolved } = await import('../src/bosses.ts')

test('old saves start with a compact kit and malformed ids or charges cannot grant equipment', () => {
  for (const version of [1, 2, 3]) {
    const save = decode(JSON.stringify({ version, area: 0, anchor: 'landing' }))
    assert.deepEqual(save.kit, startKit())
  }
  const kit = readKit({version:1, owned:['sword','sword','pike','__proto__'], slot:1,
    ready:['bad','hammer'], shield:'tower', capacity: 500, charges: 500})
  assert.deepEqual(kit, {...startKit(), owned:['mace','buckler','sword']})
  const full = startKit(true)
  full.slot = 1
  full.charges = 0
  full.shield = 'tower'
  assert.deepEqual(decode(JSON.stringify({...fresh(),kit:full})).kit,full)
})

test('every ready weapon can dash release, refuses recovery swaps and lands an aerial strike', () => {
  for (const weapon of weaponIds) {
    const p = new Milos(4,0,startKit(true))
    p.b.grounded = true
    assert.ok(p.change(weapon))
    drive(p,[stoneFloor],undefined,['heavy'],92)
    assert.equal(p.current.charge,.72)
    assert.equal(p.swap(),false)
    drive(p,[stoneFloor],undefined,['heavy','dodge'],3)
    drive(p,[stoneFloor],undefined,[])
    assert.equal(p.current.dashRelease,true)
    assert.equal(p.current.weapon,weapon)
    assert.equal(phase(p.current),'active')
    drive(p,[stoneFloor],undefined,[],26)
    assert.equal(phase(p.current),'recovery')
    assert.equal(p.swap(),false)
    assert.equal(p.change('tower'),false)
    drive(p,[stoneFloor],undefined,[],128)
    assert.ok(p.swap())
    assert.ok(p.swap())
    drive(p,[stoneFloor],undefined,['jump'],23)
    drive(p,[stoneFloor],undefined,['heavy'])
    for (let i=0; i<80 && !p.current?.landed; i++) drive(p,[stoneFloor],undefined,[])
    assert.equal(p.current.kind,'fall')
    assert.equal(p.current.landed,true)
    assert.equal(p.current.weapon,weapon)
    p.defend('cleave',p.b.x+1)
    assert.equal(p.swap(),false)
    assert.equal(p.current,null)
  }
})

test('spear point excludes the clinch, reaches past a sword, and cannot pierce walls or double-hit', () => {
  const a = attack('light','spear')
  a.time = timingFor(a.kind,a.weapon).wind
  const b = body(3,0,1,2)
  const target = body(6.7,0,1,2)
  assert.equal(strike(a,b,1,body(3.46,0,.95,2),[]),false)
  assert.equal(strike(a,b,1,target,[{x:5,y:0,w:.5,h:3}]),false)
  assert.ok(strike(a,b,1,target,[]))
  assert.equal(strike(a,b,1,target,[]),false)
  assert.ok(timingFor('light','sword').recover < timingFor('light','mace').recover)
  assert.ok(timingFor('light','hammer').recover > timingFor('light','mace').recover)
})

test('shield pressure, stance coverage, and weak edge attacks respect equipment', () => {
  const p = new Milos(2,0,startKit(true))
  p.b.grounded = true
  assert.ok(p.change('tower'))
  assert.equal(defense(p.kit),shields.tower)
  p.guarding = true
  assert.equal(p.defend('rush',4),'block')
  p.invulnerable = 0
  assert.equal(p.defend('rush',4),'break')
  drive(p,[stoneFloor],undefined,[],110)
  assert.ok(p.change('spear'))
  p.guarding = true
  assert.equal(p.defend('rush',4),'hurt')
  const e = bout('warden',6)
  e.receive('charge',3,true,3,'sword')
  assert.equal(e.equipment.snapshot().shield,1)
  assert.ok(e.shielded)
  e.receive('light',3,true,2,'hammer')
  assert.equal(e.shielded,false)
})

test('linen is consumed on application only, cannot stack and damage stops later ticks', () => {
  const p = new Milos(5,0)
  p.b.grounded = true
  assert.equal(p.bandage(),false)
  p.health = 3
  assert.ok(p.bandage())
  drive(p,[stoneFloor],undefined,['light','jump','dodge'],52)
  assert.equal(p.current,null)
  assert.equal(p.dodge <= 0,true)
  p.defend('slash',6)
  assert.equal(p.kit.charges,2)
  assert.equal(p.applying,0)
  drive(p,[stoneFloor],undefined,[],120)
  assert.ok(p.bandage())
  drive(p,[stoneFloor],undefined,[],105)
  assert.equal(p.health,2)
  assert.equal(p.kit.charges,1)
  assert.equal(p.bandage(),false)
  drive(p,[stoneFloor],undefined,[],100)
  assert.equal(p.health,3)
  p.defend('slash',6)
  drive(p,[stoneFloor],undefined,[],200)
  assert.equal(p.health,2)
  p.rest()
  assert.equal(p.health,maxHealth)
  assert.equal(p.kit.charges,2)
})

test('the sluice seals, unlocks the cage once and remains resolved across reloads', t => {
  const save = {...fresh(), area:1, anchor:'mill', folios:[0], flags:['1:mill-routed']}
  const {world} = district(1,save)
  t.after(()=>world.dispose())
  const p = world.player
  const boss = world.enemies[4]
  const size = world.solids.length
  Object.assign(p.b,{x:53,y:-2.4})
  world.advanceEnemies(1/120,()=>true)
  assert.equal(world.solids.length,size+2)
  assert.equal(boss.state,'alert')
  assert.equal(boss.current,null)
  for(let i=0;i<6;i++) world.attackEnemies(active('charge'))
  assert.ok(resolved(save,'sluice'))
  assert.equal(world.solids.length,size)
  assert.equal(save.kit.ground.filter(x=>x.id==='hammer').length,1)
  assert.ok(!save.kit.owned.includes('hammer'))
  assert.equal(p.weapon,'mace')
  const again = district(1,decode(JSON.stringify(save))).world
  t.after(()=>again.dispose())
  assert.equal(again.enemies[4].state,'dead')
  assert.equal(acquire(again.player.kit,'hammer'),false)
  assert.ok(collect(again.player.kit,'hammer'))
  assert.equal(collect(again.player.kit,'hammer'),false)
  assert.equal(again.player.kit.owned.filter(x=>x==='hammer').length,1)
})

test('solo boss practice, damage, kit changes and resets stay outside campaign state', t => {
  const session = new TrainingSession()
  const campaign = fresh()
  const before = JSON.stringify(campaign)
  for(const id of ['march','sluice','bell','weight']) {
    session.boss = id
    const save = {...fresh(), kit:session.kit, anchor:'apron'}
    const world = new District(arenaIndex,save,new Scene(),{
      persist(){},inform(){},cue(){},read(){},folio(){},choose(){},transition(){},look(){},dismiss(){},
    },{map:arenaMap,chains:arenaChains,enemies:session.opponents()})
    t.after(()=>world.dispose())
    assert.equal(world.enemies.length,1)
    const e = world.enemies[0]
    assert.equal(e.spawn.boss,id)
    assert.equal(e.spawn.encounter,undefined)
    assert.equal(e.health,e.maxHealth)
    Object.assign(world.player.b,{x:109,y:0})
    world.player.change('hammer')
    for(let i=0;i<7;i++) world.attackEnemies(active('heavy'))
    assert.equal(e.state,'dead')
    assert.deepEqual(save.flags,[])
    assert.deepEqual(save.encounters,{})
    assert.equal(JSON.stringify(campaign),before)
  }
})

test('each guardian changes its opener once, with a readable windup and a real recovery', () => {
  for (const [id,type,first,last] of [
    ['march','warden','slash','counter'],
    ['sluice','armiger','slam','hook'],
    ['bell','duelist','duel','sweep'], ['weight','armiger','cleave','slam'],
  ]) {
    const p = new Milos(7,0)
    const e = bout(type,5,0,{boss:id})
    e.bossActive = true
    e.timer = 0
    enemyTick(e,p)
    assert.equal(e.current?.kind,first,id)
    assert.equal(e.state,'windup')
    if (id === 'sluice') assert.equal(e.current.wave,4.25)
    const seen = new Set()
    for (let i = 0; i < 400 && e.current; i++) {
      enemyTick(e,p)
      seen.add(e.state)
    }
    assert.ok(seen.has('attack') && seen.has('recovery'),id)
    assert.equal(e.current,null)
    e.health = Math.floor(e.maxHealth / 2)
    enemyTick(e,p)
    assert.ok(e.second)
    assert.equal(e.current,null)
    for (let i=0; i<120 && !e.current; i++) enemyTick(e,p)
    assert.equal(e.current?.kind,last,id)
    assert.equal(e.state,'windup')
    e.health = e.maxHealth
    enemyTick(e,p)
    assert.equal(e.second,true)
  }
})

test('a checkpoint reload during Backwash preserves the warning flag and resets the live fight', t => {
  const save = {...fresh(), area:1, anchor:'mill', folios:[0], flags:['1:mill-routed']}
  const {world} = district(1,save)
  t.after(()=>world.dispose())
  Object.assign(world.player.b,{x:53,y:-2.4})
  const boss = world.enemies[4]
  const equipment = boss.equipment.snapshot()
  world.advanceEnemies(1/120,()=>true)
  boss.receive('charge',53,true,3,'mace')
  boss.health = 3
  world.advanceEnemies(1/120,()=>true)
  assert.equal(boss.second,true)
  const reload = district(1,decode(JSON.stringify(save))).world
  t.after(()=>reload.dispose())
  const restored = reload.enemies[4]
  assert.ok(reload.has('challenge-sluice'))
  assert.equal(restored.bossActive,false)
  assert.equal(restored.second,false)
  assert.equal(restored.current,null)
  assert.equal(restored.health,restored.maxHealth)
  assert.deepEqual(restored.equipment.snapshot(),equipment)
  assert.equal(reload.hazards.length,0)
  assert.equal(reload.player.b.x,43)
  assert.equal(reload.player.kit.owned.includes('hammer'),false)
})

const here={area:0,x:3,y:0}
function uniqueKit(k) {
  const ids=[...pack(k), ...k.ready.filter(Boolean), ...k.shield?[k.shield]:[], ...k.overflow, ...k.ground.map(d=>d.id)]
  assert.equal(new Set(ids).size,ids.length)
  assert.equal(ids.length,k.owned.length+k.ground.length+k.overflow.length)
  assert.ok(pack(k).length<=12 && activeWeapon(k))
}

test('slots transfer the same instance, including a vacant first slot and a dropped shield',()=>{
  const k=startKit(true)
  assert.equal(pack(k).length,4)
  assert.ok(equip(k,'spear',0))
  assert.ok(unready(k,'spear'))
  assert.equal(activeWeapon(k),'sword')
  assert.ok(discard(k,{...here,id:'buckler'}))
  assert.equal(k.shield,null)
  assert.ok(collect(k,'buckler'))
  assert.ok(equip(k,'buckler'))
  uniqueKit(k)
  assert.deepEqual(readKit(JSON.parse(JSON.stringify(k))),k)
  const base=startKit()
  assert.equal(discard(base,{...here,id:'mace'}),false)
  assert.deepEqual(base,startKit())
})

test('full backpack rejects stale replacement, exchanges in place, and persists across save cycles',()=>{
  const k=startKit(true)
  for(let i=0;i<8;i++) assert.ok(acquire(k,'sword:copy-'+i))
  assert.equal(pack(k).length,12)
  assert.ok(place(k,{id:'tower:warden',...here}))
  const before=JSON.stringify(k)
  assert.equal(collect(k,'tower:warden'),false)
  assert.equal(collect(k,'tower:warden','missing'),false)
  assert.equal(collect(k,'tower:warden','mace'),false)
  assert.equal(unready(k,'buckler'),false)
  assert.equal(discard(k,{...here,x:NaN,id:'sword'}),false)
  assert.equal(JSON.stringify(k),before)
  assert.ok(collect(k,'tower:warden','spear'))
  assert.deepEqual(k.ground,[{id:'spear',...here}])
  uniqueKit(k)
  let save={...fresh(),kit:k}
  for(let i=0;i<4;i++) save=decode(JSON.stringify(save))
  assert.deepEqual(save.kit,k)
})

test('migration reserves overflow without stripping equipped items or allowing extra deposits',()=>{
  const old={version:1,owned:['sword','tower',...Array.from({length:17},(_,i)=>'sword:v'+i)],ready:['mace','sword'],slot:1,shield:'tower'}
  const k=readKit(old)
  assert.equal(pack(k).length,12)
  assert.equal(k.overflow.length,6)
  assert.equal(k.shield,'tower')
  assert.equal(activeWeapon(k),'sword')
  const first=k.overflow[0]
  assert.equal(retrieve(k,first),false)
  assert.ok(discard(k,{id:'buckler',...here}))
  assert.ok(retrieve(k,first))
  assert.ok(pack(k).includes(first))
  uniqueKit(k)
  const legacy=decode(JSON.stringify({...fresh(),kit:old,area:5,anchor:'head',folios:[0,1,2,3,4]}))
  assert.ok(resolved(legacy,'weight'))
})

function siege() {return {...fresh(),area:5,anchor:'drum',folios:[0,1,2,3,4]}}
test('both refugee outcomes survive a reload, close the choice and only opening admits the scout',t=>{
  for(const open of [false,true]){
    const {world,save,dialogue}=district(5,siege())
    t.after(()=>world.dispose())
    Object.assign(world.player.b,{x:9,y:0})
    world.use(world.target())
    assert.equal(dialogue.options.length,2)
    dialogue.options[open?0:1].select()
    dialogue.options[open?1:0].select()
    const again=district(5,decode(JSON.stringify(save))).world
    t.after(()=>again.dispose())
    assert.equal(again.has('passage-open'),open)
    assert.equal(again.has('passage-shut'),!open)
    assert.equal(again.enemies[8].state==='waiting',!open)
    Object.assign(again.player.b,{x:9,y:0})
    assert.notEqual(again.target()?.id,'refuge')
    assert.equal(again.has('captain-4'),false)
  }
})

test('the counterweight warns, lifts the rider, resets on retry and yields one persistent pickup',t=>{
  const {world,save}=district(5,siege())
  t.after(()=>world.dispose())
  const boss=world.enemies[4], b=world.player.b
  Object.assign(b,{x:67,y:0,grounded:true})
  world.advanceEnemies(1/120,()=>true)
  boss.health=3
  world.advanceEnemies(1/120,()=>true)
  assert.ok(boss.second)
  for(let i=0;i<120;i++) world.moveMechanisms(1/120)
  assert.equal(b.y,0)
  for(let i=0;i<120;i++) world.moveMechanisms(1/120)
  assert.ok(Math.abs(b.y-2.48)<.001)
  const again=district(5,decode(JSON.stringify(save))).world
  t.after(()=>again.dispose())
  assert.equal(again.enemies[4].second,false)
  assert.equal(again.enemies[4].health,7)
  assert.equal(again.has('stage-up'),false)
  Object.assign(again.player.b,{x:72,y:0})
  for(let i=0;i<7;i++) again.attackEnemies(active('charge'))
  assert.ok(resolved(again.progress,'weight'))
  const reloaded=district(5,decode(JSON.stringify(again.progress))).world
  t.after(()=>reloaded.dispose())
  assert.equal(reloaded.enemies[4].state,'dead')
  assert.equal(reloaded.player.kit.ground.filter(d=>d.id==='tower:warden').length,1)
})

test('a faction kill leaves the guard’s sword once, while the Warden remains inactive',t=>{
  const {world,save}=district(5,siege())
  t.after(()=>world.dispose())
  Object.assign(world.player.b,{x:20,y:0})
  world.player.practiceInvulnerable=true
  const guard=world.enemies[0]
  guard.health=1
  guard.equipment.restore({shield:3})
  for(let i=0;i<1800&&guard.health>0;i++) world.advanceEnemies(1/120,()=>true)
  assert.equal(guard.state,'dead')
  assert.equal(save.kit.ground.filter(d=>d.id==='sword:march').length,1)
  assert.equal(world.enemies[4].bossActive,false)
  const again=district(5,decode(JSON.stringify(save))).world
  t.after(()=>again.dispose())
  assert.equal(again.enemies[0].state,'dead')
})

test('parry, dodge, planted guard and hammer charge share the attack lifecycle',()=>{
  for(const id of weaponIds) {
    const p=new Milos(5,0,startKit(true))
    p.b.grounded=true
    p.change(id)
    const step=(keys,n=1)=>drive(p,[stoneFloor],undefined,keys,n)
    if(id==='mace'){
      step(['guard'])
      assert.equal(p.defend('slash',7),'parry')
      step(['guard','light'])
    } else if(id==='sword'){
      step(['dodge'])
      assert.equal(p.defend('slash',7),'miss')
      step([],30)
      step(['light'])
    } else if(id==='spear'){
      step(['guard'],46)
      step(['guard','light'])
    } else {
      step(['heavy'],94)
      step([])
    }
    assert.equal(p.current?.technique,id)
    assert.equal(p.swap(),false)
    p.invulnerable=0
    p.defend('cleave',8)
    assert.equal(p.current,null)
  }
})

test('authored gear moves out of its original district without spawning again',t=>{
  const save=fresh()
  const first=district(0,save).world
  t.after(()=>first.dispose())
  assert.ok(collect(save.kit,'sword'))
  assert.ok(equip(save.kit,'sword',1))
  const next=district(1,{...save,area:1,anchor:'quay',folios:[0]}).world
  t.after(()=>next.dispose())
  const point=next.dropSpot()
  assert.ok(point)
  assert.ok(discard(save.kit,{id:'sword',...point}))
  const again=district(0,decode(JSON.stringify(save))).world
  t.after(()=>again.dispose())
  assert.deepEqual(again.player.kit.ground.filter(d=>d.id==='sword'),[{id:'sword',...point}])
  assert.equal(again.player.kit.owned.includes('sword'),false)
})

test('only a completed hammer technique opens the striped cache once',t=>{
  const {world,save}=district(5,siege())
  t.after(()=>world.dispose())
  Object.assign(world.player.b,{x:25,y:-4.6})
  world.attackFixtures(active('charge'))
  assert.ok(!world.has('ossuary-cache'))
  const smash=attack('charge','hammer')
  smash.time=.56
  smash.technique='hammer'
  world.attackFixtures(smash)
  world.attackFixtures(smash)
  assert.ok(world.has('ossuary-cache'))
  assert.equal(save.kit.ground.filter(d=>d.id==='heater:foundry').length,1)
})

test('an early evasive follow-up waits for dash completion and the return still hits a staggered shield',()=>{
  const p=new Milos(5,0,startKit(true))
  p.b.grounded=true
  p.change('sword')
  drive(p,[stoneFloor],undefined,['dodge'])
  p.defend('slash',7)
  drive(p,[stoneFloor],undefined,['light'])
  assert.equal(p.current,null)
  drive(p,[stoneFloor],undefined,[],29)
  assert.equal(p.current.technique,'sword')
  const guard=bout('warden',7)
  guard.facing=-1
  guard.stagger(1)
  guard.receive('follow',5,true,2,'mace',true)
  assert.equal(guard.equipment.condition('shield'),'broken')
})

const bag = await import('../src/kit.ts')
const comparison = await import('../src/comparison.ts')
const metric = (id, label) => comparison.fields(id).find(field => field.label === label)

test('comparison matches light profiles, signs changes and separates benefit from direction', () => {
  const change = (from,to,label) => comparison.compare(metric(from,label),metric(to,label))
  assert.deepEqual(change('sword:march','sword:lookout','Recovery'),
    {delta:-72,benefit:'better',text:'-72 ms'})
  assert.equal(change('sword:march','sword:lookout','Guard pressure').benefit,'worse')
  assert.equal(change('hammer','mace','Damage').benefit,'worse')
  assert.equal(change('sword','spear','Reach').benefit,'neutral')
  assert.equal(change('sword','spear','Windup').benefit,'worse')
  assert.deepEqual(change('tower:warden','tower','Guard strain'),
    {delta:8,benefit:'worse',text:'+8 pp'})
  assert.equal(change('tower','tower:warden','Guard strain').benefit,'better')
  assert.equal(change('sword','hammer','Shield wear').benefit,'better')
  assert.equal(change('sword','sword','Damage').delta,0)
  const damage=metric('sword','Damage')
  for(const other of [undefined,metric('heater','Parry window'),metric('linen','Healing'),{...damage,unit:' s'}])
    assert.equal(comparison.compare(damage,other),undefined)
})

test('equipped comparison reads each real slot without changing defense or applying a preview', () => {
  const k=startKit()
  const snapshot=structuredClone(k)
  assert.equal(comparison.equipped(k,'spear',0).id,'mace')
  assert.equal(comparison.equipped(k,'spear',1).id,null)
  assert.equal(comparison.equipped(k,'tower',1).id,'buckler')
  assert.match(comparison.compatibility(k,'hammer'),/stows Rope buckler/)
  assert.deepEqual(k,snapshot)
  assert.ok(acquire(k,'spear') && equip(k,'spear'))
  assert.match(comparison.compatibility(k,'tower'),/stowed/)
  assert.equal(defense(k),bag.brace)
  assert.match(comparison.compatibility(k,'mace'),/allows guarding/)
})

test('manual holes, swaps and stable sorts retain instance selection, equipment and favorite marks', () => {
  const k=startKit(true)
  const pin='sword:march'
  assert.ok(acquire(k,'sword:lookout') && acquire(k,pin) && bag.favorite(k,pin))
  const owned=structuredClone(k.owned)
  assert.ok(bag.movePiece(k,pin,11))
  assert.ok(bag.movePiece(k,'hammer',11))
  assert.equal(bag.grid(k)[1],pin)
  const before=structuredClone(k)
  for(const to of [-1,12,0.5,NaN,1]) assert.equal(bag.movePiece(k,pin,to),false)
  assert.equal(bag.movePiece(k,'mace',0),false)
  assert.deepEqual(k,before)
  bag.sortPack(k,'type')
  assert.deepEqual(bag.grid(k).slice(0,2),[pin,'sword:lookout'])
  bag.sortPack(k,'name')
  const names=bag.grid(k).filter(Boolean).map(bag.title)
  assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b,'en')))
  assert.equal(bag.grid(k).filter(id=>id===pin).length,1)
  assert.deepEqual(k.owned,owned)
  assert.deepEqual(k.ready,before.ready)
  assert.equal(k.shield,before.shield)
  assert.deepEqual(k.favorites,[pin])
  const index=bag.grid(k).indexOf(pin)
  assert.ok(equip(k,pin,1))
  assert.equal(bag.grid(k)[index],'sword')
  assert.ok(unready(k,pin))
  uniqueKit(k)
})

test('favorite protection binds to one exact instance and preserves atomic exchange on failure', () => {
  const k=startKit(true)
  const out='sword:march',incoming='heater:foundry'
  for(const id of [out,'sword:lookout','sword:petition','hammer:archive','hammer:crypt','sword:vault','sword:cistern','tower:warden'])
    assert.ok(acquire(k,id))
  assert.ok(place(k,{id:incoming,...here}) && bag.movePiece(k,out,10) && bag.favorite(k,out))
  const before=structuredClone(k)
  assert.equal(collect(k,incoming),false)
  assert.equal(collect(k,incoming,out),false)
  assert.equal(collect(k,incoming,out,'sword:lookout'),false)
  assert.equal(collect(k,'heater:gone',out,out),false)
  assert.equal(discard(k,{...here,id:out},'sword'),false)
  assert.deepEqual(k,before)
  assert.ok(collect(k,incoming,out,out))
  assert.equal(bag.grid(k)[10],incoming)
  assert.deepEqual(k.ground,[{...here,id:out}])
  const restored=decode(JSON.stringify({...fresh(),kit:k})).kit
  assert.deepEqual(restored,k)
  assert.ok(collect(restored,out,incoming))
  assert.equal(discard(restored,{...here,id:out}),false)
  assert.ok(discard(restored,{...here,id:'sword:lookout'}))
  assert.ok(discard(restored,{...here,id:out},out))
  uniqueKit(restored)
  const last=startKit()
  bag.favorite(last,'mace')
  assert.equal(discard(last,{...here,id:'mace'},'mace'),false)
})

test('the two-charge pouch can split and regroup without minting consumables or using grid cells', () => {
  const k=startKit(true)
  const before=bag.grid(k)
  k.charges=1
  assert.equal(bag.groupLinen(k,true),false)
  assert.equal(bag.refillLinen(k,99),1)
  assert.ok(bag.groupLinen(k,true))
  assert.deepEqual(bag.linenStacks(readKit(k)),[1,1])
  assert.equal(bag.refillLinen(k),0)
  assert.ok(bag.groupLinen(k,false))
  assert.deepEqual(bag.linenStacks(k),[2])
  assert.deepEqual(bag.grid(k),before)
  assert.equal(k.charges,k.capacity)
})

test('old and damaged layouts reconcile from ownership, preserving overflow and campaign isolation', () => {
  const legacy=startKit(true)
  for(let i=0;i<13;i++) legacy.owned.push('hammer:legacy-'+i)
  const k=readKit({...legacy,layout:['mace','tower','tower','invalid',null,'spear'],
    favorites:['tower','tower','hammer:missing','hammer:legacy-12'],charges:1,splitLinen:true})
  assert.deepEqual(k.favorites,['tower','hammer:legacy-12'])
  assert.deepEqual(bag.linenStacks(k),[1])
  assert.equal(bag.grid(k)[5],'spear')
  assert.deepEqual(new Set(bag.grid(k)),new Set(pack(k)))
  assert.equal(k.overflow.length,5)
  assert.ok(discard(k,{id:'heater',...here}) && retrieve(k,'hammer:legacy-12'))
  uniqueKit(k)
  const save=JSON.stringify({...fresh(),kit:k})
  const loan=startKit(true)
  bag.favorite(loan,'hammer')
  bag.movePiece(loan,'hammer',10)
  assert.deepEqual(decode(save).kit,k)
  assert.equal(startKit(true).favorites,undefined)
  assert.equal(startKit(true).layout,undefined)
})

const {plates,flip,validate,identity,pitch}=await import('../src/plates.ts')
const {Rig}=await import('../src/rig.ts')
const {Stamp}=await import('../src/press.ts')
const {Vector3}=await import('three')
test('plate bounds, printable rows, directional pairs and fitting identity',()=>{
  for(const [id,a] of Object.entries(plates)){
    validate(a)
    assert.equal(id,a.id)
    for(const row of a.rows)assert.equal(flip(flip(row)),row)
  }
  assert.equal(flip('M[/>'),'<'+'\\]M')
  for(const rows of [['xx','x'],['\t'],['\u2500']])assert.throws(()=>validate({...plates.player,rows}))
  assert.throws(()=>validate({...plates.player,anchors:{hand:[0,99]}}))
  assert.equal(identity('tower:warden'),'tower:warden')
  assert.equal(identity('sword:spare'),'sword')
})
test('articulated weapons attach at the cuff in either facing through dash release',()=>{
  for(const wield of ['mace','sword','hammer','spear']){
    const rig=new Rig('player')
    const a=attack('charge',wield)
    a.dashRelease=true
    const tips=[]
    for(const sign of [-1,1]){
      rig.root.scale.x=sign
      rig.pose({wield,time:1,velocity:8,upward:0,grounded:true,landing:0,dodge:1,hurt:false,death:0,action:a,ready:false})
      const tip=rig.weaponPoint(new Vector3())
      const part=rig.weapon.children.find(o=>o instanceof Stamp&&o.plate===wield)
      assert.deepEqual(plates[wield].anchors.grip,plates[wield].pivot)
      assert.ok(part.getWorldPosition(new Vector3()).distanceTo(rig.forearm.localToWorld(new Vector3(0,-.27,.02)))<1e-6)
      tips.push(tip)
    }
    assert.equal(tips[0].x,-tips[1].x)
    assert.equal(tips[0].y,tips[1].y)
  }
})

test('from the causeway on foot to the high tally via a cradle and directional transfer',t=>{
  const {world:w}=district(5,{...siege(),anchor:'approach'})
  t.after(()=>w.dispose())
  const p=w.player,b=p.b
  function go(keys,n){drive(p,w.solids,w.traversal,keys,n)}
  function runTo(x){
    for(let i=0;i<500&&b.x<x;i++)go(['right'],1)
    assert.ok(b.x>=x,JSON.stringify(b))
  }
  runTo(19.1)
  assert.equal(w.target()?.id,'cradleFoot')
  w.use(w.target())
  for(let i=0;i<170;i++)w.moveMechanisms(1/120)
  assert.ok(Math.abs(b.y-6.2)<.01)
  runTo(22.55)
  w.use()
  assert.equal(p.traversal.chain?.id,'tally-west')
  go(['up'],190)
  go(['right','jump'],1)
  runTo(28)
  w.use()
  assert.equal(p.traversal.chain?.id,'tally-east',JSON.stringify(b))
  go(['up'],65)
  go(['right','jump'],1)
  runTo(32.6)
  go([],90)
  assert.equal(w.target()?.id,'highTally',JSON.stringify(b))
  w.use(w.target())
  const saved=decode(JSON.stringify(w.progress))
  assert.ok(saved.witnessed.includes('5:highTally'))
  const again=district(5,saved).world
  t.after(()=>again.dispose())
  assert.ok(!again.has('cradle-up'))
  // Drop to the watch walk, cross both breaks and take the upper refuge.
  go(['down','jump'])
  go([],110)
  assert.ok(Math.abs(b.y-7.5)<.01,JSON.stringify(b))
  runTo(35.8)
  go(['right','jump'],102)
  runTo(46.9)
  go(['right','jump'],102)
  runTo(60.5)
  w.prepareRoom()
  assert.equal(w.checkpointId,'drum',JSON.stringify(b))
})
test('both orders of evidence unlock the stair once and survive old layout reconciliation',t=>{
  for(const ids of [['escapePlan','pegCuts'],['pegCuts','escapePlan']]){
    const {world:w,save}=district(5,siege())
    t.after(()=>w.dispose())
    const use=id=>w.use(w.map.fixtures.find(f=>f.id===id))
    use(ids[0]);use('squareLatch')
    assert.equal(w.has('rescue-stair'),false)
    use(ids[1]);use('squareLatch');use('squareLatch')
    assert.equal(save.flags.filter(f=>f==='5:rescue-stair').length,1)
    delete save.kit.layout
    const loaded=district(5,decode(JSON.stringify(save))).world
    t.after(()=>loaded.dispose())
    assert.ok(loaded.has('rescue-stair'))
    assert.equal(loaded.has('siege-gate'),false)
    assert.ok(loaded.solids.some(s=>s.x===39&&s.oneWay))
  }
})
test('water load and runner span are independent, permanent and cannot mint duplicate rewards',t=>{
  const {world:w}=district(5,siege())
  t.after(()=>w.dispose())
  const use=id=>w.use(w.map.fixtures.find(f=>f.id===id))
  use('mouth');use('bones')
  assert.equal(w.has('tomb-dry'),false)
  use('tombVent');use('mouth');use('bones')
  for(let i=0;i<180;i++)w.moveMechanisms(1/120)
  const deck=w.solids.find(s=>s.x===43.9)
  assert.ok(Math.abs(deck.y+deck.h+4.67)<.001)
  Object.assign(w.player.b,{x:58,y:6,px:58,py:6})
  w.attackFixtures(active('charge'))
  assert.ok(!w.has('runner-span'))
  w.attackFixtures({...active('charge'),dashRelease:true})
  w.attackFixtures({...active('charge'),dashRelease:true})
  const again=district(5,decode(JSON.stringify(w.progress))).world
  t.after(()=>again.dispose())
  assert.ok(again.has('tomb-dry')&&again.has('runner-span'))
  assert.equal(again.solids.filter(s=>s.x===48&&s.oneWay).length,1)
})

test('the ram rope attracts a local guard, respects cooldown and leaves distant patrols alone',t=>{
  const {world:w}=district(5,siege())
  t.after(()=>w.dispose())
  const bell=w.map.fixtures.find(f=>f.id==='ramBell')
  w.use(bell)
  assert.equal(w.enemies[5].state,'investigate')
  assert.equal(w.enemies[1].state,'patrol')
  for(let i=0;i<120;i++)w.moveMechanisms(1/120)
  w.use(bell)
  assert.ok(w.signals.get('ramBell')<6.1)
  for(let i=0;i<730;i++)w.moveMechanisms(1/120)
  assert.ok(!w.signals.has('ramBell'))
  Object.assign(w.player.b,{x:28.6,y:0})
  w.attackFixtures(active('light'))
  assert.ok(w.signals.has('ramBell'))
})
test('Vuk telegraphs the return stroke, carries a rider, and restores both decks on restart',t=>{
  const {world:w}=district(5,siege())
  t.after(()=>w.dispose())
  const b=w.player.b,v=w.enemies[4]
  Object.assign(b,{x:72.97,y:0,grounded:true})
  w.advanceEnemies(1/120,()=>true)
  v.health=3
  w.advanceEnemies(1/120,()=>true)
  v.current=attack('slam')
  w.moveMechanisms(1/120)
  assert.equal(w.warnedStroke,v.current)
  assert.ok(!w.has('stroke'))
  v.current.time=moves.slam.wind-.003
  w.advanceEnemies(1/120,()=>true)
  assert.ok(w.has('stroke'))
  for(let i=0;i<205;i++)w.moveMechanisms(1/120)
  assert.ok(Math.abs(b.y-1.58)<.001)
  assert.ok(w.has('stage-up'))
  assert.ok(w.restartEncounter())
  for(let i=0;i<120;i++)w.moveMechanisms(1/120)
  assert.ok(!w.has('stage-up')&&!w.has('stroke'))
  assert.ok(Math.abs(b.y)<.001)
  assert.equal(w.enemies[4].health,7)
})
test('the approach reaches the drum through the wheel or the hidden stair, then returns',t=>{
  for(const stair of [true,false]){
    const {world:w}=district(5,{...siege(),anchor:'approach'})
    t.after(()=>w.dispose())
    const p=w.player,b=p.b
    const go=(keys,n)=>drive(p,w.solids,w.traversal,keys,n)
    function walk(x){
      const sign=Math.sign(x-b.x)
      for(let i=0;i<600&&(x-b.x)*sign>0;i++)go([sign>0?'right':'left'],1)
      assert.ok((x-b.x)*sign<=0,JSON.stringify(b))
    }
    function stop(){go([],50)}
    function use(id){
      assert.equal(w.target()?.id,id,JSON.stringify(b))
      w.use(w.target())
    }
    walk(19.4)
    go(['right','jump'],90)
    walk(26.9)
    stop()
    use('escapePlan')
    walk(35.1)
    use('pegCuts')
    if(stair){
      walk(36.75)
      use('squareLatch')
      stop()
      go(['jump'],100)
      assert.ok(Math.abs(b.y-2.3)<.01,JSON.stringify(b))
      go(['jump'],100)
      assert.ok(Math.abs(b.y-4.5)<.01,JSON.stringify(b))
      go(['jump','right'],98)
      assert.ok(b.x>41.9&&b.y>=6.29,JSON.stringify(b))
      assert.ok(!w.has('siege-gate'))
    }else{
      walk(38.5)
      use('gateWheel')
      walk(42)
    }
    go(['jump','right'],105)
    walk(61)
    go([],110)
    w.prepareRoom()
    assert.equal(w.checkpointId,'drum',JSON.stringify(b))
    walk(48)
    go(['left','jump'],74)
    if(stair){stop();use('gateReturn')}
    walk(39)
    assert.ok(w.has('siege-gate'))
  }
})

test('burial drain leads from the causeway through the vent, inspection cradle and outfall to a moving runner charge',t=>{
  const {world:w}=district(5,{...siege(),anchor:'approach'})
  t.after(()=>w.dispose())
  const p=w.player,b=p.b
  const go=(keys,n=1)=>drive(p,w.solids,w.traversal,keys,n)
  function run(x){
    for(let i=0;i<400&&b.x<x;i++)go(['right'])
    assert.ok(b.x>=x,JSON.stringify(b))
  }
  function use(id){
    assert.equal(w.target()?.id,id,JSON.stringify(b))
    w.use(w.target())
  }
  run(14.6)
  w.use()
  go(['down'],248)
  w.use()
  run(17.2)
  go(['jump','right'],51)
  go([],65)
  use('tombVent')
  run(29)
  use('mouth')
  run(36.9)
  use('bones')
  assert.ok(w.has('tomb-dry'))
  for(let i=0;i<155;i++)w.moveMechanisms(1/120)
  run(38.7)
  go(['jump','right'],44)
  go([],88)
  assert.ok(b.y>=-6.5,JSON.stringify(b))
  go(['jump','right'],44)
  go([],74)
  assert.ok(Math.abs(b.y+4.67)<.01,JSON.stringify(b))
  run(46.6)
  go(['jump','right'],18)
  go([],110)
  use('ballast')
  run(53.7)
  w.use()
  assert.equal(p.traversal.chain?.id,'outfall')
  go(['up'],470)
  w.use()
  go([],35)
  assert.ok(b.grounded&&Math.abs(b.y-6)<.01)
  run(55.6)
  go([],42)
  go(['heavy'],90)
  go(['heavy','dodge','right'],9)
  go(['right'])
  assert.ok(p.current.dashRelease)
  w.attackFixtures(p.current)
  assert.ok(w.has('runner-span'))
  run(60.5)
  w.prepareRoom()
  assert.equal(w.checkpointId,'drum')
})

test('court balcony route enters the siege and the causeway road still returns east',t=>{
  const save={...siege(),area:4,anchor:'court',folios:[0,1,2,3],encounters:{'radan-court':{outcome:'fallen',damage:{}}},flags:['4:court-bridge','4:captain-2']}
  const city=district(4,save).world
  t.after(()=>city.dispose())
  const exit=[]
  city.events.transition=(...args)=>exit.push(args)
  function walk(w,x,sign=1){
    for(let i=0;i<420&&sign*(x-w.player.b.x)>0;i++)drive(w.player,w.solids,w.traversal,[sign===1?'right':'left'])
  }
  walk(city,121)
  city.use(city.target())
  assert.ok(save.folios.includes(4))
  walk(city,125)
  assert.equal(city.target()?.id,'shortcut',JSON.stringify(city.player.b))
  city.use(city.target())
  assert.ok(city.has('court-postern'))
  walk(city,143.7)
  city.use(city.target())
  assert.deepEqual(exit,[[5,'west']])
  const siegeMap=district(5,{...save,area:5,anchor:'approach'}).world
  t.after(()=>siegeMap.dispose())
  siegeMap.events.transition=city.events.transition
  walk(siegeMap,.8,-1)
  siegeMap.use(siegeMap.target())
  assert.deepEqual(exit,[[5,'west'],[4,'east']])
})
test('a mid-travel save restores the rope refuge, the deck and the owned pack independently',t=>{
  const {world:w,save}=district(5,{...siege(),anchor:'approach'})
  t.after(()=>w.dispose())
  const p=w.player
  for(let n=0;n<240&&p.b.x<12;n++)drive(p,w.solids,w.traversal,['right'])
  w.prepareRoom()
  assert.equal(w.checkpointId,'ropes')
  for(let i=0;i<120&&p.b.x<19.65;i++)drive(p,w.solids,w.traversal,['right'])
  assert.equal(w.target()?.id,'cradleFoot')
  w.use(w.target())
  for(let i=0;i<40;i++)w.moveMechanisms(1/120)
  assert.ok(p.b.y>0&&p.b.y<6)
  p.health=0
  const again=district(5,decode(JSON.stringify(save))).world
  t.after(()=>again.dispose())
  assert.equal(again.player.b.x,12.5)
  assert.equal(again.player.b.y,0)
  assert.ok(!again.has('cradle-up'))
  assert.deepEqual(again.player.kit.ready,p.kit.ready)
  assert.deepEqual(again.player.kit.owned,p.kit.owned)
})

const {Motion,joint,stroke}=await import('../src/motion.ts')
const {Impressions,motifs}=await import('../src/impressions.ts')
const timeline=await import('../src/combat.ts')
const fixedPose={time:0,dt:1/120,velocity:0,upward:0,grounded:true,landing:0,dodge:0,hurt:false,death:0,action:null,ready:false}
test('joint solve stays finite and a planted boot counters body travel',()=>{
  for(const [x,y] of [[0,0],[20,1],[.31,-.36]]){
    const {angle,flex}=joint(x,y,.378,.27,1)
    assert.ok(Number.isFinite(angle+flex))
    if(x===.31)assert.ok(Math.abs(.378*Math.sin(angle)+.27*Math.sin(angle+flex)-x)<1e-6)
  }
  const rig=new Rig('player')
  const foot=new Vector3()
  rig.motion.speed=1
  rig.motion.phase=.15
  rig.pose({...fixedPose,velocity:5})
  const first=rig.feet[0].getWorldPosition(foot).x
  for(let i=1;i<=8;i++){
    rig.root.position.x=i*5/120
    rig.pose({...fixedPose,velocity:5,time:i/120})
  }
  assert.ok(Math.abs(first-rig.feet[0].getWorldPosition(foot).x)<.015)
  assert.ok(Math.abs(foot.y-.143)<.01)
})
test('secondary motion freezes with hit stop, settles and stays bounded',()=>{
  const m=new Motion()
  for(let i=0;i<1000;i++){
    m.advance(.01,i*.06,i%7?12:-13,1,true,.2,1)
    assert.ok(Math.abs(m.cape)<=.61&&Math.abs(m.hem)<=.61)
  }
  const before={...m}
  m.advance(0,before.previousX,0,1,false,0,0)
  assert.deepEqual({...m},before)
  for(let i=0;i<240;i++)m.advance(1/60,60,0,1,true,0,0)
  assert.ok(Math.abs(m.hem)<.001)
})
test('pose sampling preserves attack time, first active contact and both two-handed grips',()=>{
  const v=new Vector3(),u=new Vector3()
  for(const wield of ['spear','hammer','mace','sword'])for(const sign of [-1,1]){
    const rig=new Rig('player')
    rig.root.scale.x=sign
    const a=attack('charge',wield),m=timeline.stats(a)
    a.charge=.72
    for(const t of [m.wind-.008,m.wind,m.wind+.065,m.wind+m.active,m.wind+m.active+.12]){
      a.time=t
      const stage=timeline.phase(a)
      const k=stroke(a,'player',wield)
      rig.pose({...fixedPose,action:a,wield,dodge:1,velocity:12})
      assert.equal(stage,timeline.phase(a))
      assert.equal(k.active,t>=m.wind)
      assert.equal(a.time,t)
      assert.equal(a.hit.size,0)
      if(wield==='spear'||wield==='hammer'){
        rig.rearHand.getWorldPosition(u)
        rig.secondGrip.getWorldPosition(v)
        assert.ok(u.distanceTo(v)<.003,wield+' '+t+' '+u.distanceTo(v))
      }
    }
  }
})
test('chain and mantle own the grips, interruption clears the charge sign',()=>{
  const r=new Rig('player'),a=attack('heavy','mace')
  a.time=.42;a.charge=.67
  r.pose({...fixedPose,action:a})
  assert.ok(r.guard.visible)
  for(const state of [{traversal:'chain'},{mantle:true},{death:.4},{hurt:true},{yielding:true}]){
    r.pose({...fixedPose,...state,action:a})
    assert.ok(!r.guard.visible)
    if(!state.hurt)assert.ok(!r.weapon.visible)
  }
})
test('contact motifs use bounded reusable slots and freeze or expire with simulation time',()=>{
  const scene=new Scene(),effects=new Impressions(scene)
  for(const motif of Object.values(motifs)){
    assert.ok(plates[motif.center]&&(!motif.count||plates[motif.fragment]))
  }
  for(let i=0;i<300;i++)effects.emit('parry',1,2,-1)
  assert.equal(effects.group.children.length,72)
  const first=effects.pool[0],life=first.life
  effects.update(0,true)
  assert.equal(first.life,life)
  effects.update(.5,true)
  assert.ok(effects.pool.every(p=>!p.stamp.visible))
  effects.emit('equipment',1,2,1,'wood')
  assert.ok(effects.pool.some(p=>p.stamp.visible&&p.stamp.plate==='haft'))
  effects.update(0,false)
  assert.ok(effects.pool.every(p=>!p.stamp.visible))
  effects.dispose()
  assert.equal(scene.children.length,0)
})
test('weapon traces stay inside live bounds and clear on interruption, teleport and reset',()=>{
  for(const wield of ['mace','sword','hammer','spear']){
    const s=new Scene(),effects=new Impressions(s),r=new Rig('player')
    s.add(r.root)
    const a=attack('charge',wield),m=timeline.stats(a),b=new Milos(0,0).b
    let seen=0
    for(let i=-6;i<Math.floor(m.active*120);i++){
      a.time=m.wind+i/120
      r.pose({...fixedPose,action:a,wield})
      effects.update(1/120,true)
      effects.trace(r,a,b,1,false)
      const slots=effects.histories.get(r).particles
      assert.equal(slots.length,7)
      const v=timeline.volume(a.kind,b,1,wield)
      for(const {stamp} of slots)if(stamp.visible){
        seen++
        assert.ok(i>=0)
        const {x,y}=stamp.position
        assert.ok(x>=v.left&&x<=v.right&&y>=v.low&&y<=v.high)
      }
    }
    assert.ok(seen>0,wield)
    r.root.position.x=14
    effects.trace(r,a,b,1,false)
    assert.ok(effects.histories.get(r).particles.every(p=>!p.stamp.visible))
    effects.trace(r,null,b,1,false)
    assert.equal(effects.histories.get(r).attack,null)
    effects.reset()
    assert.equal(effects.histories.size,0)
    assert.equal(effects.group.children.length,72)
  }
})

test('named fittings retain the family stroke, support socket and climbing silhouette',()=>{
  for(const [id,family] of [['hammer:crypt','hammer'],['hammer:archive','hammer'],['sword:march','sword'],['sword:petition','sword'],['spear','spear']]){
    const a=attack('charge',family)
    a.piece=id
    const rig=new Rig('player')
    a.time=timeline.stats(a).wind
    assert.equal(stroke(a,'player',id).kind,stroke(a,'player',family).kind)
    rig.pose({...fixedPose,action:a,wield:family,equipped:id})
    assert.equal(rig.heldPlate(),id)
    if(family!=='sword'){
      assert.ok(plates[id].anchors.support)
      assert.ok(rig.rearHand.getWorldPosition(new Vector3()).distanceTo(rig.secondGrip.getWorldPosition(new Vector3()))<.002)
    }
    rig.pose({...fixedPose,traversal:'chain',wield:family,equipped:id})
    assert.ok(rig.sling.visible&&!rig.weapon.visible)
    assert.equal(rig.sling.plate,id)
    assert.equal(rig.trailFamily(),undefined)
  }
})
test('an intercepted blade recoils only during the attack that was blocked',()=>{
  const r=new Rig('duelist'),a=attack('slash')
  a.time=timeline.stats(a).wind
  r.pose({...fixedPose,action:a})
  const original=r.weaponPoint(new Vector3())
  r.motion.caught=a
  r.pose({...fixedPose,action:a})
  assert.ok(r.weaponPoint(new Vector3()).x<original.x-.2)
  assert.equal(timeline.phase(a),'active')
  r.pose({...fixedPose,action:{...a}})
  assert.equal(r.motion.caught,null)
  assert.ok(r.weaponPoint(new Vector3()).distanceTo(original)<.001)
})
test('a render between fixed steps does not lose foot travel',()=>{
  const m=new Motion()
  m.advance(.01,0,5,1,true,0,0)
  m.advance(0,.022,5,1,true,0,0)
  m.advance(.01,.05,5,1,true,0,0)
  assert.ok(Math.abs(m.phase-.05/2.32)<1e-6)
})

test('floor slam reaches the stone on the first active tick for both armiger sizes',()=>{
  for(const boss of [undefined,'weight']){
    const r=new Rig('armiger','iron',false,false,boss)
    const a=attack('slam')
    r.pose({...fixedPose,action:a})
    const plate=plates[r.heldPlate()]
    for(let i=0;i<timeline.stats(a).active*120;i++){
      a.time=timeline.stats(a).wind+i/120
      r.pose({...fixedPose,action:a})
      let edge=new Vector3(0,Infinity,0)
      plate.rows.forEach((row,y)=>[...row].forEach((c,x)=>{
        if(c===' ')return
        const point=r.weapon.localToWorld(new Vector3(
          (x+.5-plate.pivot[0])*plate.cell*pitch,(plate.pivot[1]-y-.5)*plate.cell,0))
        if(point.y<edge.y)edge=point
      }))
      assert.ok(edge.y>=-.04&&edge.y<.19,JSON.stringify({boss,i,edge}))
      assert.ok(edge.x>0&&edge.x<timeline.stats(a).reach)
      assert.equal(timeline.phase(a),'active')
    }
  }
})

const forging=await import('../src/forge.ts')
const surfaceMesh=await import('../src/foundry.ts')
const prints=await import('../src/prints.ts')
const space=await import('../src/spatial.ts')
const glyphMesh=await import('../src/spatialMesh.ts')
const {models,socketMatrix}=await import('../src/spatialKit.ts')
const {roster:spatialRoster}=await import('../src/labRoster.ts')
const {SpatialBatch}=await import('../src/spatialBatch.ts')
test('every production fitting, damage state and costume is inspectable in the same registry',()=>{
  const entries=spatialRoster()
  glyphMesh.validateRegistry(entries)
  const print=new glyphMesh.SpatialPrint()
  for(const [id,a] of models){
    assert.ok(entries.includes(a),id)
    assert.ok(plates[id],id)
    print.build(a)
    assert.ok(print.triangles<7500,id)
    assert.ok(print.batches.size<=glyphMesh.alphabet.length)
    for(const batch of print.batches.keys()){
      assert.equal(batch.geometry.parameters.options.bevelEnabled,false)
      assert.ok(!batch.geometry.getAttribute('uv'))
    }
    if(a.category==='weapon'&&a.anchors.tip){
      const tip=plates[id].pivot[1]*plates[id].cell
      assert.ok(Math.abs(a.anchors.tip[1]-tip)<.002,id)
      assert.ok(Math.abs(print.bounds.max.y-tip)<.06,id)
    }
  }
  for(const id of [...bag.weaponIds,...bag.shieldIds,...Object.keys(bag.fittings),...Object.keys(bag.forged),
    'bowDraw','longbow','bowLoose','split','knife','crack','shard','bare','headsman','crook','lantern','linen',
    'dent',...Object.keys(plates).filter(id=>id.startsWith('dent-'))])assert.ok(models.has(id),id)
  for(const a of entries.filter(a=>a.mount==='root')){
    print.build(a)
    assert.ok(print.triangles<30000,a.label)
    assert.ok(print.bounds.max.y>1.8&&print.bounds.min.y<.13,a.label)
    assert.ok([...print.batches.values()].flat().every(g=>g.matrix.determinant()>0))
  }
  print.dispose()
})

test('live rig instances agree with Lab sockets and batch across actors, turns and swaps',async()=>{
  const {team}=await import('../src/press.ts')
  const {Matrix4,Vector3}=await import('three')
  const scene=new Scene(),batch=new SpatialBatch(scene,{}),rig=new Rig('player')
  const print=new glyphMesh.SpatialPrint()
  const a=spatialRoster().find(a=>a.id==='actor.player')
  print.build(a)
  const draw=(pose,copies=1)=>{
    rig.pose({...fixedPose,dt:0,...pose})
    rig.root.updateMatrixWorld(true)
    batch.begin()
    for(let i=0;i<copies;i++)rig.root.traverseVisible(s=>{
      if(!(s instanceof Stamp)||['footing','brace'].includes(s.plate))return
      assert.ok(models.has(s.plate),s.plate)
      batch.add(s,team(s),false)
    })
    batch.finish()
  }
  const idle={wield:'mace',equipped:'mace',carried:'buckler',guardId:'buckler'}
  draw(idle)
  assert.deepEqual(batch.stats,{glyphs:print.count,triangles:print.triangles,calls:print.batches.size})
  const got=new Matrix4()
  for(const [mesh,items] of print.batches){
    const live=scene.children.find(child=>child.name===mesh.name)
    for(const [i,{matrix}] of items.entries()){
      live.getMatrixAt(i,got)
      assert.ok(matrix.elements.every((n,j)=>Math.abs(n-got.elements[j])<1e-6),mesh.name)
    }
  }
  draw(idle,6)
  assert.equal(batch.stats.glyphs,6*print.count)
  assert.equal(batch.stats.calls,print.batches.size)
  for(const equipped of [...bag.weaponIds,...Object.keys(bag.fittings)]){
    const wield=bag.weapon(equipped)
    for(const facing of [-1,1]){
      rig.root.scale.x=facing
      draw({wield,equipped,velocity:4*facing})
      const point=new Vector3(...models.get(equipped).anchors.tip)
        .applyMatrix4(socketMatrix(equipped)).applyMatrix4(rig.steel.matrixWorld)
      assert.ok(point.distanceTo(rig.weaponPoint(new Vector3()))<.002,equipped)
      draw({wield,equipped,traversal:'chain'})
      assert.ok(rig.sling.visible&&!rig.weapon.visible&&rig.sling.plate===equipped)
    }
  }
  for(const guardId of [...bag.shieldIds,...Object.keys(bag.forged)]){
    draw({...idle,guardId,carried:bag.shield(guardId),guarding:true})
    assert.equal(rig.shield.plate,guardId)
  }
  batch.begin();batch.finish()
  assert.ok(!batch.stats.calls&&scene.children.every(m=>!m.visible))
  let freed=0
  const count=scene.children.length
  for(const m of scene.children)m.geometry.addEventListener('dispose',()=>freed++)
  batch.dispose();rig.dispose();print.dispose()
  assert.equal(freed,count)
  assert.equal(scene.children.length,0)
})

test('spatial kit is deterministic, printable and rejects broken authoring data',()=>{
  const {registry,helmet,mace}=space
  const {validateRegistry,validateAsset}=glyphMesh
  assert.deepEqual(registry,[helmet(),mace()])
  validateRegistry(registry)
  assert.throws(()=>validateRegistry([helmet(),helmet()]),/Duplicate/)
  for(const corrupt of [
    a=>delete a.anchors.neck, a=>delete a.anchors.head, a=>a.mount='missing',
    a=>a.anchors.head[1]=Infinity, a=>a.parts[0].pivot[2]=NaN,
    a=>a.parts[0].name=a.parts[1].name, a=>a.parts[0].glyphs[0].char='★',
    a=>a.parts[0].glyphs[0].char='OO', a=>a.parts[0].glyphs[0].role='missing',
    a=>a.parts[0].glyphs[0].position.pop(), a=>a.parts[0].glyphs[0].rotation[0]=NaN,
    a=>a.parts[0].glyphs[0].scale[0]=0,
  ]){
    const a=helmet()
    corrupt(a)
    assert.throws(()=>validateAsset(a))
  }
  const m=mace()
  delete m.anchors.grip
  assert.throws(()=>validateAsset(m),/anchor/)
})
test('extruded batches have actual depth, reuse letters and release instances on rebuild',async()=>{
  const {Vector3,Raycaster}=await import('three')
  const print=new glyphMesh.SpatialPrint()
  const shapes=new Set()
  let released=0,created=0,freed=0
  for(const a of space.registry){
    print.build(a)
    print.pivot.updateMatrixWorld(true)
    const size=print.bounds.getSize(new Vector3())
    const glyphs=a.parts.flatMap(p=>p.glyphs)
    assert.ok(size.x>.43&&size.z>.43&&size.y>.59&&size.y<1.27)
    assert.equal(print.count,glyphs.length)
    assert.equal(print.batches.size,new Set(glyphs.map(g=>g.char)).size)
    assert.equal(print.material.map,null)
    assert.ok(print.material.depthTest&&print.material.depthWrite)
    for(const [batch,rows] of print.batches){
      const geo=batch.geometry
      if(!shapes.has(geo)){
        shapes.add(geo)
        geo.addEventListener('dispose',()=>freed++)
      }
      assert.ok(batch.isInstancedMesh&&rows.length===batch.count)
      assert.ok(geo.boundingBox.getSize(new Vector3()).z>.99)
      assert.ok(geo.attributes.position.array.every(Number.isFinite))
      assert.ok(rows.every(r=>r.matrix.determinant()>0&&r.glyph.char===batch.name))
      batch.addEventListener('dispose',()=>released++)
      created++
    }
    if(a.category==='helmet'){
      const cast=(x,y,z)=>{
        const ray=new Raycaster(new Vector3(x,y,z),new Vector3(0,0,-Math.sign(z)))
        return ray.intersectObjects([...print.batches.keys()],false)
      }
      const brow=cast(0,.398,2)[0]
      assert.equal(print.batches.get(brow.object)[brow.instanceId].part.name,'Brow')
      assert.ok(brow.point.z>.33)
      // The back has an '=' with a real gap between the two strokes.
      const gap=cast(0,.398,-2)[0]
      assert.equal(print.batches.get(gap.object)[gap.instanceId].part.name,'Lining')
      assert.ok(gap.point.z<0)
      assert.ok(cast(0,.369,-2)[0].point.z<-.33)
      // Open beside the central nose bar. The ray should reach the rear lining.
      const slit=cast(.064,.326,2)
      assert.ok(slit.length>0&&slit.every(h=>h.point.z<0))
    }
  }
  const m=space.mace()
  const original=[...print.batches.keys()].find(b=>b.name==='X').geometry
  print.build(m,'Grip')
  assert.equal(created,released)
  assert.ok([...print.batches.values()].flat().every(r=>r.part.name==='Grip'))
  assert.equal([...print.batches.keys()].find(b=>b.name==='X').geometry,original)
  assert.ok(print.bounds.max.y<.22)
  print.dispose()
  assert.equal(shapes.size,freed)
  assert.equal(print.batches.size,0)
})
test('part transforms and animated mount points are stable in campaign units',async()=>{
  const {Vector3}=await import('three')
  const print=new glyphMesh.SpatialPrint()
  for(const a of space.registry){
    print.build(a)
    const head=new Vector3(...a.anchors.head)
    const socket=new Vector3(...a.anchors[a.mount])
    assert.ok(print.bounds.containsPoint(head))
    if(a.category==='weapon'){
      assert.ok(Math.abs(a.anchors.tip[1]-plates.mace.pivot[1]*plates.mace.cell)<.002)
      assert.ok(Math.abs(print.bounds.max.y-a.anchors.tip[1])<.006)
    }
    for(const p of a.parts)for(const g of p.glyphs){
      const pos=new Vector3().setFromMatrixPosition(glyphMesh.placement(p,g).matrix)
      assert.ok(pos.distanceTo(new Vector3(...p.pivot).add(new Vector3(...g.position)))<1e-6)
    }
    for(const t of [0,.125,.25,.66,.9,1]){
      glyphMesh.previewPose(print.pivot,a,t)
      assert.ok(print.model.localToWorld(socket.clone()).length()<1e-6)
      assert.ok(Math.abs(print.model.localToWorld(head.clone()).length()-head.distanceTo(socket))<1e-6)
      if(t===.125)assert.ok(print.model.localToWorld(head.clone()).distanceTo(head)>.01)
    }
  }
  print.dispose()
})

test('material courses fit the atlas and retain gaps between clusters',async()=>{
  const {columns,courseHeight,courses}=await import('../src/worldGlyphs.ts')
  assert.equal(courses.length,6)
  assert.equal(new Set(courses.flat()).size,courses.length*courseHeight)
  for(const bank of courses){
    assert.equal(bank.length,courseHeight)
    for(const row of bank){
      assert.ok(row.length<=columns,row)
      assert.match(row,/^[ -~]+$/)
      assert.ok(row.includes(' ')&&row.trim().length>0)
    }
  }
})
test('helmet marks clear six pixels at 720p and masonry selects fitted strips',async()=>{
  const {relief}=await import('../src/architecture.ts')
  for(const [id,mark] of [['player','crown'],['warden','watch']]){
    const region=forging.forms[id].find(r=>r.pattern===mark)
    const p=plates[id],motif=forging.patterns[mark]
    const span=axis=>{
      const a=region.outline.filter((_,i)=>i%2===axis)
      return (Math.max(...a)-Math.min(...a))*.01*p.cell*720/13.4
    }
    assert.ok(span(0)*p.rows[0].length*pitch/motif.cols>=6,id)
    assert.ok(span(1)*p.rows.length/motif.rows.length>=6,id)
  }
  const scene=new Scene()
  for(const [key,w,h,cut] of [['ashlar',.6,1.3,'pier'],['brick',1,2,'courses'],['walk',1.6,.2,'plank'],
    ['iron',1,.25,'band'],['lip',1.1,.2,'sill'],['lip',3.5,.2,'lip']]){
    const stamp=relief(scene,key,0,0,0,w,h)
    assert.equal(stamp.plate,'masonry-'+cut)
    assert.ok(forging.patterns[stamp.plate])
  }
})
test('engraving library is printable, directional and registered to closed material regions',()=>{
  for(const [id,p] of Object.entries(forging.patterns)){
    assert.equal(id,p.id)
    for(const row of p.rows){
      assert.match(row,/^[ -~]*$/)
      assert.equal(flip(flip(row)),row)
    }
  }
  assert.throws(()=>forging.pattern('bad-ink',['\u2588']))
  assert.throws(()=>forging.pattern('crown',['X']))
  for(const [id,model] of Object.entries(forging.forms)){
    assert.ok(plates[id],id)
    assert.ok(model.length)
    for(const part of surfaceMesh.compile(id)){
      assert.ok(part.material>=0&&(!part.name||forging.patterns[part.name]))
      const edges=new Map()
      for(let i=0;i<part.indices.length;i+=3){
        const t=part.indices.slice(i,i+3)
        for(let j=0;j<3;j++){
          const a=t[j],b=t[(j+1)%3]
          const key=[Math.min(a,b),Math.max(a,b)].join('-')
          edges.set(key,(edges.get(key)??0)+1)
          const v=part.vertices[a]
          assert.ok(v.every(Number.isFinite),id)
          assert.ok(v.slice(6).every(n=>n>=-1e-6&&n<=1.000001),id)
        }
      }
      for(const count of edges.values())assert.equal(count,2,id)
      assert.ok(new Set(part.vertices.map(v=>v[2])).size>=3)
    }
  }
})
test('all fighters, bosses, speakers and worn equipment have solid profiles at rest',async()=>{
  const {PersonRig}=await import('../src/personRig.ts')
  const roster=await import('../src/people.ts')
  const {bosses}=await import('../src/bosses.ts')
  function covered(r){
    r.root.traverseVisible(s=>{if(s instanceof Stamp)assert.ok(forging.forms[s.plate],s.plate)})
  }
  for(const name of Object.keys(roster.people))covered(new PersonRig(name))
  for(const type of ['player','warden','duelist','armiger','bow','hook','lamp','spear']){
    const r=new Rig(type)
    r.pose({...fixedPose,shield:type==='warden'?'intact':undefined})
    covered(r)
  }
  for(const [id,boss] of Object.entries(bosses)){
    const r=new Rig(boss.type,boss.faction,true,false,id)
    r.pose(fixedPose);covered(r)
  }
})
test('world drops, held models and preview outlines share each named fitting',async()=>{
  const {lootModel}=await import('../src/loot.ts')
  const gear=await import('../src/kit.ts')
  const r=new Rig('player')
  for(const id of [...gear.weaponIds,...gear.shieldIds,...Object.keys(gear.fittings),...Object.keys(gear.forged)]){
    const weapon=gear.weapon(id)
    r.pose({...fixedPose,wield:weapon,carried:gear.shield(id),equipped:weapon?id:null,guardId:weapon?null:id})
    assert.equal(weapon?r.heldPlate():r.shield.plate,id)
    assert.equal(lootModel({id,area:1,x:2,y:1}).plate,id)
    const svg=prints.icon(id)
    for(const r of forging.forms[id])assert.ok(svg.includes(r.outline.join(' ')))
    assert.ok(!svg.includes('undefined'))
  }
  assert.notEqual(prints.icon('sword:march'),prints.icon('sword:vault'))
})
test('authoritative damage exposes the underlayer, bare head and backup knife',()=>{
  const r=new Rig('warden'),p=new Rig('spear')
  for(const [condition,shield,head,tool] of [
    ['intact','heater','warden','spear'],['damaged','crack','dent-warden','split'],['broken','shard','bare','knife']]){
    r.pose({...fixedPose,helmet:condition,shield:condition})
    p.pose({...fixedPose,spear:condition})
    assert.deepEqual([r.shield.plate,r.head.plate,p.heldPlate()],[shield,head,tool])
    for(const id of [shield,head,tool])assert.ok(forging.forms[id])
  }
  assert.equal(p.secondGrip.visible,false)
})
test('wear stays local and bounded, dries in shelter, pauses and clears at reset',()=>{
  const r=new Rig('player')
  const mark=r.chest.wear
  for(let i=0;i<100;i++){
    r.pose({...fixedPose,dt:1/60,rain:1})
    r.impact(.1,1.37,'chest',.87)
  }
  assert.ok(r.head.wet>.93&&r.head.wet<=1)
  assert.equal(mark,r.chest.wear)
  assert.equal(r.head.wear.flash,0)
  const snapshot={...mark},wet=r.head.wet
  r.pose({...fixedPose,dt:0})
  assert.deepEqual({...mark},snapshot)
  assert.equal(r.head.wet,wet)
  for(let i=0;i<480;i++)r.pose({...fixedPose,dt:1/60})
  assert.ok(r.head.wet<.05&&mark.age>6)
  r.resetAppearance()
  assert.equal(mark.flash,0)
  assert.equal(r.head.wet,0)
})
test('wet and struck poses preserve attack timing and grip under dash release',()=>{
  for(const family of ['hammer','sword','spear','mace']){
    const r=new Rig('player'),a=attack('charge',family),m=timeline.stats(a)
    a.dashRelease=true
    for(let i=-3;i<=Math.ceil(m.active*120)+1;i++){
      a.time=m.wind+i/120
      const snapshot={...a,hit:new Set(a.hit)}
      r.impact(.1,1.28,'chest',1)
      r.pose({...fixedPose,action:a,dodge:i<5?1:0,rain:1,wield:family})
      assert.deepEqual(a,snapshot)
      assert.equal(phase(a),i<0?'windup':i/120<m.active?'active':'recovery')
      assert.equal(r.weapon.visible,true)
    }
  }
})

test('the imprint follows its source, respects stopped time and expires without clearing the scratch',()=>{
  const r=new Rig('warden')
  r.pose({...fixedPose,shield:'intact'})
  r.impact(.5,1.36,'shield',1)
  r.pose({...fixedPose,shield:'intact',dt:0})
  const start=r.chest.pulse.clone()
  assert.ok(start.z>0)
  r.root.position.x+=.3
  r.pose({...fixedPose,shield:'intact',dt:0})
  assert.ok(Math.abs(r.chest.pulse.x-start.x-.3)<.001)
  assert.equal(r.chest.pulse.z,start.z)
  for(let i=0;i<24;i++)r.pose({...fixedPose,shield:'intact'})
  assert.equal(r.chest.pulse.z,0)
  assert.ok(r.shield.wear.age<1)
  r.resetAppearance()
  assert.equal(r.shield.wear.flash,0)
})
test('teleport clears live contact particles and close combat movement keeps them',()=>{
  const events=new Impressions(new Scene()),b=new Milos(3,0).b
  events.track(b)
  events.emit('charged',4,1,1)
  b.x+=.4
  assert.equal(events.track(b),false)
  assert.ok(events.pool[0].stamp.visible)
  b.y-=10
  assert.equal(events.track(b),true)
  assert.ok(events.pool.every(s=>!s.stamp.visible))
  events.dispose()
})

function archiveWalk(t,save={...fresh(),area:2,anchor:"roof",folios:[0,1]}){
  const {world:w}=district(2,save)
  t.after(()=>w.dispose())
  const p=w.player, b=p.b
  const go=(keys,n=1)=>drive(p,w.solids,w.traversal,keys,n)
  function run(x) {
    const sign=x>b.x?1:-1
    for(let i=0;i<600&&(x-b.x)*sign>0;i++)go([sign===1?'right':'left'])
    assert.ok(Math.abs(x-b.x)<.18,'walking to '+x+' at '+JSON.stringify(b))
  }
  function use(id){
    assert.equal(w.target()?.id,id,JSON.stringify(b))
    w.use(w.target())
  }
  function enter(){
    run(5)
    go(['right','jump'],27)
    assert.equal(p.traversal.kind,'vault')
    run(11.25)
    go(['right','slide'],19)
    assert.equal(p.traversal.kind,'slide')
    run(29)
    use('archivist')
    run(32.5)
    go(['right','jump'],68)
    run(41.9)
    go([],60)
    use('charter')
  }
  return {w,b,p,go,run,use,enter}
}

test('cloister west road through lower stacks, stairs, testimony and postern to cistern road',t=>{
  const {w,go,run,use,enter,b}=archiveWalk(t)
  enter()
  run(49)
  use('shutters')
  assert.ok(decode(JSON.stringify(w.progress)).flags.includes('2:seal-light'))
  run(60)
  use('hand')
  run(74)
  use('lampSeal')
  assert.ok(w.has('archive-open'))
  run(80)
  w.prepareRoom()
  assert.equal(w.checkpointId,'archive')
  for(const x of [80.5,85.5,90.5]){
    run(x)
    go(['right','jump'],70)
  }
  run(99)
  assert.ok(Math.abs(b.y-4.7)<.01)
  use('folio')
  run(102.5)
  use('enaArchive')
  run(107.3)
  use('shortcut')
  run(113.5)
  use('transfer')
  run(133)
  let road
  w.events.transition=(...args)=>road=args
  use('next')
  assert.deepEqual(road,[3,'west'])
  const restored=decode(JSON.stringify(w.progress))
  assert.ok(restored.witnessed.includes('2:transfer'))
  assert.ok(restored.flags.includes('2:archive-postern'))
  assert.equal(restored.folios.filter(i=>i===2).length,1)
})

test('archive chain transfer, cut bindings, folding walk, hoist gap and shelf approach',t=>{
  const {w,b,p,go,run,use,enter}=archiveWalk(t)
  enter()
  run(44.32)
  w.use()
  assert.equal(p.traversal.chain?.id,'register')
  go(['up'],180)
  go(['right','jump'])
  run(49.45)
  w.use()
  assert.equal(p.traversal.chain?.id,'bindery',JSON.stringify(b))
  go(['up'],140)
  go(['right','jump'])
  run(53)
  go([],130)
  use('binding')
  run(55.87)
  use('walk')
  run(71)
  use('boneGallery')
  run(74.8)
  go(['right','jump'])
  run(79.75)
  go([],85)
  w.prepareRoom()
  assert.equal(w.checkpointId,'archive')
  run(80.89)
  go(['right','jump'],76)
  run(90)
  use('shelf')
  run(92.48)
  go(['right','jump'],120)
  assert.ok(b.x<96)
  const saved=decode(JSON.stringify(w.progress))
  assert.ok(saved.flags.includes('2:catalogue-walk'))
  assert.ok(saved.witnessed.includes('2:binding'))
})

test('archive hoist round trip from wayshrine, wrong sequence and older solved saves',t=>{
  const save={...fresh(),area:2,folios:[0,1],anchor:'archive',flags:['2:seal-light']}
  const {w,run,use,b}=archiveWalk(t,save)
  run(77.55)
  use('bookWinch')
  for(let i=0;i<210;i++)w.moveMechanisms(1/120)
  assert.ok(Math.abs(b.y-5.9)<.01,JSON.stringify(b))
  use('bookReturn')
  for(let i=0;i<210;i++)w.moveMechanisms(1/120)
  assert.ok(Math.abs(b.y+2)<.01)
  run(60)
  use('hand')
  const again=archiveWalk(t,decode(JSON.stringify(save)))
  assert.ok(again.w.has('puzzle:hand'))
  assert.ok(!again.w.has('books-up'))
  again.run(74)
  again.use('lampSeal')
  assert.ok(again.w.has('archive-open'))
  use('hand')
  assert.equal(w.has('puzzle:shutters'),false)
  assert.ok(!decode(JSON.stringify(save)).flags.some(k=>k.startsWith('2:seal-')))
  const old=archiveWalk(t,decode(JSON.stringify({...save,flags:['2:archive-open']})))
  assert.ok(!old.w.solids.includes(old.w.map.gates[0].solid))
})

test('old cloister drops move to supporting floors once, keeping their identities',t=>{
  const save={...fresh(),area:2,folios:[0,1],anchor:'garth'}
  save.kit.ground.push({id:'hammer:archive',area:2,x:47,y:3.2},{id:'sword',area:2,x:89,y:8.9})
  const result=decode(JSON.stringify(save))
  assert.deepEqual(result.kit.ground.map(({id,y})=>[id,y]),[['hammer:archive',-2],['sword',8.65]])
  assert.deepEqual(decode(JSON.stringify(result)).kit,result.kit)
  const {w}=archiveWalk(t,result)
  w.syncLoot()
  assert.equal(w.fixtures.filter(({data})=>data.id==='hammer:archive').length,1)
  assert.equal(w.player.b.y,.4)
})

test('westbound via raised book cradle, opened walk and roof road after loading',t=>{
  const saved=decode(JSON.stringify({...fresh(),area:2,anchor:'east',folios:[0,1,2],flags:['2:archive-open','2:catalogue-walk']}))
  const {w,b,go,run,use}=archiveWalk(t,saved)
  run(111)
  use('posternReturn')
  run(80)
  go([],90)
  run(77.55)
  use('bookWinch')
  for(let i=0;i<210;i++)w.moveMechanisms(1/120)
  run(54.15)
  assert.equal(w.room().id,'bindery')
  use('binding')
  run(42)
  go([],85)
  go(['left','jump'],67)
  run(29)
  run(23.5)
  go(['left','jump'],68)
  run(14.38)
  go(['left','slide'],59)
  run(8.1)
  go(['left','jump'],65)
  run(.6)
  assert.equal(w.target()?.id,'back',JSON.stringify(b))
})

test('reading stair admits a short jump into a mantle and a clear landing',t=>{
  const {w,p,go,run,b}=archiveWalk(t,{...fresh(),area:2,anchor:'archive',folios:[0,1]})
  run(80.72)
  go(['right','jump'])
  let caught=false
  for(let i=0;i<87;i++){
    go(['right'])
    caught ||= p.traversal.kind==='mantle'
  }
  assert.ok(caught,JSON.stringify(b))
  assert.ok(b.x>82&&b.grounded&&Math.abs(b.y-.4)<.01)
  assert.equal(w.room().id,'cradle')
})

const {annotate}=await import('../src/save.ts')
const expedition=await import('../src/kit.ts')
test('manual map marks survive only on known rooms, toggle and migrate',()=>{
  const p={...fresh(),area:2,folios:[0,1],rooms:['2:stacks']}
  assert.ok(!annotate(p,'2:reading','danger'))
  assert.ok(annotate(p,'2:stacks','danger'))
  assert.ok(annotate(p,'2:stacks','item'))
  const q=decode(JSON.stringify(p))
  assert.deepEqual(q.annotations['2:stacks'],['danger','item'])
  annotate(q,'2:stacks','danger')
  assert.deepEqual(q.annotations['2:stacks'],['item'])
  q.annotations['2:reading']=['path']
  q.annotations['2:stacks'].push('unknown','item')
  assert.deepEqual(decode(JSON.stringify(q)).annotations,{'2:stacks':['item']})
  delete q.annotations
  assert.deepEqual(decode(JSON.stringify(q)).annotations,{})
})

test('three working guards perceive their floor before a high or low bypass, then abandon work',()=>{
  for(const [i,duty,rise] of [[1,'toll',3.05],[2,'brace',2.65],[5,'winch',-6.2]]){
    const spawn=areas[i].enemies.find(s=>s.duty===duty)
    const e=new Enemy(spawn,areas[i].faction)
    const p=new Milos(spawn.x-2,spawn.y+rise)
    for(let j=0;j<147;j++)enemyTick(e,p,areas[i].floors)
    assert.equal(e.state,'patrol',duty)
    assert.ok(e.working,duty)
    Object.assign(p.b,{x:e.b.x-1.64,y:spawn.y})
    enemyTick(e,p,areas[i].floors)
    assert.equal(e.state,'alert',duty)
    assert.ok(!e.working)
  }
})

test('toll grille waits for a body, closes once, can be crossed by chain and stays pinned',t=>{
  const save={...fresh(),area:1,folios:[0],anchor:'quay'}
  const {world:w}=district(1,save)
  t.after(()=>w.dispose())
  const p=w.player,b=p.b,gate=w.map.gates.find(g=>g.id==='quay-latch').solid
  const tick=n=>{for(let i=0;i<n;i++)w.moveMechanisms(1/120)}
  const go=(keys,n=1)=>drive(p,w.solids,w.traversal,keys,n)
  const run=x=>{for(let i=0;i<420&&b.x<x;i++)go(['right']);assert.ok(b.x>=x,JSON.stringify(b))}
  assert.ok(!w.solids.includes(gate))
  run(16.2);tick(5)
  run(24.7);tick(365)
  assert.ok(!w.has('quay-fell'))
  go(['left'],84);tick(295)
  assert.ok(w.solids.includes(gate))
  const other=district(1,decode(JSON.stringify(save))).world
  t.after(()=>other.dispose())
  assert.ok(other.solids.includes(gate))
  run(21.9)
  w.use()
  assert.equal(p.traversal.chain?.id,'quay-return')
  go(['up'],170);go(['right','jump']);run(25.72);go([],108)
  assert.equal(w.target()?.id,'quayBack')
  w.use(w.target());tick(325)
  assert.ok(!w.solids.includes(gate))
  const loaded=district(1,decode(JSON.stringify(save))).world
  t.after(()=>loaded.dispose())
  assert.ok(!loaded.solids.includes(gate))
  assert.equal(save.flags.filter(id=>id==='1:quay-fell').length,1)
})

test('a strong windup punish bypasses poise only inside the shown opening',()=>{
  for(const [type,kind] of [['bow','bolt'],['lamp','censer'],['armiger','slam']]){
    for(const [fraction,move,cut] of [[.27,'heavy',false],[.28,'heavy',true],[.83,'heavy',true],[.84,'heavy',false],[.51,'light',false],[1,'heavy',false]]){
      const foe=bout(type,7)
      foe.current=attack(kind);foe.current.time=moves[kind].wind*fraction
      foe.poise=2
      const hit=foe.receive(move,6,false,1)
      assert.equal(!!hit.interrupted,cut,kind+' '+fraction)
      assert.equal(!foe.current,cut)
      if(cut)assert.equal(foe.timer,.92)
    }
  }
  const boss=bout('armiger',7,0,{boss:'weight'})
  boss.bossActive=true;boss.current=attack('slam');boss.current.time=.4
  assert.ok(!boss.receive('heavy',5,false,1).interrupted)
  assert.ok(boss.current)
})

test('marked oak changes collision once on slam, only a missed blow sticks and the floor remains',t=>{
  const {w,b}=archiveWalk(t)
  const e=w.enemies.find(e=>e.spawn.duty==='brace')
  const bay=w.map.bridges.find(s=>s.flag==='!stack-fallen').solid
  const steps=w.map.bridges.find(s=>s.flag==='stack-fallen').solid
  let sounds=0
  w.events.cue=(name,pt)=>{if(name==='break'&&pt?.y===.4)sounds++}
  function slam(x,y){
    Object.assign(e.b,{x,px:x,y:-2,grounded:true})
    e.facing=-1;e.current=attack('slam');e.current.time=moves.slam.wind-.001
    Object.assign(b,{x:x-1.7,y,grounded:y===-2})
    for(let j=0;j<18;j++)w.advanceEnemies(1/120,()=>true)
    return e.current
  }
  assert.ok(w.solids.includes(bay))
  assert.ok(!slam(63,1)?.embedded)
  assert.ok(w.solids.includes(bay))
  expedition.place(w.progress.kit,{id:'sword:oak',area:2,x:68.1,y:.65})
  const missed=slam(66.5,1)
  assert.equal(w.progress.kit.ground.find(g=>g.id==='sword:oak').y,-2)
  assert.ok(missed.embedded)
  assert.equal(timeline.stats(missed).recover,moves.slam.recover+.52)
  assert.ok(!w.solids.includes(bay)&&w.solids.includes(steps))
  b.x=43
  for(let j=0;j<236;j++)w.advanceEnemies(1/120,()=>true)
  assert.notEqual(e.current,missed)
  const landed=slam(66.5,-2)
  assert.ok(landed.connected&&!landed.embedded)
  assert.equal(sounds,1)
  assert.equal(w.player.health,3)
  const loaded=archiveWalk(t,decode(JSON.stringify(w.progress)))
  assert.equal(loaded.w.progress.kit.ground.find(g=>g.id==='sword:oak').y,-2)
  assert.ok(loaded.w.solids.includes(steps)&&!loaded.w.solids.includes(bay))
  assert.ok(loaded.w.solids.some(s=>s.x<64&&s.x+s.w>69&&s.y+s.h===-2))
})

test('double cuts expose one real heater even when the bag is full',t=>{
  const {world:w,save}=district(1,{...fresh(),area:1,folios:[0],anchor:'quay'})
  t.after(()=>w.dispose())
  const kit=save.kit
  for(let i=0;i<12;i++)expedition.acquire(kit,'sword:packed-'+i)
  const pocket=w.map.fixtures.find(f=>f.id==='saltPocket')
  w.use(pocket);w.use(pocket)
  assert.equal(kit.ground.filter(i=>i.id==='heater:gate').length,1)
  assert.ok(!expedition.collect(kit,'heater:gate'))
  assert.ok(expedition.collect(kit,'heater:gate','sword:packed-0'))
  const loaded=district(1,decode(JSON.stringify(save))).world
  t.after(()=>loaded.dispose())
  loaded.use(pocket)
  assert.ok(loaded.player.kit.owned.includes('heater:gate'))
  assert.equal(loaded.player.kit.ground.filter(i=>i.id==='heater:gate').length,0)
  assert.ok(loaded.player.kit.ground.some(i=>i.id==='sword:packed-0'))
})

test('gate feet, set point and Watch return apply conditional traits only to the matching instance',t=>{
  for(const [vx,grounded,cost] of [[0,true,.72],[1,true,1.08],[0,false,1.08]]){
    const p=new Milos(3,0)
    p.kit.shield='heater:gate'
    Object.assign(p.b,{vx,grounded});p.guarding=true;p.facing=1
    assert.equal(p.defend('slash',5),'block')
    assert.ok(Math.abs(p.posture-cost*1.25)<.001)
  }
  const a=attack('follow','spear'), base=timeline.stats(a)
  a.piece='spear:river'
  assert.equal(timeline.stats(a).reach,base.reach)
  a.technique='spear'
  assert.equal(timeline.stats(a).reach,4.2)
  assert.ok(comparison.traits(a.piece).includes('Set point'))
  const {w,p}=archiveWalk(t)
  const e=w.enemies[0]
  Object.assign(p.b,{x:e.b.x-1.33,y:-2})
  p.facing=1;p.posture=2
  const blow=attack('follow','mace')
  blow.piece='mace:vesper';blow.technique='mace';blow.time=timeline.stats(blow).wind
  w.attackEnemies(blow);w.attackEnemies(blow)
  assert.equal(p.posture,1)
  assert.equal(blow.hit.size,1)
})

test('optional runs use actual chain launches, allow immediate retry and pay once on landing',t=>{
  for(const [index,sign,first,second,goal,up] of [[2,'charter',44.32,49.45,53,140],[5,'school',22.55,28,32.6,65]]){
    const progress=index===2?{...fresh(),area:2,anchor:'garth',folios:[0,1]}:{...siege(),anchor:'approach'}
    const {world:w,dialogue}=district(index,progress)
    t.after(()=>w.dispose())
    const p=w.player,b=p.b
    const go=(keys,n=1)=>{for(let i=0;i<n;i++){
      const control={down:k=>keys.includes(k),take:k=>i===0&&keys.includes(k)}
      p.update(1/120,control,w.solids,()=>{},undefined,w.traversal)
      w.prepareRoom()
    }}
    function run(x){
      for(let i=0;i<440&&b.x<x;i++)go(['right'])
      assert.ok(Math.abs(b.x-x)<.1,JSON.stringify(b))
    }
    run(index===2?41.4:17.6)
    go([],58)
    assert.equal(w.target()?.id,sign)
    w.use(w.target())
    assert.equal(w.crossing,undefined)
    dialogue.options.find(option=>option.label.startsWith('Start')).select()
    const flag=w.crossing.run.flag
    if(index===5){
      run(19.1)
      assert.equal(w.target()?.id,'cradleFoot')
      w.use(w.target())
      for(let i=0;i<170;i++)w.moveMechanisms(1/120)
    }
    run(first)
    assert.equal(w.target(),undefined)
    w.use()
    assert.equal(w.crossing.leg,'first')
    go(['up'],68)
    w.use()
    go([],122)
    assert.equal(w.crossing.leg,'retry')
    assert.ok(!w.has(flag))
    const retry=district(index,decode(JSON.stringify(progress))).world
    assert.equal(retry.crossing,undefined)
    retry.dispose()
    w.use()
    go(['up'],190)
    go(['right','jump']);run(second);w.use()
    assert.equal(w.crossing.leg,'second')
    go(['up'],up)
    go(['right','jump']);run(goal);go([],125)
    assert.equal(w.crossing,undefined)
    assert.ok(w.has(flag))
    const loaded=district(index,decode(JSON.stringify(progress))).world
    t.after(()=>loaded.dispose())
    assert.ok(loaded.has(flag))
    assert.equal(loaded.player.kit.ground.filter(d=>d.id==='mace:vesper').length,index===5?1:0)
    assert.equal(progress.flags.filter(k=>k===index+':'+flag).length,1)
  }
})

test('shelter milestones survive rest without healing or consuming the archivist',t=>{
  const {w,p}=archiveWalk(t)
  const use=id=>w.use(w.map.fixtures.find(f=>f.id===id))
  p.health=2;p.kit.charges=0
  use('garthFire');use('garthRest');use('garthRest')
  assert.equal(p.health,2);assert.equal(p.kit.charges,0)
  assert.ok(w.has('garth-fire'))
  assert.ok(w.mayTalk(w.map.fixtures.find(f=>f.id==='archivist')))
  const saved=decode(JSON.stringify(w.progress))
  assert.ok(saved.flags.includes('2:garth-fire'))
  assert.equal(saved.witnessed.filter(id=>id==='2:garthRest').length,1)
})

test('pulley bell draws the watch through the lift ride but a close threat breaks the search', t=>{
  const {world:w}=district(5)
  t.after(()=>w.dispose())
  const e=w.enemies.find(e=>e.spawn.duty==='winch')
  w.player.b.x=14.7
  assert.equal(w.nearbyChain()?.id,'ossuary')
  assert.equal(w.target(),undefined)
  w.player.b.x=16.05
  assert.equal(w.target()?.id,'watchBell')
  w.use(w.target())
  assert.equal(e.state,'investigate')
  Object.assign(w.player.b,{x:19.1,y:6.2})
  for(let i=0;i<210;i++)enemyTick(e,w.player,w.solids)
  assert.equal(e.state,'searching')
  assert.ok(e.b.x>22.6)
  w.player.b.x=e.b.x-1.95
  enemyTick(e,w.player,w.solids)
  assert.equal(e.state,'alert')
})

test('the two hammer warnings sound once across revisits and stay quiet after victory',t=>{
  for(const [index,x,flag,sound] of [[1,43,'sluice-echo','slam'],[5,52,'weight-echo','tower-chain']]){
    const save={...fresh(),area:index,folios:Array.from({length:index},(_,i)=>i),anchor:areas[index].checkpoints[0].id}
    let count=0
    function cross(progress){
      const {world:w}=district(index,progress)
      t.after(()=>w.dispose())
      w.events.cue=name=>{if(name===sound)count++}
      w.player.b.x=x
      w.prepareRoom()
      w.prepareRoom()
    }
    cross(save)
    assert.equal(count,1)
    assert.ok(save.flags.includes(index+':'+flag))
    cross(decode(JSON.stringify(save)))
    cross({...save,flags:[index+':captain-4']})
    assert.equal(count,1)
  }
})

test('the release pin opens a climbable three-jump return from the stacks aisle',t=>{
  const {enter,run,use,go,b,w}=archiveWalk(t)
  enter()
  run(62.1)
  go([],55)
  use('stackPin')
  assert.ok(w.has('stack-fallen'))
  go(['jump'],110)
  assert.ok(Math.abs(b.y-.65)<.01 && b.grounded,JSON.stringify(b))
  run(66.35)
  go(['right','jump'],31)
  go([],90)
  assert.ok(Math.abs(b.y-3.25)<.01 && b.grounded,JSON.stringify(b))
  go(['jump'],110)
  assert.ok(Math.abs(b.y-5.9)<.01 && b.grounded,JSON.stringify(b))
  run(70.6)
  use('boneGallery')
})

test('pre-expansion shrine IDs still resolve to solid ground in expanded districts',()=>{
  for(const area of [1,3,4])for(const cp of areas[area].checkpoints){
    for(const version of [1,2,3]){
      const progress=decode(JSON.stringify({...fresh(),version,area,anchor:cp.id,
        flags:cp.needs?[area+':'+cp.needs]:[],
        folios:Array.from({length:area},(_,i)=>i)}))
      assert.equal(progress.area,area)
      assert.equal(progress.anchor,cp.id)
    }
    const floors=areas[area].floors
    assert.ok(floors.some(s=>!s.oneWay && cp.x>=s.x && cp.x<=s.x+s.w &&
      Math.abs(cp.y-s.y-s.h)<.001),cp.id)
    assert.ok(!floors.some(s=>!s.oneWay && cp.x+.47>s.x && cp.x-.47<s.x+s.w &&
      cp.y+.01<s.y+s.h && cp.y+2.21>s.y),cp.id)
  }
})

// Drive the unchanged player controller at simulation frequency. Patrols
// remain in the world but are not stepped during these route checks.
function survey(t,index,anchor) {
  const save=decode(JSON.stringify({...fresh(),area:index,anchor,folios:Array.from({length:index},(_,i)=>i)}))
  const {world:w}=district(index,save)
  t.after(()=>w.dispose())
  const b=w.player.b
  const go=(keys=[],n=1)=>drive(w.player,w.solids,w.traversal,keys,n)
  function walk(x) {
    const sign=Math.sign(x-b.x)
    for(let i=0;i<360 && (x-b.x)*sign>0;i++)go([sign>0?'right':'left'])
    go([],80)
    // Airborne momentum carries past the mark. Walk back after landing.
    if(Math.abs(x-b.x)>.65){
      const back=Math.sign(x-b.x)
      for(let i=0;i<60 && (x-b.x)*back>0;i++)go([back>0?'right':'left'])
      go([],30)
    }
    assert.ok(Math.abs(x-b.x)<.65,JSON.stringify(b))
  }
  function rise(y) {
    go(['jump'],120)
    assert.ok(b.grounded && Math.abs(b.y-y)<.01,JSON.stringify(b))
  }
  go([],2)
  assert.equal(w.checkpointId,anchor)
  return {w,b,walk,rise,go}
}

test('staging connects the yard checkpoint to the roof without releasing the court gate',t=>{
  const {w,walk,rise}=survey(t,4,'yard')
  walk(72)
  rise(-.55)
  rise(2.25)
  rise(5.1)
  assert.ok(w.solids.includes(w.map.gates[0].solid))
  assert.ok(!w.has('court-bridge'))
})

test('hardware fittings move with the switch, respond to focus and hold pose at zero dt',async()=>{
  const { controlModel, controlKind }=await import('../src/hardware.ts')
  const { Group }=await import('three')
  for(const [i,id,kind] of [[1,'quayClutch','lever'],[3,'relief','wheel'],[3,'drain','pull'],[2,'hand','seal'],[3,'safety','pin']]){
    const fixture=areas[i].fixtures.find(f=>f.id===id)
    assert.equal(controlKind(fixture),kind)
    const root=new Group(), pose=controlModel(root,fixture,()=>{})
    const handle=root.children.find(node=>node.isGroup)
    const face=handle.children.filter(node=>node instanceof Stamp).at(-1)
    const coords=()=>[handle.position.y,handle.position.z,handle.rotation.z]
    pose(0,false,0)
    const idle=face.intensity, initial=coords()
    pose(.05,false,1)
    assert.ok(face.intensity>idle,id)
    pose(0,true,0)
    assert.deepEqual(coords(),initial,id)
    pose(.05,true,0)
    assert.notDeepEqual(coords(),initial,id)
    assert.ok(face.intensity<idle,id)
  }
})

test('toll lever focus follows the real target and reload restores the thrown pose on first draw',t=>{
  // The save decoder admits quay flags only after collecting the first folio.
  const { world, save }=district(1,{...fresh(),area:1,anchor:areas[1].checkpoints[0].id,folios:[0]})
  t.after(()=>world.dispose())
  function draw(w,x,dt=0){
    Object.assign(w.player.b,{x,y:0})
    w.draw(0,dt,x,0,false,0,false,false,0)
    let handle
    w.scene.traverseVisible(node=>{
      if(node.plate==='masonry-grip'&&node.parent.parent.position.x===19.1)handle=node
    })
    return {light:handle.intensity,angle:handle.parent.rotation.z}
  }
  const idle=draw(world,16.65)
  const near=draw(world,17.68)
  assert.equal(world.target().id,'quayClutch')
  assert.ok(near.light>idle.light)
  world.use(world.target())
  const used=draw(world,17.68,1)
  assert.ok(used.light<idle.light && used.angle<0 && idle.angle>0)
  const {world:again}=district(1,decode(JSON.stringify(save)))
  t.after(()=>again.dispose())
  const restored=draw(again,17.68)
  assert.ok(Math.abs(restored.angle-used.angle)<.001)
  assert.equal(restored.light,used.light)
})

test('climbable chain sway stays bounded, pauses and leaves traversal anchors untouched',async()=>{
  const { climbingChain }=await import('../src/hardware.ts')
  const { Group }=await import('three')
  for(const source of [...shaftChains,...areas.flatMap(a=>a.chains??[])]){
    const chain=Object.freeze({...source}),root=new Group()
    const animate=climbingChain(root,chain,()=>{})
    const links=root.children.find(node=>node.isGroup)
    const length=links.position.y-chain.bottom-.44
    assert.equal(links.position.x,chain.x)
    let max=0
    for(let i=0;i<300;i++){
      animate(i/60,1/60,i>=30&&i<180,i>=60&&i<150,false)
      max=Math.max(max,Math.abs(Math.sin(links.rotation.z)*length))
    }
    assert.ok(max>0&&max<=.134,chain.id)
    const at=links.rotation.z
    animate(20,0,true,true,false)
    assert.equal(links.rotation.z,at)
  }
})

test('lower pressure landing, high vent and drain still accept the signed sequence',t=>{
  const {w,b,walk,rise,go}=survey(t,3,'pressure')
  function use(id){
    assert.equal(w.target()?.id,id,JSON.stringify(b))
    w.use(w.target())
  }
  walk(43)
  use('diagram')
  walk(44)
  rise(-7.5)
  rise(-4.7)
  walk(48)
  use('vent')
  walk(57)
  go([],70)
  use('relief')
  walk(65)
  go([],70)
  use('drain')
  assert.ok(w.has('pressure-off'))
  assert.ok(decode(JSON.stringify(w.progress)).flags.includes('3:pressure-off'))
})

test('mill step leads onto the wider west walk and down into the wheel pit',t=>{
  const {b,walk,go}=survey(t,1,'mill')
  walk(47)
  go(['right','jump'],57)
  walk(51)
  go([],90)
  assert.ok(Math.abs(b.y-.41)<.01,JSON.stringify(b))
  walk(55)
  go([],80)
  assert.ok(Math.abs(b.y+2.4)<.01,JSON.stringify(b))
})

test('loggia return, east tare landing and outfall lookout use real one-way decks',()=>{
  for(const [area,x,base,heights,room] of [
    [4,34.65,.15,[2.65,4.05,6.9],'house-loggia'],
    [1,101,5.1,[7.65],'hoist-loft'],
    [5,60.25,6,[8.65],'outer'],
  ]){
    const p=new Milos(x,base), floors=areas[area].floors
    const step=(keys,n)=>drive(p,floors,undefined,keys,n)
    step([],3)
    assert.ok(p.b.grounded)
    const jump=inputs(p,floors)
    for(const h of heights){
      if(area===4 && h===4.05) {
        jump(['left','jump'],28)
        jump(['jump'],92)
        assert.ok(p.b.x>32 && p.b.x<33.5,JSON.stringify(p.b))
      } else step(['jump'],120)
      assert.ok(p.b.grounded && Math.abs(p.b.y-h)<.01,JSON.stringify(p.b))
    }
    if(area===4){
      step(['down','jump'],85)
      assert.ok(p.b.grounded && Math.abs(p.b.y-4.05)<.01,JSON.stringify(p.b))
    }
    assert.equal(roomAt(area,p.b.x,p.b.y).id,room)
    step(['down','jump'],100)
    assert.ok(p.b.grounded&&Math.abs(p.b.y-base)<.01,JSON.stringify(p.b))
  }
})

