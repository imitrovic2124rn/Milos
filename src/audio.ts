import { DungeonScore } from './score'

export interface AudioMix {
  mute: boolean
  masterVolume: number
  musicVolume: number
  ambienceVolume: number
  rainVolume: number
  effectsVolume: number
}

export const audioDefaults: AudioMix = {
  mute: false, masterVolume: 1, musicVolume: .75, ambienceVolume: .7, rainVolume: .8, effectsVolume: 1,
}

export class Sound {
  private ctx?: AudioContext
  private master?: GainNode
  private music?: GainNode
  private effects?: GainNode
  private score?: DungeonScore
  private tower?: GainNode
  private atmosphere?: GainNode
  private rainLevel?: GainNode
  private rain?: GainNode
  private wind?: GainNode
  private noise?: AudioBuffer
  private nextDrip = 0
  private lastAmbience = -1
  private levels: AudioMix = audioDefaults

  async start() {
    if (!this.ctx) {
      const ctx = new AudioContext()
      this.ctx = ctx
      this.master = ctx.createGain()
      this.master.connect(ctx.destination)
      const bus = (output: AudioNode) => {
        const gain = ctx.createGain()
        gain.gain.value = 0
        gain.connect(output)
        return gain
      }
      this.master.gain.value = 0
      this.music = bus(this.master)
      this.effects = bus(this.master)
      this.atmosphere = bus(this.master)
      this.tower = bus(this.atmosphere)
      this.rainLevel = bus(this.atmosphere)
      this.score = new DungeonScore(ctx, this.music)
      const length = ctx.sampleRate * 2
      this.noise = ctx.createBuffer(1, length, ctx.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
      const source = ctx.createBufferSource()
      source.buffer = this.noise
      source.loop = true
      const low = ctx.createBiquadFilter()
      low.type = 'lowpass'
      low.frequency.value = 285
      const patter = ctx.createBiquadFilter()
      patter.type = 'bandpass'
      patter.frequency.value = 1270
      patter.Q.value = .47
      this.wind = bus(this.atmosphere)
      this.rain = bus(this.rainLevel)
      source.connect(low).connect(this.wind)
      source.connect(patter).connect(this.rain)
      source.start()
      this.mix(this.levels)
    }
    await this.ctx.resume()
  }

  mix(levels: AudioMix) {
    const { mute, masterVolume, musicVolume, ambienceVolume, rainVolume, effectsVolume } = levels
    this.levels = { mute, masterVolume, musicVolume, ambienceVolume, rainVolume, effectsVolume }
    if (!this.ctx) return
    const now = this.ctx.currentTime
    this.master!.gain.setTargetAtTime(mute ? 0 : .55 * masterVolume, now, .045)
    this.music!.gain.setTargetAtTime(musicVolume, now, .09)
    this.atmosphere!.gain.setTargetAtTime(ambienceVolume, now, .09)
    this.rainLevel!.gain.setTargetAtTime(rainVolume, now, .09)
    this.effects!.gain.setTargetAtTime(effectsVolume, now, .045)
  }

  ambience(zone: number, active: boolean, dialogue = false, district = -1) {
    const ctx = this.ctx
    if (!ctx || !this.rain || !this.wind || ctx.state !== 'running') return
    const now = ctx.currentTime
    this.score?.tick(active || dialogue)
    if (active && zone === 2 && now >= this.nextDrip) {
      this.nextDrip = now + 4.2 + Math.random() * 6
      this.cue(district===2?'room-paper':district===5?'room-cable':'room-drip')
    }
    const setting = active ? zone : dialogue ? 6 + zone : 3 + zone
    if (this.lastAmbience === setting) return
    this.lastAmbience = setting
    this.tower?.gain.setTargetAtTime(active ? 1 : 0, now, .075)
    const gain = active ? 1 : dialogue ? .46 : 0
    this.rain.gain.setTargetAtTime([.135, .037, 0][zone] * gain, now, .42)
    this.wind.gain.setTargetAtTime([.095, .052, .032][zone] * gain, now, .38)
  }

  dispose() {
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close()
  }

  cue(name: string) {
    const ctx = this.ctx
    if (!ctx || !this.effects || !this.noise || ctx.state !== 'running' || this.levels.mute) return
    const now = ctx.currentTime
    const destination = name.startsWith('room-') ? this.atmosphere! :
      (name === 'distant' || name.startsWith('tower-')) ? this.tower! : this.effects
    const tone = (frequency: number, end: number, gain: number, type: OscillatorType = 'sine', slide = .86) => {
      const osc = ctx.createOscillator()
      const volume = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(frequency, now)
      osc.frequency.exponentialRampToValueAtTime(frequency * slide, now + end)
      volume.gain.setValueAtTime(gain, now)
      volume.gain.exponentialRampToValueAtTime(.0001, now + end)
      osc.connect(volume).connect(destination)
      osc.onended = () => { osc.disconnect(); volume.disconnect() }
      osc.start(now)
      osc.stop(now + end)
    }
    const rustle = (frequency: number, end: number, gain: number) => {
      const source = ctx.createBufferSource()
      source.buffer = this.noise!
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = frequency
      const volume = ctx.createGain()
      volume.gain.setValueAtTime(gain, now)
      volume.gain.exponentialRampToValueAtTime(.0001, now + end)
      source.connect(band).connect(volume).connect(destination)
      source.onended = () => { source.disconnect(); band.disconnect(); volume.disconnect() }
      source.start(now, Math.random())
      source.stop(now + end)
    }
    if (name === 'room-paper') {
      rustle(2100,.62,.028)
      rustle(840,.29,.032)
    } else if (name === 'room-cable') {
      tone(116,.91,.018,'triangle',.96)
      tone(288,.36,.014,'sine',.92)
    } else if (name === 'room-drip') {
      tone(470, .16, .026, 'sine', .56)
      tone(732, .11, .01, 'sine', .68)
    } else if (name === 'bell' || name === 'distant' || name === 'tower-warning') {
      const gain = name === 'bell' ? .16 : name === 'tower-warning' ? .095 : .042
      const partials = [81, 136, 201, 336, 537]
      partials.forEach((frequency, i) => tone(frequency, 4.8 - i * .75, gain / (i + 1), 'sine', .995))
    } else if (name === 'tower-chain' || name === 'tower-muffled') {
      const gain = name === 'tower-chain' ? .065 : .029
      rustle(310, .94, gain)
      tone(92, 1.22, gain * .76, 'triangle', .92)
    } else if (name === 'split') {
      rustle(1150, .22, .24)
      tone(143, .17, .14, 'triangle', .53)
    } else if(name==='nick'||name==='thrust'){
      rustle(name==='nick'?2370:1760,.092,.138)
      tone(name==='nick'?596:377,.146,.102,'triangle',.83)
    } else if(name==='charged'||name==='hammer'||name==='mace'){
      const full=name==='charged'
      rustle(full?1650:860,full?.2:.14,.194)
      tone(name==='mace'?119:76,.24,.205,'triangle',.58)
      tone(full?637:296,.19,.09,'triangle',.87)
    } else if(name==='shatter'){
      rustle(2820,.205,.22)
      tone(158,.23,.185,'triangle',.46)
      tone(772,.16,.09,'triangle',.67)
    } else if (name === 'parry') {
      rustle(2480, .10, .19)
      tone(812, .27, .11, 'triangle', .92)
      tone(1221, .16, .060, 'sine', .975)
    } else if (name === 'miss') {
      rustle(530, .11, .032)
    } else if (name === 'chain-launch') {
      rustle(1320, .15, .11)
      tone(255, .17, .052, 'triangle', .79)
    } else if (name === 'slide') {
      rustle(840, .30, .12)
    } else if (['hit', 'block', 'break', 'hurt', 'slam'].includes(name)) {
      const sharp = name === 'block' || name === 'break'
      rustle(sharp ? 2300 : 620, .18, .29)
      tone(sharp ? 393 : 83, .26, .23, 'triangle', .64)
      tone(sharp ? 890 : 197, .2, .08, 'triangle')
    } else if (name === 'waterstep') {
      rustle(1240, .15, .083)
      rustle(2840, .09, .037)
    } else if (name === 'step' || name === 'land') {
      rustle(name === 'land' ? 380 : 550, .13, name === 'land' ? .2 : .09)
      tone(125, .09, .047, 'triangle', .47)
      tone(493, .08, .035)
    } else if (name.startsWith('swing-')) {
      const heavy = name === 'swing-hammer'
      rustle(heavy ? 375 : name === 'swing-sword' ? 2480 : 1440, heavy ? .27 : .11, heavy ? .096 : .069)
    } else if (name === 'scrape') {
      rustle(1280,.21,.08)
      tone(334,.145,.051,'triangle',1.31)
    } else if (name === 'swing' || name === 'whoosh' || name === 'tell') {
      rustle(name === 'tell' ? 1770 : 980, .15, name === 'swing' ? .04 : .105)
      if (name === 'tell') tone(430, .21, .057, 'triangle')
    } else if (name === 'lever' || name === 'heal' || name === 'checkpoint') {
      rustle(270, .61, .17)
      tone(name === 'lever' ? 59 : 298, .74, .14, 'triangle')
    }
  }
}
