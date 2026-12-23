type Voice = 'bow' | 'pluck' | 'bell'
type Note = readonly [at: number, midi: number, duration: number, voice: Voice]

const phrases: ReadonlyArray<{ length: number; notes: readonly Note[] }> = [
  { length: 14.8, notes: [[0, 38, 5.8, 'bow'], [2.4, 45, 4.2, 'bow'], [4.1, 62, 1.6, 'pluck'],
    [5.8, 57, 1.6, 'pluck'], [8.3, 60, 1.9, 'pluck'], [10.8, 50, 2.9, 'bell']] },
  { length: 15.2, notes: [[.8, 36, 7, 'bow'], [3.1, 43, 4.8, 'bow'], [4.5, 60, 1.4, 'pluck'],
    [6, 55, 2, 'pluck'], [9.5, 58, 2.3, 'pluck']] },
  { length: 16.6, notes: [[0, 34, 6.8, 'bow'], [3.4, 41, 4, 'bow'], [5.7, 57, 1.5, 'pluck'],
    [7.3, 53, 1.9, 'pluck'], [9.9, 62, 1.8, 'pluck'], [12.2, 46, 3.15, 'bell']] },
  { length: 17.4, notes: [[.9, 38, 4.3, 'bow'], [2.6, 45, 5.4, 'bow'], [4, 62, 1.5, 'pluck'],
    [5.6, 57, 1.4, 'pluck'], [7.8, 60, 1.65, 'pluck'], [11.2, 43, 4.4, 'bow']] },
]

export class DungeonScore {
  private readonly bow: PeriodicWave
  private readonly filter: BiquadFilterNode
  private readonly voices = new Map<OscillatorNode, { gain: GainNode; start: number }>()
  private running = false
  private origin = 0
  private phrase = 0
  private cursor = 0

  constructor(private readonly ctx: AudioContext, output: AudioNode) {
    this.bow = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, .39, .21, .12, .06, .035]))
    this.filter = ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.frequency.value = 1780
    this.filter.Q.value = .3
    this.filter.connect(output)
    const delay = ctx.createDelay(.45)
    const reflection = ctx.createGain()
    delay.delayTime.value = .29
    reflection.gain.value = .19
    this.filter.connect(delay).connect(reflection).connect(output)
  }

  tick(active: boolean) {
    const now = this.ctx.currentTime
    if (!active) {
      if (!this.running) return
      for (const [osc, { gain, start }] of this.voices) {
        if (start > now) {
          osc.stop(now)
          osc.disconnect()
          gain.disconnect()
          this.voices.delete(osc)
          continue
        }
        if (gain.gain.cancelAndHoldAtTime) gain.gain.cancelAndHoldAtTime(now)
        else {
          const level = gain.gain.value
          gain.gain.cancelScheduledValues(now)
          gain.gain.setValueAtTime(level, now)
        }
        gain.gain.setTargetAtTime(0, now, .035)
        osc.stop(now + .15)
      }
      this.running = false
      this.phrase = (this.phrase + 1) % phrases.length
      return
    }
    if (!this.running) {
      this.origin = now + .34
      this.cursor = 0
      this.running = true
    }
    let phrase = phrases[this.phrase]
    if (now >= this.origin + phrase.length) {
      this.origin = Math.max(this.origin + phrase.length, now)
      this.phrase = (this.phrase + 1) % phrases.length
      this.cursor = 0
      phrase = phrases[this.phrase]
    }
    while (this.cursor < phrase.notes.length && this.origin + phrase.notes[this.cursor][0] <= now + .20) {
      const [at, midi, duration, voice] = phrase.notes[this.cursor++]
      const scheduled = this.origin + at
      if (scheduled < now - .24) continue
      const f = 440 * 2 ** ((midi - 69) / 12)
      const start = Math.max(now + .02, scheduled)
      if (voice === 'bow') this.note(f, start, duration, .083, .96, 'bow')
      if (voice === 'pluck') {
        this.note(f, start, duration, .103, .018, 'triangle')
        this.note(f * 2.002, start, duration * .46, .025, .009, 'sine')
      }
      if (voice === 'bell') {
        this.note(f, start, duration, .045, .07, 'sine')
        this.note(f * 2.41, start, duration * .46, .009, .025, 'sine')
      }
    }
  }

  private note(frequency: number, start: number, length: number, volume: number, attack: number, waveform: 'bow' | 'triangle' | 'sine') {
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    if (waveform === 'bow') osc.setPeriodicWave(this.bow)
    else osc.type = waveform
    osc.frequency.value = frequency
    gain.gain.setValueAtTime(.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume, start + attack)
    if (waveform === 'bow') gain.gain.exponentialRampToValueAtTime(volume * .57, start + length * .72)
    gain.gain.exponentialRampToValueAtTime(.0001, start + length)
    osc.connect(gain).connect(this.filter)
    this.voices.set(osc, { gain, start })
    osc.onended = () => {
      osc.disconnect()
      gain.disconnect()
      this.voices.delete(osc)
    }
    osc.start(start)
    osc.stop(start + length + .02)
  }
}
