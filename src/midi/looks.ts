// Authored looks for the Look panel and "Surprise me". Pure data and maths (no DOM): simpleUi.ts
// applies them through the control registry, so presets, MIDI learn, search and saved settings
// see the same values as the sliders in the tabs. A look sets the macros' bases
// (macros.ts): the performance knobs scale around it.
//
// Names, not indices: species, palettes and growth shaders are looked up by name when a look
// applies, so a reorder never silently changes a look (v0.19 hard-coded shader 22 and 27).
// The music response stays at the Organism defaults ("Obvious"): v0.19's looks cut growth to
// 0.315x and new segments to 16%, which hid the music.
//
// The camera stays the performer's (the Camera panel's style): no look moves it. Flight is a camera
// like any other: a look chosen while flying keeps flying, through its own growth.
//
// Twelve looks, each its own shape family, colour world and way of answering a note, so no two read
// alike: thin wires (Neural), hanging roots, stubby coral, leafy garden, thick shards (Crystal),
// fine ice (Frost), sparks that vanish (Sparks), blocks that cool (Magma), blobs (Liquid), bells that
// drift (Jelly), ribbons (Silk) and mirror metal (Chrome). The first is the first-run look.

import { HAZE_TONES, type HazeTone } from './engines/organism/haze'
import { SPREAD } from './engines/organism/layout'

export interface LookRecipe {
  id: string
  label: string
  /** SPECIES[].name; the first is the main one */
  species: string[]
  /** species choice: 0 by note, 1 by octave, 2 random, 3 cycle */
  speciesMode: number
  /** PALETTES[].name: [0] is the authored one, the rest are Surprise candidates */
  palettes: string[]
  /** growth shader names, like palettes */
  shaders: string[]
  /** organism control key → value, over LOOK_BASE */
  values: Readonly<Record<string, number>>
}

/** The haze world's controls for one of its tones (organism/haze.ts). */
const haze = (t: HazeTone) => ({ hazeHue: t.hue, hazeSat: t.sat, hazeBright: t.bright, hazeGlow: t.glow })

/**
 * What every look sets, so a look is the same whatever was loaded before (a wild preset leaves
 * no nebula sky, typography, beat-lock, debris or haze behind). Not here, on
 * purpose: camera, source / model (video*, shell*), stems, performance
 * (budget, quality), tip limit and screen bounce.
 */
export const LOOK_BASE: Readonly<Record<string, number>> = {
  wild: 0, nested: 0, physics: 0, seasons: 0, cycleEvery: 0, beatLock: 0, text: 0,
  // the Organism's "Obvious" music response (step 4 defaults)
  // (new growth is highlighted, but what has grown keeps most of its light: a picture left on
  // screen after the music stops should still be worth looking at)
  speed: 1, musicAmount: 1, sustain: 1.5, fillRate: 1500, musicFocus: 0.3, musicTrail: 2.5,
  thickness: 1, nodes: 1, length: 1, branch: 1, wiggle: 1, lignify: 1.6, join: 1, retract: 1, maxLive: 24, cohesion: 0.1,
  react: 1, pulse: 0.6, flash: 0.6, kick: 0, shake: 0.15, speedReact: 0.6, lightReact: 1, glow: 1,
  // bloom on (only bright things glow) and the rim that lets thin growth read on black
  bloom: 0.8, rim: 0.8, env: 0, envShader: 0,
  // neutral tone mapping keeps colours saturated where ACES greys them (a light world is neutral anyway)
  toneMap: 3, exposure: 1,
  materialSpeed: 0.8, materialScale: 1, materialReact: 1,
  softWave: 1, softReact: 1, softSpeed: 0.8, softIdle: 0.05, softFollow: 1,
  tipShape: 0, tipSize: 1, tipBrightness: 1,
  // note events (organism/ignition.ts): flare, shock ring, attack lunge, envelope 2 = strike
  ignite: 1, igniteRing: 0.6, igniteRingSize: 0.5, lunge: 1, envelope: 2,
  // energy arcs (organism/song.ts): builds, drops and breakdowns, modest
  songResponse: 0.5,
  // pitch → space, harmony → structure, velocity → weight (organism/layout.ts): free roots unless a look picks a layout
  layout: 0, layoutSpread: SPREAD, harmony: 0.3, velocityLook: 1,
  // conduction and age grading (organism/conduction.ts) at their defaults
  conduct: 1, conductSpeed: 7, conductBeat: 1, ageGrade: 0.25,
  // music breath (organism/breath.ts): growth reaches out with the music, draws back when it is quiet
  breath: 0.55,
  // the Webs scenery (organism/flight.ts, debris.ts, haze.ts): no debris, ambient web or ribbons;
  // the flight itself at its defaults (any look can fly)
  debris: 0, debrisSize: 1, debrisReact: 1, debrisDrift: 1,
  flightWander: 1, flightRoll: 1, flightReact: 0.8, flightFill: 0, flightRibbons: 0,
  ...haze(HAZE_TONES.mist), hazeLines: 1, hazeFog: 1, hazeReflect: 1,
}

/** Shared knobs a look resets (the Organism reads growth as a speed multiplier and decay for dormant growth). */
export const LOOK_GLOBALS: Readonly<Record<string, number>> = { growth: 1, decay: 0.15, rotSpeed: 0, beatZoom: 0 }

export const LOOKS: readonly LookRecipe[] = [
  {
    id: 'neural',
    label: 'Neural',
    species: ['neuron'],
    speciesMode: 1,
    palettes: ['synapse', 'spectrum', 'acid'],
    shaders: ['biolume', 'electric filaments', 'veins'],
    // fine long axons and bright cell bodies in electric blue; strong, fast light pulses run along
    // them. Fifths: consonant notes wire up together, a clash stands apart
    values: { branch: 1.1, wiggle: 1, length: 1.3, thickness: 0.45, nodes: 1.8, glow: 2, tipBrightness: 1.5, rim: 1.2, bloom: 1.2, conduct: 2, conductSpeed: 10, igniteRing: 0.5, ageGrade: 0.1, musicFocus: 0.2, layout: 3, layoutSpread: 4, breath: 0.55 },
  },
  {
    id: 'roots',
    label: 'Roots',
    species: ['roots', 'fungi'],
    speciesMode: 1,
    palettes: ['earth', 'forest', 'ember'],
    shaders: ['mottle', 'marble', 'cracks'],
    // gnarled and earthy: thick at the base, splitting into fine hair roots; matte bark, dim tips,
    // little glow; old growth keeps most of its colour (a little age grading). Strata: the bass
    // roots down into the dark, the melody branches up
    values: { branch: 1.35, wiggle: 1.45, length: 0.8, thickness: 1.3, nodes: 0.35, glow: 0.5, tipBrightness: 0.6, rim: 0.5, bloom: 0.5, igniteRing: 0.25, conduct: 0.6, ageGrade: 0.1, layout: 1, breath: 0.6 },
  },
  {
    id: 'coral',
    label: 'Coral',
    species: ['corals', 'staghorn coral'],
    speciesMode: 1,
    palettes: ['reef', 'candy', 'ocean'],
    shaders: ['cells', 'scales', 'pearl currents'],
    // chunky, stiff and upright: short stubby branches with knobbly rounded tips in reef colours,
    // a polyp texture; it breathes slowly in and out
    values: { branch: 1.1, wiggle: 0.3, length: 0.6, thickness: 1.85, nodes: 1.6, tipShape: 0, tipSize: 1.4, glow: 0.6, rim: 0.7, bloom: 0.5, flash: 0.45, exposure: 0.85, igniteRing: 0.4, ageGrade: 0.05, breath: 0.5 },
  },
  {
    id: 'garden',
    label: 'Garden',
    species: ['fern', 'vines', 'moss'],
    speciesMode: 1,
    palettes: ['forest', 'earth', 'candy'],
    shaders: ['standard', 'veins', 'mottle'],
    // leaves: fern fronds, climbing vines and moss cushions in greens, matte and calm, little
    // glow. Strata: moss low, ferns in the middle, vines climbing on top
    values: { branch: 1.1, wiggle: 0.9, length: 1, thickness: 1.1, nodes: 0.5, glow: 0.5, tipBrightness: 0.7, rim: 0.6, bloom: 0.4, igniteRing: 0.2, conduct: 0.5, ageGrade: 0.05, layout: 1, breath: 0.55 },
  },
  {
    id: 'crystal',
    label: 'Crystal',
    species: ['crystals'],
    speciesMode: 1,
    // chrome has nothing to mirror in black space: iridescent first, and shards thick enough to read
    palettes: ['amethyst', 'mono', 'spectrum'],
    shaders: ['iridescent', 'chrome', 'mercury ribbons'],
    // shards snap out and stop (the pluck envelope); more growth per note makes up for the short release.
    // Helix: pitch class round a loose spiral, so a scale climbs through the cluster
    // (shards withdraw less: a crystal keeps its form between phrases)
    values: { branch: 0.6, wiggle: 0.35, length: 1.15, thickness: 1.6, nodes: 1.1, glow: 1.2, envelope: 1, igniteRing: 0.8, musicAmount: 1.4, layout: 2, breath: 0.45 },
  },
  {
    id: 'frost',
    label: 'Frost',
    species: ['snowflake'],
    speciesMode: 1,
    palettes: ['ice', 'mono', 'ocean'],
    shaders: ['standard', 'hologram', 'iridescent'],
    // fine, straight, many-armed ice, white with a little blue. White growth
    // blows out to a haze very quickly, so the light is held well down (glow, bloom, exposure)
    values: { branch: 1.3, wiggle: 0.2, length: 1, thickness: 1.1, nodes: 0.4, glow: 0.5, rim: 0.8, bloom: 0.3, exposure: 0.9, tipBrightness: 0.9, envelope: 1, igniteRing: 0.6, ageGrade: 0.3, musicFocus: 0.2, breath: 0.45 },
  },
  {
    id: 'sparks',
    label: 'Sparks',
    species: ['lightning'],
    speciesMode: 1,
    palettes: ['volt', 'mono', 'synapse'],
    shaders: ['neon', 'electric filaments', 'standard'],
    // showers of sparks: the lightning species drawn thick and short, so each jagged bolt reads as
    // a string of bright points. Fast, and gone when the note ends (a long hold before growth
    // stays, a quick retreat): the picture is whatever sounds now. Strong flash and bloom
    values: { branch: 1.2, wiggle: 0.8, length: 0.8, thickness: 3, nodes: 0, glow: 1.6, rim: 0.9, bloom: 1.2, flash: 1, envelope: 1, lignify: 4, retract: 2.2, sustain: 0.6, musicAmount: 1.3, igniteRing: 0.3, conduct: 1.5, conductSpeed: 14, ageGrade: 0, musicFocus: 0.2, breath: 0.45 },
  },
  {
    id: 'magma',
    label: 'Magma',
    species: ['rocks', 'stalagmites'],
    speciesMode: 1,
    palettes: ['magma', 'ember', 'earth'],
    shaders: ['lava', 'fire', 'cracks'],
    // blocks: heavy angular rock that appears glowing hot and cools to dark stone as it ages
    // (strong age grading, a short highlight on new growth); the bass swells and shakes it
    values: { branch: 1, wiggle: 1, length: 1, thickness: 0.7, nodes: 1, glow: 1.6, rim: 0.4, bloom: 0.9, pulse: 1, shake: 0.3, igniteRing: 0.5, conduct: 1.2, ageGrade: 0.8, musicTrail: 1.5, breath: 0.45 },
  },
  {
    id: 'liquid',
    label: 'Liquid',
    species: ['liquid', 'liquid droplet', 'ripple disc'],
    speciesMode: 0,
    palettes: ['ocean', 'acid', 'candy'],
    shaders: ['tidal glass', 'oil slick', 'biolume'],
    // surfaces swell rather than snap
    values: { branch: 0.4, wiggle: 0.6, length: 0.9, thickness: 1.2, nodes: 0, softWave: 1.1, softReact: 1.2, softSpeed: 0.7, envelope: 3, lunge: 0.5, igniteRing: 0.35, breath: 0.6 },
  },
  {
    id: 'jelly',
    label: 'Jelly',
    species: ['jelly bell', 'anemone fan'],
    speciesMode: 0,
    palettes: ['abyss', 'acid', 'synapse'],
    shaders: ['pearl currents', 'biolume', 'tidal glass'],
    // deep sea: bells and fans that glow from inside and keep drifting when the music is
    // quiet (motion in silence), slow and soft
    values: { branch: 0.4, wiggle: 0.7, length: 1, thickness: 1.1, nodes: 0, softWave: 1.3, softReact: 1, softSpeed: 0.5, softIdle: 0.2, envelope: 3, lunge: 0.4, glow: 2, bloom: 1.1, igniteRing: 0.3, breath: 0.65 },
  },
  {
    id: 'silk',
    label: 'Silk',
    species: ['silk ribbon', 'pleated silk', 'spiral streamer'],
    speciesMode: 0,
    palettes: ['candy', 'mono', 'spectrum'],
    shaders: ['silk shimmer', 'aurora weave', 'pearl currents'],
    values: { branch: 0.3, wiggle: 0.5, length: 0.9, thickness: 0.9, nodes: 0, softWave: 0.9, softReact: 1, softSpeed: 0.6, envelope: 3, lunge: 0.5, igniteRing: 0.3, breath: 0.6 },
  },
  {
    id: 'chrome',
    label: 'Chrome',
    species: ['chrome coil', 'chrome ribbon'],
    speciesMode: 0,
    palettes: ['smoke', 'mono', 'ocean'],
    shaders: ['standard'],
    // mirror metal in black space: coils and wide ribbons that carry their own reflections; no
    // glow or rim to wash the metal out, a small flare
    values: { branch: 0.4, wiggle: 0.8, length: 1, thickness: 1.2, nodes: 0, softWave: 0.9, softReact: 1, softSpeed: 0.7, envelope: 3, lunge: 0.6, glow: 0.2, rim: 0.2, bloom: 0.45, ignite: 0.5, igniteRing: 0.2, conduct: 0.4, flash: 0.35, breath: 0.55 },
  },
]

/** Surprise varies these by ±12% around the look. */
const VARY = ['branch', 'wiggle', 'length', 'thickness']

export interface ResolvedLook {
  label: string
  /** species indices switched on (all others off) */
  speciesOn: Set<number>
  speciesMode: number
  palette: number
  shader: number
  values: Record<string, number>
  /** names that did not resolve (reported, the rest still applies) */
  missing: string[]
}

/**
 * Resolve a recipe against the engine's current name lists. `surprise` picks the palette and
 * shader among the look's candidates and varies the shape by ±12%; without it the look is
 * exactly as authored.
 */
export function resolveLook(r: LookRecipe, names: { species: readonly string[]; palettes: readonly string[]; shaders: readonly string[] }, surprise: (() => number) | null): ResolvedLook {
  const missing: string[] = []
  const find = (list: readonly string[], name: string) => {
    const i = list.indexOf(name)
    if (i < 0) missing.push(name)
    return i
  }
  const speciesOn = new Set<number>()
  for (const s of r.species) {
    const i = find(names.species, s)
    if (i >= 0) speciesOn.add(i)
  }
  const pick = (list: string[]) => (surprise ? list[Math.floor(surprise() * list.length)] : list[0])
  const values: Record<string, number> = { ...LOOK_BASE, ...r.values }
  if (surprise) for (const k of VARY) values[k] = +(values[k] * (0.88 + surprise() * 0.24)).toFixed(3)
  return {
    label: r.label,
    speciesOn,
    speciesMode: r.speciesMode,
    palette: Math.max(0, find(names.palettes, pick(r.palettes))),
    shader: Math.max(0, find(names.shaders, pick(r.shaders))),
    values,
    missing,
  }
}

/** framed mode's camera speed (simpleUi.ts: the camera style "Framed") */
export const FRAMED_SPEED = 0.5

/** A look other than `last` (uniform over the rest). */
export function pickSurprise(count: number, last: number, rng: () => number): number {
  if (count < 2 || last < 0 || last >= count) return Math.floor(rng() * count)
  const i = Math.floor(rng() * (count - 1))
  return i >= last ? i + 1 : i
}
