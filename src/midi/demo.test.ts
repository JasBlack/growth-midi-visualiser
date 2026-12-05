import { describe, expect, it } from 'vitest'
import { demoNotes, rng } from './demo'

describe('demo tune', () => {
  it('is deterministic for a seed', () => {
    expect(demoNotes(48, 7)).toEqual(demoNotes(48, 7))
    expect(rng(3)()).toBe(rng(3)())
  })
  it('starts every bar with a bass note and stays in playable range', () => {
    for (let bar = 0; bar < 40; bar++) {
      const notes = demoNotes(bar * 16, 5)
      expect(notes.some((n) => n.pitch < 50 && n.steps >= 12)).toBe(true)
    }
    for (let s = 0; s < 16 * 40; s++)
      for (const n of demoNotes(s, 5)) {
        expect(n.pitch).toBeGreaterThanOrEqual(24)
        expect(n.pitch).toBeLessThanOrEqual(100)
        expect(n.velocity).toBeGreaterThan(0)
        expect(n.velocity).toBeLessThanOrEqual(1)
        expect(n.steps).toBeGreaterThanOrEqual(1)
      }
  })
  it('builds: the first pass has no pad or melody, later passes have more notes', () => {
    const count = (pass: number) => {
      let n = 0
      for (let s = pass * 128; s < (pass + 1) * 128; s++) n += demoNotes(s, 9).length
      return n
    }
    expect(count(1)).toBeGreaterThan(count(0))
    expect(count(2)).toBeGreaterThan(count(1))
  })
})
