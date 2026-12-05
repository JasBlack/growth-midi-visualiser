// The demo: a built-in tune that plays the keys, so a first visit shows growth (and makes sound)
// with one click and no instrument, song or skill. It pushes plain notes into the clock as the
// keyboard would (source 'keys', its own channel), so the instrument sounds them, every look
// answers them and a visitor can play along. Nothing is recorded audio: the single-file build
// stays offline and small.
//
// The tune: four chords, two bars each, at 92 bpm. A bass note and a pad are held long (held notes
// grow big and stay), an arpeggio flickers above them (short notes grow and draw back) and a sparse
// melody wanders over the top. It builds over four passes of the chords, then starts again thinner.

import type { MusicClock } from './music'

/** the demo's notes are their own (the computer keyboard plays on 0, the on-screen keys on 1) */
const CHANNEL = 2
const BPM = 92
/** seconds per sixteenth */
const STEP = 60 / BPM / 4
const BAR = 16
/** root (MIDI) and chord tones above it, in semitones: Am9, Fmaj7, C add9, G6 */
const CHORDS: readonly { root: number; tones: readonly number[] }[] = [
  { root: 45, tones: [0, 3, 7, 10, 14] },
  { root: 41, tones: [0, 4, 7, 11, 14] },
  { root: 48, tones: [0, 4, 7, 14, 16] },
  { root: 43, tones: [0, 4, 7, 9, 14] },
]
/** A minor pentatonic, for the melody */
const SCALE = [0, 3, 5, 7, 10]
const BARS_PER_CHORD = 2
const PASS = CHORDS.length * BARS_PER_CHORD // bars in one pass of the chords
const PASSES = 4

/** A small deterministic generator (mulberry32): the tune varies, the tests do not. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface DemoNote {
  pitch: number
  velocity: number
  /** length in sixteenths */
  steps: number
}

/** The notes that start on sixteenth `step` (0 = the first of the tune). Pure: the same step and seed give the same notes. */
export function demoNotes(step: number, seed = 1): DemoNote[] {
  const bar = Math.floor(step / BAR)
  const s = step % BAR
  const pass = Math.floor(bar / PASS) % PASSES
  const chord = CHORDS[Math.floor(bar / BARS_PER_CHORD) % CHORDS.length]
  const first = bar % BARS_PER_CHORD === 0
  const r = rng(seed * 7919 + step)
  const out: DemoNote[] = []
  // bass: the root, held across most of each bar
  if (s === 0) out.push({ pitch: chord.root - (first ? 12 : 0), velocity: 0.8, steps: 14 })
  // pad from the second pass: three chord tones held over the chord's first bar
  if (pass >= 1 && first && s === 0) for (const i of [1, 2, 3]) out.push({ pitch: chord.root + 12 + chord.tones[i], velocity: 0.55, steps: 22 })
  // arpeggio: eighths up and down the chord, sixteenths on the last pass
  if (s % 2 === 0 || (pass === 3 && r() < 0.5)) {
    const up = [0, 1, 2, 3, 4, 3, 2, 1]
    const tone = chord.tones[up[Math.floor(s / 2) % up.length]]
    out.push({ pitch: chord.root + 24 + tone, velocity: 0.5 + 0.3 * r(), steps: s % 4 === 0 ? 2 : 1 })
  }
  // melody from the third pass: a note on some beats, long enough to stay
  if (pass >= 2 && s % 4 === 0 && r() < 0.6) {
    const deg = Math.floor(r() * SCALE.length)
    const oct = r() < 0.3 ? 12 : 0
    out.push({ pitch: 69 + oct + SCALE[deg], velocity: 0.7 + 0.25 * r(), steps: 4 + Math.floor(r() * 5) })
  }
  return out
}

export class Demo {
  running = false
  private t0 = 0
  private step = -1
  private seed = 1
  /** pitch → the time its note ends */
  private held = new Map<number, number>()

  constructor(private clock: MusicClock) {}

  start() {
    if (this.running) return
    this.running = true
    this.t0 = this.clock.now() + 0.05
    this.step = -1
    this.seed = 1 + Math.floor(Math.random() * 1e6)
  }

  stop() {
    if (!this.running) return
    this.running = false
    this.release()
  }

  /**
   * Let go of every note without ending the tune: the page was hidden, where no frame runs to end
   * them (a held note would sound until the visitor came back). The tune picks up on return.
   */
  release() {
    const t = this.clock.now()
    for (const pitch of this.held.keys()) this.off(pitch, t)
    this.held.clear()
  }

  /** Each frame: start the notes that are due and end the ones that have run out. */
  tick() {
    if (!this.running) return
    const now = this.clock.now()
    for (const [pitch, end] of this.held) {
      if (end > now) continue
      this.off(pitch, now)
      this.held.delete(pitch)
    }
    const due = Math.floor((now - this.t0) / STEP)
    if (due <= this.step) return
    // a hidden tab stops the frames: pick the tune up where the clock is, without a burst of late notes
    if (due - this.step > 4) this.step = due - 1
    for (let s = this.step + 1; s <= due; s++) {
      for (const n of demoNotes(s, this.seed)) {
        if (this.held.has(n.pitch)) this.off(n.pitch, now)
        this.clock.push({ kind: 'on', pitch: n.pitch, velocity: n.velocity, time: now, channel: CHANNEL, source: 'keys' })
        this.held.set(n.pitch, now + n.steps * STEP * 0.92)
      }
    }
    this.step = due
  }

  private off(pitch: number, time: number) {
    this.clock.push({ kind: 'off', pitch, velocity: 0, time, channel: CHANNEL, source: 'keys' })
  }
}
