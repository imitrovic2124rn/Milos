import { runs, type Crossing } from './crossings'
import {icon} from './prints'
import { title, defense, pack, capacity, type Kit } from './kit'
import { fieldKit, type InventoryArgs } from './inventory'
import { bossIds, bosses, resolved } from './bosses'

import './style.css'
import { areas } from './campaign'
import { endings, folios, type Ending } from './chronicle'
import { keyFor, annotate, pins, type Pin, type Progress } from './save'
import { ActorHud, type EnemyBars } from './actorHud'
import { knows, nextStory } from './knowledge'
import { encounters, encounterIds, testimonyKey } from './encounters'
import { towerNotes, towerStage } from './towerState'
import { objective } from './objectives'
import { arenaCap, arenaRegistry, type TrainingSession } from './arena'
import { audioDefaults, type AudioMix } from './audio'

export type Mode = 'start' | 'playing' | 'pause' | 'dead' | 'complete' | 'journal' | 'read' | 'choice' | 'confirm' | 'arena' | 'inventory'
export interface Settings extends AudioMix { cell: number; brightness: number; glow: number; reducedFlashes: boolean; shake: boolean; enemyBars: EnemyBars; weather: boolean; particles: boolean; tutorialHints: boolean }
const defaults: Settings = { ...audioDefaults, cell: 5, brightness: 1.17, glow: .8, reducedFlashes: false, shake: true, enemyBars: 'contextual', weather: true, particles: true, tutorialHints: true }

function preferences(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem('vesper-settings') ?? '{}')
    const level = (key: Exclude<keyof AudioMix, 'mute'>) =>
      typeof saved[key] === 'number' ? Math.max(0, Math.min(1, saved[key])) : defaults[key]
    return {
      cell: typeof saved.cell === 'number' ? Math.max(3, Math.min(9, saved.cell)) : defaults.cell,
      brightness: typeof saved.brightness === 'number' ? Math.max(.7, Math.min(1.65, saved.brightness)) : defaults.brightness,
      glow: typeof saved.glow === 'number' ? Math.max(0, Math.min(1.25, saved.glow)) : defaults.glow,
      reducedFlashes: typeof saved.reducedFlashes === 'boolean' ? saved.reducedFlashes : defaults.reducedFlashes,
      shake: typeof saved.shake === 'boolean' ? saved.shake : defaults.shake,
      mute: typeof saved.mute === 'boolean' ? saved.mute : defaults.mute,
      masterVolume: level('masterVolume'), musicVolume: level('musicVolume'), ambienceVolume: level('ambienceVolume'),
      rainVolume: level('rainVolume'), effectsVolume: level('effectsVolume'),
      enemyBars: saved.enemyBars === 'always' || saved.enemyBars === 'off' ? saved.enemyBars : defaults.enemyBars,
      weather: typeof saved.weather === 'boolean' ? saved.weather : defaults.weather,
      particles: typeof saved.particles === 'boolean' ? saved.particles : defaults.particles,
      tutorialHints: typeof saved.tutorialHints === 'boolean' ? saved.tutorialHints : defaults.tutorialHints,
    }
  } catch { return { ...defaults } }
}

interface Actions {
  act: (name: string) => void
  pause: () => void
  journal: () => void
  changed: (settings: Settings) => void
}

export class Interface {
  settings = preferences()
  mode: Mode = 'start'
  private hud
  private panel
  readonly actors
  private prompt
  private hint
  private room
  private practiceHint
  private heading
  private note
  private actions
  private options
  private content
  private eyebrow
  private saveNote
  private kitLabel
  private mapNote

  constructor(parent: HTMLElement, actions: Actions) {
    parent.insertAdjacentHTML('beforeend', `
      <div class="frame" aria-hidden="true"></div>
      <section class="hud" hidden aria-label="Game status">
        <div class="hud-top"><div><div class="room"></div><div class="player-vitals"></div>
        <div class="posture" hidden role="meter" aria-label="Guard strain" aria-valuemin="0"><span>Guard strain</span><div class="posture-track"><i></i></div></div>
        <button class="kit-label" type="button" aria-label="Open equipment"></button><div class="practice-hint"></div></div><div class="hud-tools">
        <button class="quiet journal-toggle" type="button">Journal <span>Tab</span></button>
        <button class="quiet pause" type="button">Pause <span>Esc</span></button></div></div>
        <div class="hud-bottom"><div class="captain-vitals" hidden></div><div class="map-note" role="status" hidden>Map updated · Tab</div><div class="hint"></div><div class="prompt" aria-live="polite"></div></div>
        <div class="actor-labels"></div>
      </section>
      <section class="menu" aria-label="Game menu">
        <div class="menu-body">
          <div class="ornament" aria-hidden="true"><i></i><b>◇</b><i></i></div>
          <p class="eyebrow">The Chronicle of the Nine Rivers</p>
          <h1></h1><p class="note"></p>
          <div class="menu-content"></div><div class="menu-actions"></div>
          <details class="settings"><summary>Settings</summary>
            <label>ASCII cell size <input type="range" min="3" max="9" step="1" name="cell"></label>
            <label>Brightness <input type="range" min=".7" max="1.65" step=".05" name="brightness"></label>
            <label>Glow intensity <output class="glow-value" for="glow-strength"></output><input id="glow-strength" type="range" min="0" max="1.25" step=".05" name="glow"></label>
            <label>Reduced flashes <input type="checkbox" name="reducedFlashes"></label>
            <label>Screen shake <input type="checkbox" name="shake"></label>
            <fieldset><legend>Audio</legend>
              <label>Mute <input type="checkbox" name="mute"></label>
              <label>Master volume <input type="range" min="0" max="1" step=".05" name="masterVolume"></label>
              <label>Music volume <input type="range" min="0" max="1" step=".05" name="musicVolume"></label>
              <label>Ambience volume <input type="range" min="0" max="1" step=".05" name="ambienceVolume"></label>
              <label>Rain volume <input type="range" min="0" max="1" step=".05" name="rainVolume"></label>
              <label>Effects volume <input type="range" min="0" max="1" step=".05" name="effectsVolume"></label>
            </fieldset>
            <label>Tutorial hints <input type="checkbox" name="tutorialHints"></label>
            <button class="secondary" type="button" data-action="tutorial-reset">Reset tutorial hints</button>
            <p class="tutorial-reset-status" role="status" hidden>Tutorial milestones reset.</p>
            <label>Weather <input type="checkbox" name="weather"></label>
            <label>Decorative particles <input type="checkbox" name="particles"></label>
            <label>Enemy health bars <select name="enemyBars"><option value="contextual">Contextual</option><option value="always">Always visible</option><option value="off">Off</option></select></label>
            <button class="secondary" type="button" data-action="bug-report">Download bug report</button>
          </details>
        </div>
        <div class="menu-footer"><span>Veyr</span><span>Vesper Underwater</span></div>
      </section>
      <p class="save-note" hidden role="status"></p>
    `)
    const get = <T extends HTMLElement>(selector: string) => parent.querySelector<T>(selector)!
    this.hud = get('.hud')
    this.panel = get('.menu')
    this.actors = new ActorHud(this.hud)
    this.prompt = get('.prompt')
    this.hint = get('.hint')
    this.room = get('.room')
    this.kitLabel = get('.kit-label')
    this.kitLabel.addEventListener('click', () => actions.act('inventory'))
    this.practiceHint = get('.practice-hint')
    this.heading = get('h1')
    this.note = get('.note')
    this.eyebrow = get('.eyebrow')
    this.actions = get('.menu-actions')
    this.options = get<HTMLDetailsElement>('.settings')
    this.content = get('.menu-content')
    this.saveNote = get('.save-note')
    this.mapNote = get<HTMLElement>('.map-note')
    this.panel.addEventListener('click', e => {
      const name = (e.target as HTMLElement).closest('button')?.dataset.action
      if (name) actions.act(name)
    })
    get('.pause').addEventListener('click', actions.pause)
    get('.journal-toggle').addEventListener('click', actions.journal)
    const glowLabel = get<HTMLOutputElement>('.glow-value')
    const glowInput = get<HTMLInputElement>('#glow-strength')
    const showGlow = () => {
      const label = this.settings.glow === 0 ? 'Off' : Math.round(this.settings.glow * 100) + '%'
      glowLabel.value = label
      glowInput.setAttribute('aria-valuetext', label)
    }
    for (const [key, value] of Object.entries(this.settings)) {
      const input = this.options.querySelector<HTMLInputElement>(`[name="${key}"]`)
      if (!input) continue
      if (typeof value === 'boolean') input.checked = value
      else input.value = String(value)
      input.addEventListener('input', () => {
        Object.assign(this.settings, { [key]: typeof value === 'boolean' ? input.checked : typeof value === 'number' ? Number(input.value) : input.value })
        if (key === 'glow') showGlow()
        this.saveSettings()
        actions.changed(this.settings)
      })
    }
    showGlow()
  }

  mapChanged(visible: boolean) { this.mapNote.hidden = !visible }

  equipmentHud(kit: Kit, state: string) {
    const label = 'I · ' + title(kit.ready[kit.slot]!) + ' / ' + defense(kit).name +
      '   H ×' + kit.charges + (state ? ' · ' + state : kit.ready.every(Boolean) ? ' · R' : '')
    if (this.kitLabel.textContent !== label) this.kitLabel.textContent = label
  }

  inventory(practice:boolean,...args:InventoryArgs) {
    this.set('inventory')
    this.eyebrow.textContent=practice?'Training · Loaned equipment':'Miloš · Field equipment'
    this.heading.textContent='Arms & supplies'
    this.note.textContent='Hover or arrows to inspect · Click or Enter to pin · F favorite · Tab for actions · I close'
    const [player,,,,,ground]=args
    if(ground) this.note.textContent='Select owned gear to compare · The ground item stays here until you take it · I to leave'
    else if(practice && pack(player.kit).length===capacity)
      this.note.textContent='Drill · Click or Enter to pin · Hover or arrows to compare · Try Equipped, F favorite, Move and Ready · Close with I, then E to exchange'
    fieldKit(this.content,...args)
  }

  trainingHud(active: boolean) {
    this.hud.querySelector<HTMLButtonElement>('.journal-toggle')!.firstChild!.textContent = active ? 'Practice ' : 'Journal '
  }

  trainingSelection() {
    const query = <T extends HTMLElement>(name: string) => this.content.querySelector<T>(`[name="${name}"]`)
    const id = query<HTMLSelectElement>('sparring-type')?.value
    return id ? { id, count: Number(query<HTMLSelectElement>('sparring-count')?.value ?? 1),
      passive: query<HTMLInputElement>('sparring-passive')?.checked ?? false } : undefined
  }

  arena(session: TrainingSession, station: boolean, message = '') {
    this.set('arena')
    this.heading.textContent = 'Practice controls'
    this.eyebrow.textContent = 'Training Arena'
    this.note.textContent = message || (station ? `Choose sparring partners · ${session.roster.length} / ${arenaCap} places`
      : 'Sparring partners are placed from the station beside the barred ring.')
    if (session.boss) this.note.textContent = 'Solo drill · ' + bosses[session.boss].alias + '. Reset to retry or return to the course.'
    if (station && !session.boss) {
      const type = document.createElement('select')
      type.name = 'sparring-type'
      type.setAttribute('aria-label', 'Sparring archetype and role')
      type.append(...arenaRegistry.map(entry => new Option(`${entry.label} — ${entry.role}`, entry.id)))
      type.value = session.selection.id
      const count = document.createElement('select')
      count.name = 'sparring-count'
      count.setAttribute('aria-label', 'Number of enemies')
      for (let i = 1; i <= arenaCap; i++) count.add(new Option(String(i)))
      count.value = String(session.selection.count)
      const label = document.createElement('label')
      const passive = document.createElement('input')
      passive.type = 'checkbox'
      passive.name = 'sparring-passive'
      passive.checked = session.selection.passive
      label.append(passive, ' Passive partners')
      const choices = document.createElement('div')
      choices.className = 'sparring-options'
      choices.append(type, count, label)
      this.content.append(choices)
    }
    this.button('close-panel', 'Return').focus()
    this.button('inventory', 'Equipment · I')
    this.button('arena-wound', 'Practice healing · H')
    this.button('arena-pack','Reset loan kit')
    this.button('arena-loot','Inventory drill · Compare & exchange')
    this.button('tech-mace','Mace · Parry return')
    this.button('tech-sword','Sword · Evade & advance')
    this.button('tech-spear','Spear · Set point')
    this.button('tech-hammer','Hammer · Break guard')
    if (!session.boss) this.button('arena-switch', 'Practice switching · R')
    for (const id of bossIds) this.button('solo-' + id, 'Solo · ' + bosses[id].alias)
    if (session.boss) {
      this.button('arena-reset','Retry duel')
      this.button('arena-heal','Restore health & linen')
      this.button('arena-invulnerable',session.invulnerable ? 'Invulnerability on' : 'Invulnerability off')
      this.button('solo-end','Return to course')
      this.button('title','Leave training')
      return
    }
    if (station) this.button('arena-spawn', 'Add partners')
    if (station) this.button('arena-formation', 'Add shield and spear formation')
    this.button('arena-guided', session.guided ? 'Switch to free practice' : 'Start guided course')
    if (session.guided && session.task) {
      this.button('arena-skip', 'Skip exercise')
      this.button('arena-task', 'Retry exercise')
    }
    this.button('arena-instructor', session.cadence ? `Instructor · every ${session.cadence}s` : 'Instructor · off')
    this.button('arena-invulnerable', session.invulnerable ? 'Invulnerability · on' : 'Invulnerability · off')
    this.button('arena-heal', 'Restore health & linen')
    this.button('arena-reset', 'Reset yard and partners')
    this.button('arena-clear', 'Clear sparring ring')
    this.button('title', 'Leave training')
  }

  tutorialReset() { this.options.querySelector<HTMLElement>('.tutorial-reset-status')!.hidden = false }

  private saveSettings() {
    try { localStorage.setItem('vesper-settings', JSON.stringify(this.settings)) } catch { /* Settings remain available in memory. */ }
  }

  set(mode: Mode) {
    this.mode = mode
    this.panel.hidden = mode === 'playing'
    this.hud.hidden = mode !== 'playing'
    this.panel.dataset.mode = mode
    this.options.hidden = mode !== 'start' && mode !== 'pause'
    this.options.open = false
    this.options.querySelector<HTMLElement>('.tutorial-reset-status')!.hidden = true
    this.eyebrow.textContent = 'The Chronicle of the Nine Rivers'
    this.note.textContent = ''
    this.content.onkeydown=null
    this.content.replaceChildren()
    this.actions.replaceChildren()
  }

  private button(action: string, text: string) {
    const button = document.createElement('button')
    button.className = this.actions.children.length ? 'secondary' : 'primary'
    button.dataset.action = action
    button.textContent = text
    if(action.startsWith('tech-')){
      const fitting=document.createElement('span')
      fitting.className='drill-tool'
      fitting.innerHTML=icon(action.slice(5))
      button.prepend(fitting)
    }
    this.actions.append(button)
    return button
  }

  screen(mode: Mode, save: Progress | null, previous = false, training = false) {
    this.set(mode)
    if (mode === 'start') {
      this.heading.textContent = 'Vesper\nUnderwater'
      this.note.textContent = save
        ? areas[save.area].name + (save.ending ? ' · ' + endings[save.ending].title : ' · ' + save.folios.length + ' of six folios')
        : previous ? 'The saved Chronicle could not be read. Starting a new journey requires confirmation.'
        : 'Miloš returns to Veyr to recover the Chronicle and make a case for his fallen kingdom.'
      if (save) this.button('continue', 'Continue')
      this.button('new', 'New Game')
      this.button('training', 'Training Arena')
    } else if (mode === 'pause') {
      this.heading.textContent = 'Paused'
      this.button('resume', 'Resume').focus()
      this.button('inventory','Equipment · I')
      this.button('journal', training ? 'Practice controls' : 'Journal and map')
      this.button('title', training ? 'Leave training' : 'Return to title')
    } else if (mode === 'dead') {
      this.heading.textContent = 'Fallen'
      this.note.textContent = training ? 'Retry from the safe training point with your selected partners.'
        : 'Return to the checkpoint. The pages you recovered stay with you.'
      this.button('respawn', training ? 'Retry practice · E' : 'Return to checkpoint').focus()
      this.button('title', 'Return to title')
      this.button('bug-report', 'Download bug report')
    } else if (mode === 'complete' && save?.ending) {
      const ending = endings[save.ending]
      this.heading.textContent = ending.title
      this.note.textContent = ending.epilogue
      this.button('title', 'Return to title').focus()
      this.button('new', 'New Game')
    }
  }

  confirmNew(previous: boolean) {
    this.set('confirm')
    this.heading.textContent = 'Begin again?'
    this.note.textContent = previous ? 'Starting a new journey replaces the saved Chronicle and its progress.' : 'Miloš sets out from the broken bridge.'
    this.button('cancel', 'Back').focus()
    this.button('new-confirm', 'Start New Game')
  }

  read(title: string, text: string, reaction?: string, options: string[] = [], more = false) {
    this.set('read')
    this.heading.textContent = title
    this.note.textContent = text
    if (reaction) {
      const p = document.createElement('p')
      p.className = 'reaction'
      p.textContent = reaction
      this.content.append(p)
    }
    if (more) this.button('dialogue-next', 'Next · E').focus()
    const close = this.button('close-panel', 'Return')
    if (!more) close.focus()
    options.forEach((label, index) => this.button('dialogue-' + index, label))
  }

  choice(pending?: Ending) {
    this.set(pending ? 'confirm' : 'choice')
    this.heading.textContent = pending ? endings[pending].title : 'Who keeps the record?'
    this.note.textContent = pending ? endings[pending].confirm : 'The brake has caught. The people beneath the bell are safe for now.'
    if (pending) {
      this.button('choose-back', 'Back').focus()
      this.button('ending-' + pending, 'Confirm decision')
    } else {
      this.button('choose-open', endings.open.choice).focus()
      this.button('choose-restored', endings.restored.choice)
      this.button('close-panel', 'Decide later')
    }
  }

  journal(save: Progress, current: string, persist:()=>void, attempt?:Crossing, abandon?:()=>void) {
    this.set('journal')
    this.heading.textContent = 'The Chronicle'
    const goal = objective(save)
    this.eyebrow.textContent = 'Current objective'
    this.note.textContent = goal.text
    if (goal.leads.length) {
      const heading = document.createElement('h2')
      heading.textContent = 'Optional leads'
      const list = document.createElement('ul')
      for (const lead of goal.leads) { const li = document.createElement('li'); li.textContent = lead; list.append(li) }
      this.content.append(heading, list)
    }
    if(attempt&&abandon){
      const cancel=document.createElement('button')
      cancel.className='abandon'
      cancel.textContent='Abandon · '+attempt.run.title
      cancel.onclick=()=>{abandon();cancel.remove()}
      this.content.append(cancel)
    }
    const map = document.createElement('div')
    map.className = 'district-map'
    const bell = document.createElement('p')
    bell.textContent = towerNotes[towerStage(save)]
    map.append(bell)
    let currentMarks:HTMLDetailsElement | undefined
    for (const [i, area] of areas.entries()) {
      const discovered = area.rooms.filter(room => save.rooms.includes(keyFor(i, room.id)))
      if (!discovered.length && i !== save.area) continue
      const region = document.createElement('section')
      const heading = document.createElement('h2')
      heading.textContent = area.name + (save.area === i ? ' · Here' : '')
      region.append(heading)
      if (i > 0 && areas[i - 1].rooms.some(room => save.rooms.includes(keyFor(i - 1, room.id)))) {
        const road = document.createElement('p')
        road.textContent = 'Road from ' + areas[i - 1].name
        region.append(road)
      }
      const path = document.createElement('div')
      path.className = 'map-path'
      for (const room of discovered.filter(item => !item.gallery)) {
        const chip = document.createElement('span')
        chip.textContent = room.name
        chip.classList.toggle('here', current === room.id && i === save.area)
        path.append(chip)
      }
      region.append(path)
      if(discovered.length){
        const edit=document.createElement('details')
        const summary=document.createElement('summary')
        const local=i===save.area
        summary.textContent=local?'Mark a visited room · M':'Mark a visited room'
        if(local)currentMarks=edit
        // Keep Tab available for native controls while editing a mark.
        edit.onkeydown=event=>{ if(event.code==='Tab') event.stopPropagation() }
        const room=document.createElement('select')
        room.setAttribute('aria-label','Visited room')
        for(const r of discovered)room.add(new Option(r.name,keyFor(i,r.id),false,i===save.area&&current===r.id))
        const tools=document.createElement('div')
        tools.className='map-tools'
        const listing=document.createElement('div')
        const controls=new Map<Pin,HTMLButtonElement>()
        function refresh(){
          listing.replaceChildren()
          for(const r of discovered){
            const marks=save.annotations[keyFor(i,r.id)]
            if(!marks?.length)continue
            const row=document.createElement('p')
            row.textContent=r.name+' · '+marks.map(m=>pins[m]).join(' · ')
            listing.append(row)
          }
          for(const [type,button] of controls)
            button.setAttribute('aria-pressed',String(!!save.annotations[room.value]?.includes(type)))
        }
        for(const type of Object.keys(pins) as Pin[]){
          const button=document.createElement('button')
          button.textContent=pins[type]
          button.onclick=()=>{if(annotate(save,room.value,type)){refresh();persist()}}
          controls.set(type,button)
          tools.append(button)
        }
        room.onchange=refresh
        const note=document.createElement('p')
        note.textContent='Manual marks · Select again to erase. Item marks stay until erased.'
        edit.append(summary,room,tools,note)
        region.append(listing,edit)
        refresh()
      }
      const run=runs[i]
      if(run&&save.flags.includes(keyFor(i,run.flag))){
        const record=document.createElement('p')
        record.textContent=run.title+' · '+run.record
        region.append(record)
      }
      for (const room of discovered) {
        if (!room.gallery) continue
        const connection = document.createElement('p')
        connection.textContent = (room.id==='crypt'?'Lower route · ':'Upper route · ') + room.name + (current === room.id && i === save.area ? ' · Here' : '')
        region.append(connection)
      }
      const known = area.checkpoints.filter(cp => save.checkpoints.includes(keyFor(i, cp.id)))
      if (known.length) {
        const label = document.createElement('p')
        label.textContent = 'Wayshrines · ' + known.map(cp => cp.name).join(' / ')
        region.append(label)
      }
      const routes = new Set([...area.gates.map(gate => gate.id), ...(area.bridges ?? []).map(bridge => bridge.flag)])
      for (const route of routes) {
        if (!save.flags.includes(keyFor(i, route))) continue
        const fixture = area.fixtures.find(f => f.flag === route)
        const label = document.createElement('p')
        label.textContent = 'Opened · ' + (route==='stack-fallen'?'West return under the split bay':
          route==='quay-latch'?'Toll grille pinned up':route==='cradle-catch'?'Rigger’s crossing':
          i===5 && route==='captain-4'?'Counterweight Court':route === 'quay-gantry' ? 'upper freight walk' : route === 'inspection-walk' ? 'inspection catwalk' :
          fixture?.label.replace(/^(Raise|Hoist|Lift|Lower|Open|Release|Strike) (the )?/i, '') ?? route.replaceAll('-', ' '))
        region.append(label)
      }
      const evidence = area.fixtures.filter(f => f.clue && save.witnessed.includes(keyFor(i, f.id)))
      for (const f of evidence) {
        const clue = document.createElement('p')
        clue.textContent = f.clue!
        if (i === 2 && f.id === 'charter') {
          const held = save.flags.includes('2:archive-open') ? 3 : save.flags.includes('2:seal-hand') ? 2 : save.flags.includes('2:seal-light') ? 1 : 0
          clue.textContent += ' · ' + held + ' of 3 catches held'
        }
        region.append(clue)
      }
      for (const f of area.fixtures) {
        if (!save.witnessed.includes(keyFor(i, f.id))) continue
        const followup = nextStory(save, i, f.followups)
        if (!followup?.journal || followup.flag && !save.flags.includes(keyFor(i, followup.flag))) continue
        const line = document.createElement('p')
        line.textContent = followup.journal
        region.append(line)
      }
      for (const id of encounterIds) {
        const entry = encounters[id]
        if (entry.area !== i || !('journal' in entry) || !save.witnessed.includes(testimonyKey(id))) continue
        const line = document.createElement('p')
        line.textContent = entry.journal + (save.folios.includes(entry.corroboration.folio) ? ' ' + entry.corroboration.note : '')
        region.append(line)
      }
      for (const fixture of area.fixtures) for (const option of fixture.evidenceOptions ?? []) {
        if (!save.flags.includes(keyFor(i, option.flag))) continue
        const line = document.createElement('p')
        line.textContent = option.journal
        region.append(line)
      }
      if (i === 3 && save.flags.includes(keyFor(3, 'inspection-walk'))) {
        const line = document.createElement('p')
        line.textContent = 'Nera’s marked pin released the upper inspection walk over the cistern basin.'
        region.append(line)
      }
      if (i === 3 && save.flags.includes(keyFor(3, 'radan-holds')) && save.flags.includes(keyFor(3, 'cistern-hoist'))) {
        const line = document.createElement('p')
        line.textContent = 'Radan held the ratchet while Miloš released the cistern hoist.'
        region.append(line)
      }
      if (i === 1 && save.folios.includes(1)) {
        const mark = document.createElement('p')
        mark.textContent = save.flags.includes(keyFor(1, 'public-walk')) ?
          'The public overflow walk is raised.' : 'Debt roll · Look for the three-cut public overflow crank in the drained undercroft.'
        region.append(mark)
      }
      for (const f of area.fixtures) {
        if (!f.road || !knows(save, i, f.discovery)) continue
        const shortcut = document.createElement('p')
        shortcut.textContent = 'Dry stair · ' + (f.road.next ? 'Keeper’s chapel' : 'Veiled Cloister archive')
        region.append(shortcut)
      }
      map.append(region)
    }
    this.content.append(map)
    if(save.flags.includes('5:passage-set')) {
      const entry=document.createElement('p')
      entry.textContent=save.flags.includes('5:passage-open')?'Refugee passage · Families reached the drum shelter. A Salt League hook guard followed.':'Refugee passage · The stair remains secure. Families wait below for the flood brake.'
      this.content.append(entry)
    }
    for (const id of bossIds) if (resolved(save,id)) {
      const entry = document.createElement('p')
      entry.textContent = bosses[id].name + ' · ' + bosses[id].record
      this.content.append(entry)
    }
    for (const i of save.folios) {
      const leaf = document.createElement('details')
      const summary = document.createElement('summary')
      const desc = document.createElement('p')
      const body = document.createElement('p')
      const reaction = document.createElement('p')
      summary.textContent = folios[i].title
      desc.textContent = folios[i].summary
      desc.className = 'reaction'
      body.textContent = folios[i].text
      reaction.className = 'reaction'
      reaction.textContent = folios[i].reaction
      leaf.append(summary, desc, body, reaction)
      this.content.append(leaf)
    }
    const back=this.button('close-panel', 'Return')
    back.onkeydown=event=>{
      if(event.code!=='KeyM' || !currentMarks || event.altKey || event.ctrlKey || event.metaKey)return
      currentMarks.open=true
      currentMarks.querySelector('select')?.focus()
    }
    back.focus({ preventScroll: true })
    this.panel.scrollTop = 0
    this.content.parentElement!.scrollTop = 0
  }

  persistence(available: boolean) {
    this.saveNote.hidden = available
    this.saveNote.textContent = available ? '' : 'Save storage is unavailable. Progress is kept for this visit.'
  }

  update(room: string, hint: string, prompt: string, practice = '') {
    if (this.room.textContent !== room) this.room.textContent = room
    if (this.hint.textContent !== hint) this.hint.textContent = hint
    if (this.prompt.textContent !== prompt) this.prompt.textContent = prompt
    this.prompt.hidden = !prompt
    if (this.practiceHint.textContent !== practice) this.practiceHint.textContent = practice
  }
}
