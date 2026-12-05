import { describe, expect, it } from 'vitest'
import { splitLabel } from './label'

describe('splitLabel', () => {
  it('leaves a plain name alone', () => {
    expect(splitLabel('thickness')).toEqual(['thickness', ''])
    expect(splitLabel('soft: wave amplitude')).toEqual(['soft: wave amplitude', ''])
  })
  it('moves a trailing bracket to the small print', () => {
    expect(splitLabel('decay (0 = accumulate)')).toEqual(['decay', '0 = accumulate'])
    expect(splitLabel('ignition: shock ring size (how wide a ring spreads)')).toEqual(['ignition: shock ring size', 'how wide a ring spreads'])
  })
  it('splits at a dash before anything else', () => {
    expect(splitLabel('kick — the camera punches in on hits (off by default)')).toEqual(['kick', 'the camera punches in on hits (off by default)'])
    expect(splitLabel('sustain: keep growing after release (s) — makes short notes big')).toEqual(['sustain: keep growing after release (s)', 'makes short notes big'])
  })
  it('treats a long sentence after a colon as small print', () => {
    expect(splitLabel('conduction: each note sends light from its roots to its tips (0 = off)')).toEqual(['conduction', 'each note sends light from its roots to its tips (0 = off)'])
    expect(splitLabel('harmony: chord tones root together and fuse, dissonant notes keep apart (0 = off)')[0]).toBe('harmony')
  })
})
