import { describe, expect, it } from 'vitest'
import { PALETTES } from './color'
import { GROWTH_SHADERS } from './shaders'
import { LOOKS, LOOK_BASE, pickSurprise, resolveLook } from './looks'

describe('looks', () => {
  it('every key a look sets is reset by LOOK_BASE, so the next look puts it back', () => {
    for (const r of LOOKS) for (const k of Object.keys(r.values)) expect(k in LOOK_BASE, `${r.id}: ${k}`).toBe(true)
    // no look leaves scenery behind: no haze, debris, ambient web or ribbons
    expect(LOOK_BASE.debris).toBe(0)
    expect(LOOK_BASE.envShader).toBe(0)
    expect(LOOK_BASE.flightFill).toBe(0)
    expect(LOOK_BASE.flightRibbons).toBe(0)
  })

  it('every look breathes with the music, visibly but not all the way back', () => {
    for (const r of LOOKS) {
      const b = { ...LOOK_BASE, ...r.values }.breath
      expect(b, r.id).toBeGreaterThanOrEqual(0.4)
      expect(b, r.id).toBeLessThanOrEqual(0.7)
    }
  })

  it('twelve looks, Neural first (the first-run look), each with its own shapes and colours', () => {
    expect(LOOKS).toHaveLength(12)
    expect(LOOKS[0].id).toBe('neural')
    expect(new Set(LOOKS.map((r) => r.id)).size).toBe(12)
    expect(new Set(LOOKS.map((r) => r.label)).size).toBe(12)
    // no species is shared between two looks, and no two looks open in the same palette
    const species = LOOKS.flatMap((r) => r.species)
    expect(new Set(species).size).toBe(species.length)
    const first = LOOKS.map((r) => r.palettes[0])
    expect(new Set(first).size).toBe(first.length)
  })

  it('palettes and growth shaders resolve by name', () => {
    const names = { species: LOOKS.flatMap((r) => r.species), palettes: PALETTES.map((p) => p.name), shaders: GROWTH_SHADERS.map((s) => s.name) }
    for (const r of LOOKS) {
      const look = resolveLook(r, names, null)
      expect(look.missing, r.id).toEqual([])
      expect(look.speciesOn.size, r.id).toBe(r.species.length)
      expect(PALETTES[look.palette].name).toBe(r.palettes[0])
    }
  })

  it('Surprise never repeats the look on show', () => {
    for (let last = 0; last < LOOKS.length; last++) for (const u of [0, 0.3, 0.999]) expect(pickSurprise(LOOKS.length, last, () => u)).not.toBe(last)
  })
})
