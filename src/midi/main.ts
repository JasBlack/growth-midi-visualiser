// Entry: wires inputs (Web MIDI / computer keyboard / audio
// file / mic) into the shared MusicClock, drives the selected growth engine
// every frame with auto-modulated global params, and owns the panel, HUD,
// presets + morph, MIDI CC learn, recording, sound-back
// and performance mode.

import { MusicClock, pitchClass, octave, type NoteSource } from './music'
import { MidiInput, KeyboardPiano } from './inputMidi'
import { AudioInput } from './inputAudio'
import { PALETTES } from './color'
import type { Engine, EngineAction, EngineControl, GlobalParams } from './engine'
import { ctl } from './engine'
import { OrganismEngine, FRAME_CAPS } from './engines/organism'
import { loadPresets, savePresets, Morph, SLOTS, type Preset } from './presets'
import { snapshot, download, stamp } from './recorder'
import { setupRecording, loadRecSettings, REC_DEFAULTS, type RecSettings } from './recordUi'
import { audioContext, recordingStream, unlockAudio } from './audioCtx'
import { SoundBack, Instrument, INSTRUMENTS } from './synth'

/** the instrument the keys sound by default (an electric piano) */
const KEYS_SOUND = INSTRUMENTS.indexOf('keys')
import { VideoField } from './videoField'
import { VERSION } from './version'
import { classifyTarget, controlOwnsKey, focusedByKeyboard, ignoredKey, inFamilyPopup, trackFocusOrigin } from './keys'
import { PanelSearch } from './panelSearch'
import { readStored, writeStored } from './storage'
import { setupSimple, type SimpleSettings, type WidgetOpts } from './simpleUi'
import { RENAMED_MACROS, loadMacroBases, loadMacroPositions, neutralMacros } from './macros'
import { paintRange, paintRangesOnInput, setPressed } from './ui/dom'
import { PianoKeys } from './ui/pianoKeys'
import { makeKnob } from './ui/knob'
import { asTheme, setupTheme, applyTheme, type Theme } from './ui/theme'
import { setupResetMenu, rememberDefaults } from './ui/reset'
import { toast } from './ui/toast'
import { CAM } from './engines/organism/camera'
import { SPREAD } from './engines/organism/layout'
import { Tabs, foldable, setupFolds, setupSheet } from './ui/tabs'
import { thumb } from './ui/thumbs'
import { splitLabel } from './ui/label'
import { Demo } from './demo'
import { setupFamilyLinks, jbAfterExport } from './ui/familyLinks'
import { PerformWindow } from './performWindow'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

// ?ui=0 is a capture output (OBS Browser Source): no floating buttons at all, from the first paint
document.body.classList.toggle('capture-output', new URLSearchParams(location.search).get('ui') === '0')
trackFocusOrigin()
setupFamilyLinks()

const stage = $('stage')
const statusEl = $('status')
const clock = new MusicClock()
const midi = new MidiInput(clock)
const piano = new KeyboardPiano(clock)
const audio = new AudioInput(clock)
const sound = new SoundBack()
const instrument = new Instrument()
const videoField = new VideoField()
const morph = new Morph()
const demo = new Demo(clock)
const search = new PanelSearch($<HTMLInputElement>('controlSearch'), $('searchHelp'), $('panel'))

type Mode = 'midi' | 'file' | 'mic' | 'tab'
let mode: Mode = 'midi'

// ---------------------------------------------------------------- settings
interface Settings extends SimpleSettings {
  engine: string
  palette: number
  zoom: number
  zoomReact: number
  growth: number
  decay: number
  rotSpeed: number
  beatZoom: number
  beatPalette: number
  engineCtl: Record<string, Record<string, number>>
  /** MIDI CC number → control id (g:key or e:engine:key) */
  ccMap: Record<string, string>
  soundBack: boolean
  openSecs: Record<string, boolean>
  instrument: number
  /** the last sounding instrument, for the keyboard bar's sound key */
  instLast: number
  instVol: number
  recMode: string
  rec: RecSettings
  /** audio attack sensitivity 0..1 (0.5 = the v0.15 onset detector) */
  audioSens: number
  /** the console's colours (the stage is dark either way) */
  theme: Theme
  /** the v0.23.1 camera-kick reset has run in this browser */
  kickOff: boolean
  /** the on-screen keyboard under the stage */
  pianoKeys: boolean
  /** the v0.24.1 switch to a sounding instrument by default has run in this browser */
  keysSound: boolean
  /** the v0.24.2 spread-out defaults have been applied in this browser */
  spreadOut: boolean
  /** the v0.26 colour defaults have been applied in this browser */
  colour26: boolean
  /** the v0.27 defaults (grow forever, the framed camera) have been applied in this browser */
  open27: boolean
  /** the v0.27.2 spread (growths start twice as far apart) has been applied in this browser */
  spread272: boolean
  /** the settings tab on show: the desktop's right column, and the phone's sheet */
  tab: string
  tabPhone: string
}
const LS = 'midiviz_settings_v3'
const settings: Settings = {
  engine: 'organism',
  palette: 0,
  zoom: 1,
  zoomReact: 0.5,
  growth: 1,
  decay: 0.15,
  rotSpeed: 0,
  beatZoom: 0,
  beatPalette: 0,
  engineCtl: {},
  ccMap: {},
  soundBack: false,
  openSecs: {},
  instrument: KEYS_SOUND,
  instLast: KEYS_SOUND,
  instVol: 0.5,
  recMode: 'now',
  rec: { ...REC_DEFAULTS },
  audioSens: 0.5,
  theme: 'dark',
  look: '',
  macros: neutralMacros(),
  macroBase: {},
  lookStarted: false,
  freshCanvas: false,
  kickOff: false,
  pianoKeys: true,
  keysSound: false,
  spreadOut: false,
  colour26: false,
  open27: false,
  spread272: false,
  tab: 'grow',
  tabPhone: 'look',
}
/** The authored values, before this browser's stored settings are merged in (right-click resets to these). */
const SETTING_DEFAULTS: Readonly<Record<string, unknown>> = { ...settings }
/** Nobody has tuned the Organism in this browser yet: the first-run look may set it up. */
let organismUntouched = true
{
  const stored = readStored(LS)
  const s = stored && typeof stored === 'object' ? (stored as Record<string, unknown>) : {}
  Object.assign(settings, s)
  // nested and versioned: validate rather than trust (older versions stored `recFormat` only)
  settings.rec = loadRecSettings(s.rec, s.recFormat)
  delete (settings as unknown as Record<string, unknown>).recFormat
  const unit = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d)
  settings.audioSens = unit(settings.audioSens, 0.5)
  // v0.26: one panel (no easy / console tiers), the Organism only (no mirror folds), no WHIP cast
  for (const gone of ['uiMode', 'symmetry', 'castUrl']) delete (settings as unknown as Record<string, unknown>)[gone]
  if (typeof settings.tab !== 'string') settings.tab = 'grow'
  if (typeof settings.tabPhone !== 'string') settings.tabPhone = 'look'
  if (!settings.openSecs || typeof settings.openSecs !== 'object') settings.openSecs = {}
  settings.theme = asTheme(settings.theme)
  settings.look = typeof settings.look === 'string' ? settings.look : ''
  // v0.20's growth / detail macros: Energy and Complexity took them over, knob and MIDI mapping alike
  settings.macros = loadMacroPositions(s.macros)
  settings.macroBase = loadMacroBases(s.macroBase)
  if (!settings.ccMap || typeof settings.ccMap !== 'object') settings.ccMap = {}
  for (const [cc, id] of Object.entries(settings.ccMap)) if (RENAMED_MACROS[id]) settings.ccMap[cc] = RENAMED_MACROS[id]
  settings.lookStarted = settings.lookStarted === true
  settings.freshCanvas = settings.freshCanvas === true
  settings.pianoKeys = settings.pianoKeys !== false
  const inst = (v: unknown, d: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < INSTRUMENTS.length ? (v as number) : d)
  settings.instrument = inst(settings.instrument, KEYS_SOUND)
  settings.instLast = inst(settings.instLast, KEYS_SOUND) || KEYS_SOUND
  // v0.24.1: the keys sound by default; browsers that saved the old default (off) get it once
  if (settings.keysSound !== true) {
    if (settings.instrument === 0) settings.instrument = KEYS_SOUND
    settings.keysSound = true
  }
  organismUntouched = !(s.engineCtl && typeof s.engineCtl === 'object' && 'organism' in s.engineCtl)
  // v0.23.1: the camera kick (punch in on hits) is off by default; switch it off once in browsers
  // that saved the old default, after which a kick the user dials back in is kept
  if (settings.kickOff !== true) {
    const org = settings.engineCtl?.organism
    if (org && 'kick' in org) org.kick = 0
    if ('e:organism:kick' in settings.macroBase) settings.macroBase['e:organism:kick'] = 0
    settings.kickOff = true
  }
  // v0.24.2: growths spread out (cohesion .35 → .1, harmony .6 → .3); browsers that saved the
  // old defaults get the new ones once, a value the user chose is kept
  if (settings.spreadOut !== true) {
    const org = settings.engineCtl?.organism
    for (const [key, was, now] of [['cohesion', 0.35, 0.1], ['harmony', 0.6, 0.3]] as const) {
      if (org && org[key] === was) org[key] = now
      if (settings.macroBase[`e:organism:${key}`] === was) settings.macroBase[`e:organism:${key}`] = now
    }
    settings.spreadOut = true
  }
  // v0.26: old growth keeps its light and colour (highlight .5 → .3, age grading .6 → .25, neutral
  // tone mapping instead of ACES); browsers that saved the old defaults get the new ones once
  if (settings.colour26 !== true) {
    const org = settings.engineCtl?.organism
    for (const [key, was, now] of [['musicFocus', 0.5, 0.3], ['ageGrade', 0.6, 0.25], ['toneMap', 2, 3]] as const) {
      if (org && org[key] === was) org[key] = now
      if (settings.macroBase[`e:organism:${key}`] === was) settings.macroBase[`e:organism:${key}`] = now
    }
    settings.colour26 = true
  }
  // v0.27: growth is no longer held inside a sphere ("grow forever"), and the flight camera the Webs
  // look (cut) had switched on goes back to framed; once per browser, a later choice is kept
  if (settings.open27 !== true) {
    const org = settings.engineCtl?.organism
    if (org && org.bounds === 0) org.bounds = 1
    if (org && org.camMode === CAM.flight) {
      org.camMode = CAM.framed
      org.orbit = 0.5
    }
    settings.open27 = true
  }
  // v0.27.2: growths start twice as far apart (spread 1 → 2: at 1 everything grew into one ball);
  // once per browser, a spread the user chose is kept
  if (settings.spread272 !== true) {
    const org = settings.engineCtl?.organism
    if (org && org.layoutSpread === 1) org.layoutSpread = SPREAD
    if (settings.macroBase['e:organism:layoutSpread'] === 1) settings.macroBase['e:organism:layoutSpread'] = SPREAD
    settings.spread272 = true
  }
}
audio.sensitivity = settings.audioSens
let saveT = 0
function save() {
  clearTimeout(saveT)
  saveT = window.setTimeout(writeSettings, 250)
}
function writeSettings() {
  clearTimeout(saveT)
  saveT = 0
  if (!writeStored(LS, settings)) storageUnavailable('Settings apply for this session only — browser storage is unavailable')
}
let storageWarned = false
/** Once per session: a status line, then only the header badge (a status per save would bury every other message). */
function storageUnavailable(msg: string) {
  $('storageNote').hidden = false
  if (storageWarned) return
  storageWarned = true
  setStatus(msg)
}
// the debounce must not lose the last change when the window closes or hides
window.addEventListener('pagehide', () => {
  if (saveT) writeSettings()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && saveT) writeSettings()
})

const g: GlobalParams = {
  palette: PALETTES[settings.palette] ?? PALETTES[0],
  zoom: settings.zoom,
  zoomReact: settings.zoomReact,
  growth: settings.growth,
  decay: settings.decay,
  zoomNow: 1,
  rotNow: 0,
}

// ---------------------------------------------------------------- control registry (sliders, selects, toggles)
interface Ctl {
  id: string
  c: EngineControl
  /** update the widget only — no apply, no save (for values the engine changed itself) */
  sync?: (n: number) => void
  /** set the value, update the widget, apply to engine / globals, persist */
  set: (n: number) => void
  wrap?: HTMLElement
  refreshCc?: () => void
}
const ctls = new Map<string, Ctl>()
/** Each slider's default, by control id: right-click a slider to go back to it. */
const DEFAULTS = new Map<string, number>()
let learning: Ctl | null = null

function setStatus(s: string) {
  statusEl.textContent = s
  statusEl.title = s // the line cuts long messages; the full one on hover
}
function setInteract(s: string) {
  $('interactStatus').textContent = s
}

/** An on/off control (0 / 1 in whole steps) shows as an LED switch instead of a two-stop fader. */
const isSwitch = (c: EngineControl) => !c.options && !c.icon && c.min === 0 && c.max === 1 && c.step === 1

function widget(host: HTMLElement, id: string, c: EngineControl, onChange: (v: number) => void, opts: WidgetOpts = {}): Ctl {
  const wrap = document.createElement('div')
  wrap.className = 'slider'
  const l = document.createElement('span')
  l.className = 'l'
  // the name in front, what it does on a quieter line under it (a knob keeps its short name)
  const [name, small] = opts.knob ? [c.label, ''] : splitLabel(c.label)
  l.textContent = name
  const h = small ? document.createElement('span') : null
  if (h) {
    h.className = 'h'
    h.textContent = small
  }
  const ccTag = document.createElement('span')
  ccTag.className = 'cc'
  l.appendChild(ccTag)
  const refreshCc = () => {
    const cc = Object.entries(settings.ccMap).find(([, v]) => v === id)?.[0]
    ccTag.textContent = cc !== undefined ? ` cc${cc}` : ''
  }
  refreshCc()
  wrap.dataset.search = c.key // "Find a setting" also knows controls by their key
  if (opts.def !== undefined) DEFAULTS.set(id, opts.def)
  let ctl: Ctl
  if (isSwitch(c) && !opts.knob) {
    // an LED key: on / off, the label beside it
    wrap.classList.add('tog')
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'sw'
    b.setAttribute('aria-label', c.label)
    const show = (n: number) => {
      c.value = n
      b.setAttribute('aria-pressed', String(n > 0))
      b.textContent = n > 0 ? 'on' : 'off'
    }
    b.onclick = () => ctl.set(c.value > 0 ? 0 : 1)
    show(c.value)
    wrap.append(l, b)
    if (h) wrap.append(h)
    ctl = {
      id,
      c,
      sync: show,
      set: (n) => {
        n = Math.round(Math.min(c.max, Math.max(c.min, n)))
        show(n)
        onChange(n)
      },
    }
  } else if (c.options) {
    const sel = document.createElement('select')
    sel.setAttribute('aria-label', c.label)
    c.options.forEach((name, i) => {
      const o = document.createElement('option')
      o.value = String(i)
      o.textContent = name
      sel.appendChild(o)
    })
    sel.value = String(c.value)
    sel.onchange = () => ctl.set(parseInt(sel.value))
    wrap.append(l)
    if (h) wrap.append(h)
    wrap.append(sel)
    ctl = {
      id,
      c,
      sync: (n) => {
        c.value = n
        sel.value = String(n)
      },
      set: (n) => {
        n = Math.round(Math.min(c.max, Math.max(c.min, n)))
        c.value = n
        sel.value = String(n)
        onChange(n)
      },
    }
  } else {
    const v = document.createElement('span')
    v.className = 'v'
    v.textContent = String(c.value)
    const inp = document.createElement('input')
    inp.type = 'range'
    inp.setAttribute('aria-label', c.label)
    inp.min = String(c.min)
    inp.max = String(c.max)
    inp.step = String(c.step)
    inp.value = String(c.value)
    inp.oninput = () => ctl.set(parseFloat(inp.value))
    // a knob turns the same (visually hidden) input: focus, arrow keys and screen readers stay
    const knob = opts.knob ? makeKnob(inp, opts.centre) : null
    if (knob) {
      wrap.classList.add('kn')
      wrap.append(knob.el, inp, l, v)
    } else {
      wrap.append(l, v)
      if (h) wrap.append(h)
      wrap.append(inp)
    }
    const show = (n: number) => {
      c.value = n
      inp.value = String(n)
      v.textContent = String(+n.toFixed(3))
      paintRange(inp)
      knob?.paint()
    }
    show(c.value)
    ctl = {
      id,
      c,
      sync: show,
      set: (n) => {
        n = Math.min(c.max, Math.max(c.min, n))
        if (c.step >= 1) n = Math.round(n)
        show(n)
        onChange(n)
      },
    }
  }
  // right-click any control (fader, knob, switch, list): back to its default · Shift+right-click: MIDI CC learn
  wrap.oncontextmenu = (e) => {
    e.preventDefault()
    if (e.shiftKey || learning === ctl || !resetCtl(ctl)) toggleLearn(ctl)
  }
  ctl.wrap = wrap
  ctl.refreshCc = refreshCc
  host.appendChild(wrap)
  ctls.set(id, ctl)
  return ctl
}

/** Right-click: a control (fader, knob, switch or list) goes back to its default. False when it has no known default. */
function resetCtl(ctl: Ctl): boolean {
  const d = DEFAULTS.get(ctl.id)
  if (d === undefined) return false
  ctl.set(d)
  const shown = ctl.c.options?.[d] ?? (isSwitch(ctl.c) ? (d > 0 ? 'on' : 'off') : String(+d.toFixed(3)))
  setStatus(`${ctl.c.label}: back to its default (${shown})`)
  return true
}

/** MIDI CC learn for a control (Shift+right-click its slider, or a quick control bound to it); again cancels. */
function toggleLearn(ctl: Ctl) {
  if (learning === ctl) {
    learning = null
    ctl.wrap?.classList.remove('learn')
    setInteract('learn cancelled')
    return
  }
  document.querySelectorAll('.learn').forEach((el) => el.classList.remove('learn'))
  learning = ctl
  ctl.wrap?.classList.add('learn')
  setInteract(`move a MIDI knob to map "${ctl.c.label}" (Shift+right-click again to cancel)`)
  setStatus(`MIDI learn: move a knob or fader on your controller for "${ctl.c.label}" — Shift+right-click again or Esc cancels`)
}

function refreshCcTags() {
  for (const c of ctls.values()) c.refreshCc?.()
}

// ---------------------------------------------------------------- engines
const ENGINES: (() => Engine)[] = [
  () => new OrganismEngine(),
]
const ENGINE_META = ENGINES.map((f) => {
  const e = f()
  return { id: e.id, name: e.name, blurb: e.blurb }
})
let engine: Engine | null = null
/** the mount in flight: one at a time (a second request meanwhile is dropped), and awaitable */
let mounting: Promise<void> | null = null

function selectEngine(id: string): Promise<void> {
  if (mounting) return mounting
  if (rec.busy() && engine?.id !== id) {
    setStatus('stop recording before switching patterns')
    return Promise.resolve()
  }
  const idx = ENGINE_META.findIndex((e) => e.id === id)
  if (idx < 0) return Promise.resolve()
  mounting = mountEngine(idx, id).finally(() => (mounting = null))
  return mounting
}

/** The Organism, mounted: waits out a mount in flight, then switches if needed. Null when it cannot be up. */
async function ensureOrganism(): Promise<Engine | null> {
  while (mounting) await mounting
  if (engine?.id !== 'organism') await selectEngine('organism')
  return engine?.id === 'organism' ? engine : null
}

async function mountEngine(idx: number, id: string) {
  try {
    engine?.unmount()
    engine = null
    for (const k of [...ctls.keys()]) if (k.startsWith('e:')) ctls.delete(k)
    const e = ENGINES[idx]()
    const saved = settings.engineCtl[e.id] ?? {}
    for (const c of e.controls) {
      DEFAULTS.set(`e:${e.id}:${c.key}`, c.value)
      if (saved[c.key] !== undefined) c.value = saved[c.key]
    }
    e.onEvent = (kind, pitch, vel) => sound.play(kind, pitch, vel)
    e.onStatus = (s) => setStatus(s)
    e.setVideoField?.(videoField)
    // the engine can add options (a loaded model) or move its own sliders (shell cycle)
    e.onControlsChanged = () => renderEngineControls(e)
    e.onControlValue = (key, value) => {
      const c = ctls.get(`e:${e.id}:${key}`)
      c?.sync?.(value)
      ;(settings.engineCtl[e.id] ??= {})[key] = value
      save()
      if (key.startsWith('video')) syncReference()
      macroMoved(`e:${e.id}:${key}`, value)
    }
    // GPU reset: a fresh engine with the saved controls instead of a black canvas (the growth is lost)
    e.onDeviceLost = (why) => {
      if (engine !== e) return
      setStatus(`GPU reset (${why}) — restoring the picture…`)
      void selectEngine(e.id)
    }
    await e.mount(stage)
    engine = e
    perform.engineMounted() // a GPU reset while the perform window is open: the new canvas goes there
    settings.engine = id
    save()
    renderEngineControls(e)
    simple.engineMounted() // its saved values may predate a macro move
    syncReference()
    cameraLabel()
  } catch (err) {
    setStatus(`engine failed: ${(err as Error).message}`)
  }
}

/** Many control writes as one engine batch: heavy rebuilds (held notes, materials) run once, at the end. */
function inBatch(e: Engine | null, fn: () => void) {
  e?.beginBatch?.()
  try {
    fn()
  } finally {
    e?.endBatch?.()
  }
}

/** An engine's control group → the tab it shows in (ui/tabs.ts); a simple engine's one group goes in grow. */
const GROUP_TAB: Record<string, string> = {
  Growth: 'grow', Settings: 'grow',
  Species: 'species', 'Soft species': 'species', Stems: 'species',
  React: 'react', Notes: 'react',
  Camera: 'camera', Flight: 'camera',
  'Model & shell': 'shape', Video: 'shape',
  Look: 'light', Debris: 'light',
  Life: 'more', Performance: 'more', More: 'more',
}
/** The group's title in the panel, where the engine's own name says less, and a line on what it is for. */
const GROUP_INFO: Record<string, { title?: string; desc: string }> = {
  Growth: { desc: 'How fast, thick and branchy each note grows, how long it stays and where it roots.' },
  Species: { title: 'Shapes', desc: 'What a note grows as. A look picks these for you; switch on your own mix here.' },
  'Soft species': { title: 'Soft shapes', desc: 'How the ribbons, jellies and silks wave and flow.' },
  Stems: { title: 'Song parts', desc: 'With a song split into drums, bass and voice: the shape each part grows as.' },
  React: { title: 'Beat & bass', desc: 'How hard the whole picture answers the beat: swelling, flashing, shaking.' },
  Notes: { title: 'Each note', desc: 'What a single note does: its flare, its ring, the light it sends along the branches.' },
  Camera: { title: 'Camera details', desc: 'Every camera move, its speed and how closely it follows new growth.' },
  Flight: { desc: 'For the flight camera: its path and what appears along it.' },
  'Model & shell': { title: '3D model', desc: 'A 3D shape the growth fills or covers. Load your own in shape.' },
  Video: { title: 'Picture & video', desc: 'How growth follows an open picture, video or camera.' },
  Look: { title: 'Surface & light', desc: 'Materials, glow, bloom, the sky behind and the markers on the tips.' },
  Debris: { desc: 'Flakes and dust drifting through the space.' },
  Life: { title: 'Wild life', desc: 'Mutations, physics, seasons, words and automatic changes.' },
  Performance: { title: 'Speed', desc: 'For a slow computer: lighter rendering and a smaller world.' },
}

/** The Organism's Growth controls a newcomer understands at a glance, shown before the rest of their group. */
const FIRST = ['speed', 'thickness', 'branch', 'wiggle', 'length', 'nodes', 'sustain', 'lignify', 'retract', 'musicAmount', 'layoutSpread']

function renderEngineControls(e: Engine) {
  const host = $('engineControls')
  host.innerHTML = ''
  const bodies = new Map<string, HTMLElement>()
  const grids = new Map<string, HTMLElement>()
  const iconRefs: Record<string, (n: number) => void> = {}
  // one collapsible section per control group; ungrouped engines get a single list
  const bodyFor = (name: string) => {
    const existing = bodies.get(name)
    if (existing) return existing
    const info = GROUP_INFO[name]
    const sec = document.createElement('section')
    sec.className = 'sec panel'
    sec.dataset.tab = GROUP_TAB[name] ?? 'more'
    const sum = document.createElement('div')
    sum.className = 'sum'
    const title = document.createElement('b')
    title.textContent = info?.title ?? name
    sum.appendChild(title)
    sec.appendChild(sum)
    if (info) {
      const d = document.createElement('p')
      d.className = 'desc'
      d.textContent = info.desc
      sec.appendChild(d)
    }
    const body = document.createElement('div')
    body.className = 'body'
    sec.appendChild(body)
    sec.dataset.search = name // the engine's own name still finds it
    host.appendChild(sec)
    foldable(sec, `${e.id}:${name}`, settings.openSecs)
    bodies.set(name, body)
    const acts = (e.actions ?? []).filter((a) => a.group === name)
    if (acts.length) {
      const row = document.createElement('div')
      row.className = 'row acts'
      for (const a of acts) row.appendChild(actionButton(e, a))
      body.appendChild(row)
    }
    return body
  }
  // the plain controls first (FIRST): the panel's order only, the engine's own list keeps its order
  const rank = (c: EngineControl) => {
    const i = FIRST.indexOf(c.key)
    return i < 0 ? FIRST.length : i
  }
  for (const c of [...e.controls].sort((x, y) => rank(x) - rank(y))) {
    const id = `e:${e.id}:${c.key}`
    const group = c.group ?? 'Settings'
    const parent = bodyFor(group)
    const apply = (n: number) => {
      e.setControl(c.key, n)
      ;(settings.engineCtl[e.id] ??= {})[c.key] = n
      save()
      if (c.key.startsWith('video')) syncReference() // the quick controls show the same value
      macroMoved(id, n)
    }
    if (c.icon) {
      let grid = grids.get(group)
      if (!grid) {
        // picture tiles in a grid (as the looks), all / none above them
        const bar = document.createElement('div')
        bar.className = 'minis'
        const all = document.createElement('button')
        all.type = 'button'
        all.textContent = 'all'
        const none = document.createElement('button')
        none.type = 'button'
        none.textContent = 'none'
        all.onclick = () => inBatch(e, () => Object.values(iconRefs).forEach((f) => f(1)))
        none.onclick = () => inBatch(e, () => Object.values(iconRefs).forEach((f) => f(0)))
        bar.append(all, none)
        parent.appendChild(bar)
        grid = document.createElement('div')
        grid.className = 'icons'
        grid.setAttribute('role', 'group')
        grid.setAttribute('aria-label', group)
        parent.appendChild(grid)
        grids.set(group, grid)
      }
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'tile'
      b.title = c.label
      b.dataset.search = c.key
      const name = document.createElement('span')
      name.className = 'nm'
      name.textContent = c.label
      // a species shows a render of its own shape (sp:<i> is its index in the sheet)
      const sp = /^sp:(\d+)$/.exec(c.key)
      if (sp) b.appendChild(thumb('species', +sp[1]))
      b.appendChild(name)
      setPressed(b, c.value > 0)
      const set = (n: number) => {
        c.value = n
        setPressed(b, n > 0)
        apply(n)
      }
      b.onclick = () => set(c.value > 0 ? 0 : 1)
      grid.appendChild(b)
      iconRefs[c.key] = set
      ctls.set(id, { id, c, set })
      continue
    }
    widget(parent, id, c, apply)
    // the model loader belongs with the shell settings it drives
    if (c.key === 'shell' && e.loadShell) {
      const row = document.createElement('div')
      row.className = 'row'
      const label = document.createElement('label')
      label.textContent = 'load a 3D model '
      const inp = document.createElement('input')
      inp.type = 'file'
      inp.accept = '.glb,.gltf,.obj,.stl'
      inp.onchange = async () => {
        const f = inp.files?.[0]
        if (f) setStatus(await loadModel(f))
      }
      label.appendChild(inp)
      row.appendChild(label)
      const note = document.createElement('div')
      note.className = 'note'
      note.textContent = 'glb / obj / stl — or drop one on the page. A rigged glb keeps its animation.'
      parent.append(row, note)
    }
    // the marker upload sits under the shape it selects
    if (c.key === 'tipShape' && e.loadTipMarker) {
      const row = document.createElement('div')
      row.className = 'row'
      const label = document.createElement('label')
      label.textContent = 'tip marker file '
      const inp = document.createElement('input')
      inp.type = 'file'
      inp.accept = '.png,.webp,.jpg,.jpeg,.obj'
      inp.onchange = async () => {
        const f = inp.files?.[0]
        if (!f || !e.loadTipMarker) return
        setStatus(`tip marker: loading ${f.name}…`)
        setStatus(await e.loadTipMarker(f))
        inp.value = '' // the same file again reloads it
      }
      label.appendChild(inp)
      row.appendChild(label)
      const note = document.createElement('div')
      note.className = 'note'
      note.textContent = 'transparent png / webp = a flat icon facing you; obj = a solid (≤ 2,048 triangles). For this session only.'
      parent.append(row, note)
    }
  }
  tabs.refresh() // the new sections take their tabs
  search.refresh() // an active search applies to the new sections too
}

/** An engine's preset button: every value goes through its widget, so it applies, saves and shows at once. */
function actionButton(e: Engine, a: EngineAction): HTMLButtonElement {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = a.label
  if (a.title) b.title = a.title
  b.dataset.search = a.label
  b.onclick = () => {
    inBatch(e, () => {
      for (const [k, v] of Object.entries(a.values)) ctls.get(`e:${e.id}:${k}`)?.set(v)
    })
    setStatus(`${a.label}: ${Object.entries(a.values).map(([k, v]) => `${k} ${v}`).join(', ')}`)
  }
  return b
}

function renderGlobalControls() {
  const host = $('globalControls')
  host.innerHTML = ''
  const defs: (EngineControl & { apply: (n: number) => void })[] = [
    { key: 'zoom', label: 'zoom', min: 0.3, max: 4, step: 0.02, value: g.zoom, apply: (n) => (g.zoom = settings.zoom = n) },
    { key: 'zoomReact', label: 'zoom reacts to energy', min: 0, max: 1, step: 0.02, value: g.zoomReact, apply: (n) => (g.zoomReact = settings.zoomReact = n) },
    { key: 'growth', label: 'overall growth speed', min: 0.1, max: 3, step: 0.05, value: g.growth, apply: (n) => (g.growth = settings.growth = n) },
    { key: 'decay', label: 'decay (0 = accumulate)', min: 0, max: 1, step: 0.02, value: g.decay, apply: (n) => (g.decay = settings.decay = n) },
    { key: 'rotSpeed', label: 'rotation', min: -1, max: 1, step: 0.02, value: settings.rotSpeed, apply: (n) => (settings.rotSpeed = n) },
    { key: 'beatZoom', label: 'beat sync: zoom kick on the beat', min: 0, max: 1, step: 0.02, value: settings.beatZoom, apply: (n) => (settings.beatZoom = n) },
    { key: 'beatPalette', label: 'beat sync: next palette every bar (0 / 1)', min: 0, max: 1, step: 1, value: settings.beatPalette, apply: (n) => (settings.beatPalette = n) },
  ]
  for (const d of defs) {
    const def = SETTING_DEFAULTS[d.key]
    if (typeof def === 'number') DEFAULTS.set(`g:${d.key}`, def)
    widget(host, `g:${d.key}`, d, (n) => {
      d.apply(n)
      save()
      macroMoved(`g:${d.key}`, n)
    })
  }
  // lives with the input it tunes; still a g: control, so it is MIDI-learnable and kept in presets
  const sens: EngineControl = { key: 'audioSens', label: 'audio sensitivity: how small a hit still grows (0.5 = standard)', min: 0, max: 1, step: 0.05, value: settings.audioSens }
  $('audioSensRow').innerHTML = ''
  DEFAULTS.set('g:audioSens', SETTING_DEFAULTS.audioSens as number)
  widget($('audioSensRow'), 'g:audioSens', sens, (n) => {
    audio.sensitivity = settings.audioSens = n
    save()
  })
}

// ---------------------------------------------------------------- palette
{
  const sel = $<HTMLSelectElement>('palette')
  PALETTES.forEach((p, i) => {
    const o = document.createElement('option')
    o.value = String(i)
    o.textContent = p.name
    sel.appendChild(o)
  })
  sel.value = String(settings.palette)
  sel.onchange = () => setPalette(parseInt(sel.value))
}
function setPalette(i: number) {
  settings.palette = ((i % PALETTES.length) + PALETTES.length) % PALETTES.length
  g.palette = PALETTES[settings.palette]
  $<HTMLSelectElement>('palette').value = String(settings.palette)
  save()
}

// ---------------------------------------------------------------- presets + morph
const presets = loadPresets()
let currentPreset = -1

function snapshotPreset(): Preset {
  const globals: Record<string, number> = {}
  for (const [id, c] of ctls) if (id.startsWith('g:')) globals[id.slice(2)] = c.c.value
  const engineCtl: Record<string, number> = {}
  if (engine) for (const c of engine.controls) engineCtl[c.key] = c.value
  return { name: `preset ${stamp().slice(11, 16)}`, palette: settings.palette, globals, engine: engine?.id ?? settings.engine, engineCtl, ...simple.snapshotMacros(), look: settings.look }
}

function renderPresets() {
  const host = $('presets')
  host.innerHTML = ''
  presets.forEach((p, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = String(i + 1)
    b.title = p ? `${p.name} — click loads it · Shift+click (or press and hold) saves over it` : 'empty — click saves the settings as they are now'
    b.setAttribute('aria-label', `slot ${i + 1}${p ? `: ${p.name}` : ', empty'}${i === currentPreset ? ', loaded' : ''}`)
    // LED: violet = something saved here, green = the slot loaded
    b.className = (p ? 'full' : '') + (i === currentPreset ? ' on' : '')
    // a full slot loads; an empty one saves. Saving over a full one: Shift+click, or press and hold (a finger has no Shift)
    let held = 0
    let saved = false
    b.onpointerdown = () => {
      saved = false
      held = window.setTimeout(() => {
        saved = true
        savePreset(i)
      }, 600)
    }
    b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(held)
    b.oncontextmenu = (e) => e.preventDefault() // a long press is a save, not a menu
    b.onclick = (e) => {
      if (saved) return
      if (e.shiftKey || !presets[i]) savePreset(i)
      else void loadPreset(i)
    }
    host.appendChild(b)
  })
}
$('presetStatus').textContent = 'an empty slot saves · a full one loads · hold to save over it'

/** Controls a random mix leaves alone: performance, output, and anything about the loaded model. */
const NO_RANDOM = new Set([
  'budget', 'recycle', 'quality', 'autoQuality', 'bounds',
  'shell', 'shellSize', 'shellLook', 'shellMode', 'shellCycle', 'shellCycleBeat', 'shellCycleSize', 'skinStick',
  'modelAnim', 'animSpeed', 'attach',
  'stemDrums', 'stemBass', 'stemVoice', 'stemOther',
  'text', 'textHold', 'cycleEvery', 'cycleMode',
  'musicAmount', // how strongly the music drives growth is a response setting, not a look
  'calmCamera', 'screenBounce', 'bounceSpeed', 'bounceSize', // presentation choices, not a look
  'videoBuild', // growth without music is a choice, not a look
  'tipLimit', // a performance cap, not a look
])
/** Keys that get a gentler range than their slider allows, so a mix stays playable. */
const RANDOM_CAP: Record<string, number> = { nested: 1, speed: 2, wild: 1.4, branch: 2, bloom: 1.2, env: 2, musicFocus: 0.7, tipShape: 8 } // 9-10: uploads

function randomMix() {
  const e = engine
  if (!e) return
  inBatch(e, () => randomValues(e))
  setPalette(Math.floor(Math.random() * PALETTES.length))
  ctls.get('g:decay')?.set(+(Math.random() * 0.6).toFixed(2))
  ctls.get('g:rotSpeed')?.set(+((Math.random() - 0.5) * 0.6).toFixed(2))
  ctls.get('g:zoomReact')?.set(+Math.random().toFixed(2))
  setStatus('everything at random — save it in a slot (in look) if you like it')
}
function randomValues(e: Engine) {
  const icons = e.controls.filter((c) => c.icon)
  if (icons.length) {
    const want = 2 + Math.floor(Math.random() * 5)
    const on = new Set<number>()
    while (on.size < Math.min(want, icons.length)) on.add(Math.floor(Math.random() * icons.length))
    icons.forEach((c, i) => ctls.get(`e:${e.id}:${c.key}`)?.set(on.has(i) ? 1 : 0))
  }
  for (const c of e.controls) {
    if (c.icon || NO_RANDOM.has(c.key)) continue
    const max = Math.min(c.max, RANDOM_CAP[c.key] ?? c.max)
    const steps = Math.max(1, Math.round((max - c.min) / c.step))
    ctls.get(`e:${e.id}:${c.key}`)?.set(c.min + Math.round(Math.random() * steps) * c.step)
  }
}
$('wildMix').onclick = randomMix

function savePreset(i: number) {
  presets[i] = snapshotPreset()
  const stored = savePresets(presets)
  currentPreset = i
  renderPresets()
  $('presetStatus').textContent = stored ? `saved in slot ${i + 1}` : `slot ${i + 1} kept for this session only — browser storage is unavailable`
  toast(stored ? `preset slot ${i + 1} saved` : `slot ${i + 1}: this session only`, stored ? 'ok' : 'err')
  if (!stored) $('storageNote').hidden = false
}

async function loadPreset(i: number, dur = 2) {
  const p = presets[i]
  if (!p) {
    $('presetStatus').textContent = `slot ${i + 1} is empty`
    return
  }
  // a slot saved with one of the older patterns (removed in v0.26): nothing here can show it
  if (!ENGINE_META.some((e) => e.id === p.engine)) {
    $('presetStatus').textContent = `save ${i + 1} was made with a pattern that is gone — hold the slot to save over it`
    return
  }
  currentPreset = i
  renderPresets()
  setPalette(p.palette)
  if (engine?.id !== p.engine) {
    settings.engineCtl[p.engine] = { ...(settings.engineCtl[p.engine] ?? {}), ...p.engineCtl }
    await selectEngine(p.engine)
  }
  const values: Record<string, number> = {}
  for (const [k, v] of Object.entries(p.globals)) values[`g:${k}`] = v
  for (const [k, v] of Object.entries(p.engineCtl)) values[`e:${p.engine}:${k}`] = v
  // the slot's knob positions come back with it; its values are made from its bases at those
  simple.recallMacros(p.macros, p.macroBase, values)
  applyValues(values, dur, true)
  // the tile of the look the slot was saved from lights up (none for a slot older than v0.26)
  settings.look = typeof p.look === 'string' ? p.look : ''
  simple.syncLooks()
  save()
  $('presetStatus').textContent = `save ${i + 1} loaded`
}

/**
 * Set registry values (presets, looks, the basics panels, the macros): selects, toggles and whole
 * steps at once in one engine batch, the rest eased over `dur` seconds. Unchanged values are
 * skipped. `owned`: the values already carry the macros, so neither they nor the eased values
 * on the way re-derive the macros' bases (a clamped or half-eased value would drift them).
 */
function applyValues(values: Record<string, number>, dur: number, owned = false) {
  const from: Record<string, number> = {}
  const to: Record<string, number> = {}
  const own = (fn: () => void) => {
    if (owned) macroOwned++
    try {
      fn()
    } finally {
      if (owned) macroOwned--
    }
  }
  own(() =>
    inBatch(engine, () => {
      for (const [id, v] of Object.entries(values)) {
        const c = ctls.get(id)
        if (!c) continue
        morph.drop(id) // a newer value wins over an ease still running
        if (c.c.value === v) continue
        if (dur <= 0 || c.c.options || c.c.icon || c.c.step >= 1) c.set(v)
        else {
          from[id] = c.c.value
          to[id] = v
        }
      }
    }),
  )
  if (Object.keys(to).length) morph.start(from, to, dur, (id, v) => own(() => ctls.get(id)?.set(v)))
}

/** inside applyValues(…, owned): the macros already made these values */
let macroOwned = 0
/** A registry value moved (its slider, MIDI, an action, a random mix): a macro that scales it scales from there now. */
function macroMoved(id: string, value: number) {
  if (!macroOwned) simple.controlMoved(id, value)
}

// ---------------------------------------------------------------- MIDI: CC learn, program change, clock
midi.onCC = (cc, value) => {
  if (learning) {
    for (const k of Object.keys(settings.ccMap)) if (settings.ccMap[k] === learning.id) delete settings.ccMap[k]
    settings.ccMap[String(cc)] = learning.id
    save()
    learning.wrap?.classList.remove('learn')
    setInteract(`cc${cc} → ${learning.c.label}`)
    setStatus(`MIDI cc${cc} → ${learning.c.label}`)
    toast(`cc${cc} → ${learning.c.label}`)
    learning = null
    refreshCcTags()
    return
  }
  const id = settings.ccMap[String(cc)]
  if (!id) return
  const c = ctls.get(id)
  if (c) c.set(c.c.min + (c.c.max - c.c.min) * value)
}
midi.onProgram = (n) => void loadPreset(n % SLOTS)
$('ccClear').onclick = () => {
  settings.ccMap = {}
  save()
  refreshCcTags()
  setInteract('CC map cleared')
}

// ---------------------------------------------------------------- inputs
midi.onStatus = (s) => {
  if (mode === 'midi') setStatus(s)
}
audio.onStatus = (s) => {
  if (mode !== 'midi') setStatus(s)
}
/** connected MIDI inputs (the top bar's midi light) */
let midiDevices = 0
midi.onDevices = (devs) => {
  midiDevices = devs.length
  const sel = $<HTMLSelectElement>('midiDevice')
  const cur = sel.value
  sel.innerHTML = '<option value="all">all MIDI inputs</option>'
  for (const d of devs) {
    const o = document.createElement('option')
    o.value = d.id
    o.textContent = d.name
    sel.appendChild(o)
  }
  sel.value = devs.some((d) => d.id === cur) ? cur : 'all'
}
$<HTMLSelectElement>('midiDevice').onchange = (e) => midi.select((e.target as HTMLSelectElement).value)

const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches
const MODE_NOTE: Record<Mode, string> = {
  midi: TOUCH ? 'Tap or slide on the keys under the picture. A MIDI keyboard works too.' : 'Play A–K on your computer keyboard, the keys under the picture or a MIDI keyboard.',
  file: 'Open a song from your device, or drop audio files on the page (several make a playlist).',
  mic: 'Whatever the microphone or line in hears grows the picture.',
  tab: 'Chrome: share a tab that plays music (tick “share tab audio”).',
}
function setMode(m: Mode) {
  mode = m
  clock.allOff()
  setPressed($('modeMidi'), m === 'midi')
  setPressed($('modeFile'), m === 'file')
  setPressed($('modeMic'), m === 'mic')
  setPressed($('modeTab'), m === 'tab')
  $('micRow').hidden = m !== 'mic'
  $('midiRow').hidden = m !== 'midi'
  $('fileRow').hidden = m !== 'file'
  $('stemsRow').hidden = m === 'midi'
  $('audioSensRow').hidden = m === 'midi'
  $('transport').hidden = m !== 'file'
  $('inputHint').textContent = m === 'midi' ? 'you play' : m === 'file' ? 'a song' : m === 'mic' ? 'microphone' : 'tab sound'
  $('modeNote').textContent = MODE_NOTE[m]
  if (m !== 'midi') stopDemo()
  if (m === 'midi') {
    audio.stop()
    setStatus(TOUCH ? 'Tap the keys to grow' : 'Play the keys: A–K on your keyboard, the keys below or a MIDI keyboard')
  } else if (m === 'mic') {
    void audio.startMic($<HTMLSelectElement>('micDevice').value || undefined).then(refreshMics)
  } else if (m === 'tab') {
    void audio.startTabCapture()
  } else if (audio.source === 'file') audio.active = true
  else if (audio.pending !== 'file') {
    // a live mic / tab (or a prompt for one) ends here; a decode already in flight is left alone
    audio.stop()
    if (!audio.resumeFile()) setStatus('Choose a song (mp3, wav, m4a…) — or drop one on the page')
  }
}
$('modeMidi').onclick = () => setMode('midi')
$('stems').onclick = () => {
  audio.stems = !audio.stems
  setPressed($('stems'), audio.stems)
  setStatus(audio.stems ? 'Split on — drums, bass, voice and the rest each grow their own shape (choose them in species → song parts)' : 'Split off')
}
const textIn = $<HTMLInputElement>('textIn')
function growTyped() {
  const s = textIn.value.trim()
  if (s && engine?.growText) engine.growText(s)
}
$('textGo').onclick = growTyped
textIn.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    growTyped()
    e.stopPropagation()
  }
})
let textWordI = 0
$('modeFile').onclick = () => setMode('file')
$('modeMic').onclick = () => setMode('mic')
$('modeTab').onclick = () => setMode('tab')
async function refreshMics() {
  const sel = $<HTMLSelectElement>('micDevice')
  const cur = sel.value
  const devs = await audio.listMics()
  sel.innerHTML = '<option value="">default input</option>'
  for (const d of devs) {
    const o = document.createElement('option')
    o.value = d.id
    o.textContent = d.label
    sel.appendChild(o)
  }
  sel.value = devs.some((d) => d.id === cur) ? cur : ''
}
$<HTMLSelectElement>('micDevice').onchange = () => {
  if (mode === 'mic') void audio.startMic($<HTMLSelectElement>('micDevice').value || undefined)
}
$('prevBtn').onclick = () => audio.prev()

// ---------------------------------------------------------------- video source (steers the growth, not the sound)
const videoPick = document.createElement('input')
videoPick.type = 'file'
videoPick.accept = 'video/*,.mp4,.mov,.webm,.m4v'
videoPick.onchange = () => {
  const f = videoPick.files?.[0]
  if (f) void openVideo(f)
}
async function openVideo(f: File) {
  const gen = videoField.generation
  setVideoStatus(await videoField.openFile(f))
  await afterSourceOpened(gen)
}
const imagePick = document.createElement('input')
imagePick.type = 'file'
imagePick.accept = 'image/*'
imagePick.onchange = () => {
  const f = imagePick.files?.[0]
  if (f) void openImage(f)
}
async function openImage(f: File) {
  const gen = videoField.generation
  setVideoStatus(await videoField.openImage(f))
  await afterSourceOpened(gen)
}
$('videoImage').onclick = () => imagePick.click()
function setVideoStatus(s: string) {
  $('videoStatus').textContent = s
}
/** A new source went live: guidance on, music-led. A failed or cancelled load changes nothing. */
async function afterSourceOpened(gen: number) {
  if (videoField.active && videoField.generation !== gen) await activateReference()
  syncReference()
}
$('videoFile').onclick = () => videoPick.click()
$('videoCam').onclick = async () => {
  const gen = videoField.generation
  setVideoStatus(await videoField.openCamera($<HTMLSelectElement>('videoDevice').value || undefined))
  const cams = await videoField.listCameras()
  const sel = $<HTMLSelectElement>('videoDevice')
  const cur = sel.value
  sel.innerHTML = ''
  for (const c of cams) {
    const o = document.createElement('option')
    o.value = c.id
    o.textContent = c.label
    sel.appendChild(o)
  }
  if (cams.some((c) => c.id === cur)) sel.value = cur
  $('videoDeviceRow').hidden = cams.length < 2
  await afterSourceOpened(gen)
}
$<HTMLSelectElement>('videoDevice').onchange = async () => {
  if (videoField.source !== 'camera') return
  const gen = videoField.generation
  setVideoStatus(await videoField.openCamera($<HTMLSelectElement>('videoDevice').value))
  await afterSourceOpened(gen)
}
function stopVideo() {
  if (!videoField.active) return
  videoField.stop()
  setVideoStatus('picture removed — the music grows freely')
  syncReference()
}
$('videoStop').onclick = stopVideo
// a camera unplugged, a frame that cannot be read
videoField.onStatus = (s) => {
  setVideoStatus(s)
  syncReference()
}

// ---------------------------------------------------------------- 3D reference quick controls
// Bound to the Organism's own control entries (e:organism:<key>): presets, MIDI learn and saved
// settings see one value, whichever widget moved it.
const REF_TOGGLES = [
  ['refFollow', 'videoFollow'],
  ['refVisible', 'videoShow'],
] as const
const REF_SLIDERS = [
  ['refSize', 'videoSize'],
  ['refDepth', 'videoDepth'],
] as const
const refCtl = (key: string) => (engine?.id === 'organism' ? ctls.get(`e:organism:${key}`) : undefined)
/** Show brings back the opacity it hid. */
let refShown = 0.55

/** Guidance on, music-led: notes grow along the picture's lines and relief; nothing grows without music. */
async function activateReference() {
  if (!videoField.active || !(await ensureOrganism())) return
  // trace the lines, unless the picture is already in use another way (cover the surface, a mode from the shape tab)
  if ((refCtl('videoMode')?.c.value ?? 0) === 0) applyValues({ 'e:organism:videoMode': 3, 'e:organism:videoBuild': 0 }, 0)
  syncReference()
}

function syncReference() {
  const box = $('referenceTools')
  box.hidden = !videoField.active
  if (box.hidden) return
  const organism = engine?.id === 'organism'
  for (const [id, key] of REF_TOGGLES) {
    const b = $<HTMLButtonElement>(id)
    const c = refCtl(key)
    const on = !!c && c.c.value > 0
    b.disabled = !c
    b.classList.toggle('active', on)
    b.setAttribute('aria-pressed', String(on))
  }
  for (const [id, key] of REF_SLIDERS) {
    const inp = $<HTMLInputElement>(id)
    const c = refCtl(key)
    inp.disabled = !c
    if (!c) continue
    inp.min = String(c.c.min)
    inp.max = String(c.c.max)
    inp.step = String(c.c.step)
    inp.value = String(c.c.value)
    paintRange(inp)
    $(`${id}Value`).textContent = String(+c.c.value.toFixed(3))
  }
  $<HTMLButtonElement>('refFit').disabled = !organism
  $('refHint').textContent = organism ? 'Play: the music grows into the picture. More in the shape tab.' : 'A look brings the organism back: it is what grows over pictures.'
}

for (const [id, key] of REF_TOGGLES) {
  $(id).onclick = () => {
    const c = refCtl(key)
    if (!c) return
    if (key === 'videoShow') {
      // visibility only: hiding remembers the opacity
      if (c.c.value > 0) refShown = c.c.value
      c.set(c.c.value > 0 ? 0 : refShown)
    } else c.set(c.c.value > 0 ? 0 : 1)
  }
}
for (const [id, key] of REF_SLIDERS) {
  const inp = $<HTMLInputElement>(id)
  inp.oninput = () => refCtl(key)?.set(parseFloat(inp.value))
  inp.oncontextmenu = (e) => {
    const c = refCtl(key)
    if (!c) return
    e.preventDefault()
    if (e.shiftKey || learning === c || !resetCtl(c)) toggleLearn(c)
  }
}
$('refFit').onclick = () => {
  if (!engine?.fitReference?.()) setVideoStatus('Fit view needs a picture in use')
}
$('nextBtn').onclick = () => audio.next()

// transport (file mode)
const seekEl = $<HTMLInputElement>('seek')
let seeking = false
$('playBtn').onclick = () => audio.togglePlay()
seekEl.oninput = () => (seeking = true)
seekEl.onchange = () => {
  seeking = false
  audio.seek((parseInt(seekEl.value) / 1000) * audio.duration)
}
function renderPlaylist() {
  const host = $('playlist')
  host.innerHTML = ''
  if (audio.playlist.length < 2) {
    host.hidden = true
    return
  }
  host.hidden = false
  audio.playlist.forEach((f, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = `${i + 1}. ${f.name}`
    b.title = f.name
    b.className = i === audio.trackI ? 'on' : ''
    if (i === audio.trackI) b.setAttribute('aria-current', 'true')
    b.onclick = () => void audio.loadTrack(i)
    host.appendChild(b)
  })
}
audio.onTrack = () => renderPlaylist()

const fmtT = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
function updateTransport() {
  if (mode !== 'file' || !audio.duration) return
  $('playBtn').textContent = audio.playing ? '❚❚' : '▶'
  if (!seeking) {
    seekEl.value = String(Math.round((audio.currentTime / audio.duration) * 1000))
    paintRange(seekEl)
  }
  const n = audio.playlist.length
  $('timeLbl').textContent = `${fmtT(audio.currentTime)} / ${fmtT(audio.duration)}${n > 1 ? ` · ${audio.trackI + 1}/${n}` : ''}`
}
$<HTMLInputElement>('file').onchange = (e) => {
  const fs = [...((e.target as HTMLInputElement).files ?? [])]
  if (fs.length) void loadAudio(fs)
}
async function loadAudio(fs: File[]) {
  if (mode !== 'file') setMode('file')
  tabs.show('music') // a phone's sheet goes to the transport
  tabs.refresh()
  await audio.loadFiles(fs)
  renderPlaylist()
}
window.addEventListener('dragover', (e) => {
  e.preventDefault()
  document.body.classList.add('dragging')
})
window.addEventListener('dragleave', () => document.body.classList.remove('dragging'))
window.addEventListener('drop', (e) => {
  e.preventDefault()
  document.body.classList.remove('dragging')
  const all = [...(e.dataTransfer?.files ?? [])]
  if (!all.length) return
  const f = all[0]
  const isAudio = (x: File) => x.type.startsWith('audio/') || /\.(mp3|wav|ogg|flac|m4a|aac)$/i.test(x.name)
  const isVideo = (x: File) => x.type.startsWith('video/') || /\.(mp4|mov|webm|m4v|avi)$/i.test(x.name)
  const isImage = (x: File) => x.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(x.name)
  if (/\.(glb|gltf|obj|stl)$/i.test(f.name)) void simple.loadModelFile(f)
  else if (isVideo(f)) void openVideo(f)
  else if (isImage(f)) void openImage(f)
  else if (all.some(isAudio)) {
    const tracks = all.filter(isAudio)
    // drop onto a running playlist with shift held = append
    if (e.shiftKey && audio.playlist.length) void audio.addFiles(tracks).then(renderPlaylist)
    else void loadAudio(tracks)
  }
})

/** A 3D model as the Organism's shell, selected in its shell control (saved, and seen by the Shape panel). */
async function loadModel(f: File): Promise<string> {
  const e = engine
  if (!e?.loadShell) return 'this pattern takes no 3D model'
  const msg = await e.loadShell(f)
  const shell = e.controls.find((x) => x.key === 'shell')
  if (shell && engine === e) ctls.get(`e:${e.id}:shell`)?.set(shell.value)
  return msg
}

// ---------------------------------------------------------------- output: record / still
function stageCanvas(): HTMLCanvasElement | null {
  return engine?.canvasEl?.() ?? stage.querySelector('canvas')
}
// recording: state machine, options and the Output section live in recordUi.ts
const rec = setupRecording({
  settings,
  save,
  setStatus,
  engine: () => engine,
  canvas: stageCanvas,
  inputMode: () => mode,
})
let stillPending = false
async function takeStill(scale: 1 | 2) {
  // Draw and capture in one step. Reading a WebGPU canvas at any other moment
  // can hand back an empty image, because the drawing buffer is only valid
  // immediately after the render.
  if (engine?.snapshot) {
    if (scale === 2) setStatus('rendering 2× still…')
    const blob = await engine.snapshot(scale)
    if (blob) {
      const name = `growth-${stamp()}${scale === 2 ? '-2x' : ''}.png`
      download(blob, name)
      setStatus(`saved ${name} (${(blob.size / 1e6).toFixed(1)} MB)`)
      toast(`still saved · ${name}`)
      jbAfterExport()
    } else {
      setStatus('snapshot failed')
      toast('snapshot failed', 'err')
    }
    return
  }
  stillPending = true // engines without their own snapshot: grab after the next frame
}

// ---------------------------------------------------------------- camera style
function cameraCtl() {
  return engine ? ctls.get(`e:${engine.id}:camMode`) : undefined
}
const cameraName = (c: Ctl) => c.c.options?.[c.c.value] ?? String(c.c.value)
/** The camera keys in the panel read the same controls (presets, random mix and MIDI can all move them). */
function cameraLabel() {
  simple.sync()
}
function cycleCamera(step = 1) {
  const c = cameraCtl()
  if (!c) return setStatus('this pattern has no camera styles')
  const n = c.c.options?.length ?? c.c.max + 1
  c.set((c.c.value + step + n) % n)
  cameraLabel()
  setStatus(`camera: ${cameraName(c)}${engine?.cameraLocked ? ' (the view is locked — V unlocks)' : ''}`)
}
function toggleCameraLock() {
  if (!engine?.toggleCameraLock) return setStatus('this pattern has no camera lock')
  const on = engine.toggleCameraLock()
  cameraLabel()
  setStatus(on ? 'View held — the growth goes on, Clear keeps this view · V lets go' : 'View let go')
}
$('stillKey').onclick = (e) => void takeStill(e.shiftKey ? 2 : 1)

// ---------------------------------------------------------------- on-screen keyboard
const screenKeys = new PianoKeys($('pianoKeys'), clock, piano, unlockAudio)
$('pianoDown').onclick = () => screenKeys.shift(-1)
$('pianoUp').onclick = () => screenKeys.shift(1)
{
  const toggle = $('pianoToggle')
  const apply = () => {
    document.body.classList.toggle('no-piano', !settings.pianoKeys)
    setPressed(toggle, settings.pianoKeys)
    if (!settings.pianoKeys) screenKeys.releaseAll()
  }
  toggle.onclick = () => {
    settings.pianoKeys = !settings.pianoKeys
    apply()
    save()
  }
  apply()
}

// ---------------------------------------------------------------- interact: instrument, sound-back
{
  const sel = $<HTMLSelectElement>('instrument')
  INSTRUMENTS.forEach((n, i) => {
    const o = document.createElement('option')
    o.value = String(i)
    o.textContent = n
    sel.appendChild(o)
  })
  const soundKey = $('pianoSound')
  const setInstrument = (i: number) => {
    instrument.allOff()
    instrument.preset = settings.instrument = i
    if (i) settings.instLast = i
    sel.value = String(i)
    setPressed(soundKey, i !== 0)
    soundKey.title = i ? `sound on (${INSTRUMENTS[i]}) — tap to mute` : 'sound off — tap for sound'
    save()
  }
  instrument.volume = settings.instVol
  setInstrument(settings.instrument)
  sel.onchange = () => setInstrument(parseInt(sel.value))
  // the keyboard bar's sound key: off, or back to the last instrument
  soundKey.onclick = () => setInstrument(settings.instrument ? 0 : settings.instLast)
  const vol = $<HTMLInputElement>('instVol')
  vol.value = String(settings.instVol)
  vol.oninput = () => {
    instrument.volume = settings.instVol = parseFloat(vol.value)
    save()
  }
  vol.oncontextmenu = (e) => {
    e.preventDefault()
    vol.value = String(SETTING_DEFAULTS.instVol)
    vol.dispatchEvent(new Event('input', { bubbles: true }))
  }
}
sound.enabled = settings.soundBack
setPressed($('soundBack'), sound.enabled)
$('soundBack').onclick = () => {
  sound.enabled = settings.soundBack = !sound.enabled
  save()
  setPressed($('soundBack'), sound.enabled)
  setInteract(sound.enabled ? 'sound-back on — fuses, bursts and spawns play a pluck' : 'sound-back off')
}
// ---------------------------------------------------------------- a first visit: the welcome, the demo, open music
// An empty stage says how to start; the first note (or a song playing) takes the welcome away.
let welcomeOn = false
function hideWelcome() {
  welcomeOn = false
  $('welcome').hidden = true
}
function showWelcome() {
  welcomeOn = true
  $('welcome').hidden = false
  $('welcomeHint').textContent = TOUCH ? 'or tap the keys below' : 'or play A – K on your keyboard · a MIDI keyboard works too'
}
/** The built-in tune (demo.ts) plays the keys; anyone can play along. A song, the mic or a tab ends it. */
function startDemo() {
  if (mode !== 'midi') setMode('midi')
  unlockAudio() // inside the click: the instrument may sound
  demo.start()
  setPressed($('demoBtn'), true)
  $('demoBtn').textContent = 'stop demo'
  hideWelcome()
  setStatus(settings.instrument ? 'Demo — a built-in tune plays the keys. Play along, try a look, or open your own music.' : 'Demo — playing (the sound is off: the speaker key turns it on)')
}
function stopDemo() {
  if (!demo.running) return
  demo.stop()
  setPressed($('demoBtn'), false)
  $('demoBtn').textContent = 'demo'
}
$('demoBtn').onclick = () => {
  if (demo.running) {
    stopDemo()
    setStatus('Demo stopped — your turn')
  } else startDemo()
}
$('welcomeDemo').onclick = startDemo
// A hidden page runs no frames, so nothing would end the demo's notes: the instrument goes quiet at
// once (the tune goes on when the visitor is back).
const hushDemo = () => {
  if (!demo.running) return
  demo.release()
  instrument.allOff()
}
window.addEventListener('pagehide', hushDemo)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hushDemo()
})
/** The song picker; the mode moves to "song" once files are chosen (loadAudio), so a cancelled picker changes nothing. */
function openMusic() {
  $<HTMLInputElement>('file').click()
}
$('openMusic').onclick = openMusic
$('welcomeOpen').onclick = openMusic

// ---------------------------------------------------------------- performance mode
let cursorT = 0
function hideCursorSoon() {
  document.body.classList.remove('hide-cursor')
  clearTimeout(cursorT)
  if (document.body.classList.contains('hide-ui')) cursorT = window.setTimeout(() => document.body.classList.add('hide-cursor'), 2000)
}
window.addEventListener('mousemove', hideCursorSoon)
const uiHidden = () => document.body.classList.contains('hide-ui')
/** Where keyboard focus was in the panel when it was hidden, to put it back on show. */
let focusBeforeHide: HTMLElement | null = null
function setUiHidden(h: boolean) {
  const panel = $('panel')
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
  if (h && !uiHidden()) {
    focusBeforeHide = active && panel.contains(active) && focusedByKeyboard(active) ? active : null
    if (active && panel.contains(active)) active.blur()
  }
  // inert: Tab cannot wander into invisible controls, and they cannot eat keys
  panel.inert = h
  document.body.classList.toggle('hide-ui', h)
  if (!h) {
    // keyboard users get their place back (or the hide button when they came from "Show controls")
    const back = focusBeforeHide ?? (active?.id === 'returnUi' && focusedByKeyboard(active) ? $('perf') : null)
    focusBeforeHide = null
    if (back?.isConnected) back.focus({ preventScroll: true })
  }
  hideCursorSoon()
}
$('returnUi').onclick = () => setUiHidden(false)

// The stage is its own cell (no panel covers it), so the engine never needs a frame inset now
// (Engine.setFrameInset stays for an overlay layout). It does need to hear when the cell resizes
// without the window: hiding the panels, the phone's sheet being resized.
new ResizeObserver(() => engine?.resize()).observe(stage)
async function performanceMode() {
  setUiHidden(true)
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
  } catch {
    /* fullscreen may be refused; UI is still hidden */
  }
}
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && new URLSearchParams(location.search).get('ui') !== '0') setUiHidden(false)
})
$('perf').onclick = () => void performanceMode()

// the perform window (performWindow.ts): the picture alone in its own window, for a projector
const perform = new PerformWindow(
  {
    engine: () => engine,
    canvas: () => engine?.canvasEl?.() ?? null,
    stage,
    setStatus,
    changed: (open) => {
      setPressed($('performWin'), open)
      nextFrame() // the loop runs on the frames of the window that shows the picture
    },
  },
  { panel: $('performOut'), video: $<HTMLVideoElement>('performPreview') },
)
$('performWin').onclick = () => perform.toggle()
$('performBack').onclick = () => perform.close()
$('themeBtn').onclick = () => {
  settings.theme = settings.theme === 'light' ? 'dark' : 'light'
  applyTheme(settings.theme)
  save()
}

/** Reset the pattern but keep growing for notes still held (as the same notes: no new attack). */
function resetEngine() {
  engine?.clear()
  const t = clock.now()
  for (const n of [...clock.state.notes.values()]) clock.push({ kind: 'on', pitch: n.pitch, velocity: n.velocity, time: t, channel: n.channel, source: n.source, stem: n.stem, regrow: true })
}
$('clear').onclick = () => resetEngine()

function cancelLearn() {
  if (!learning) return
  learning.wrap?.classList.remove('learn')
  learning = null
  setInteract('learn cancelled')
  setStatus('MIDI learn cancelled')
}

// One keydown handler for the shortcuts and the piano, so the order is explicit:
// guards → Esc / F2 → what the focused control owns → piano → shortcuts.
// Tab is never touched: it moves focus.
window.addEventListener('keydown', (e) => {
  if (ignoredKey(e) || inFamilyPopup(e.target)) return // the family links' sign-up box types freely
  const k = e.key
  if (k === 'Escape') {
    cancelLearn()
    setUiHidden(false)
    return
  }
  if (k === 'F2') {
    if (!e.repeat) setUiHidden(!uiHidden())
    e.preventDefault()
    return
  }
  const el = e.target instanceof HTMLElement ? e.target : null
  const kind = classifyTarget(el)
  const byKeyboard = focusedByKeyboard(el)
  if (controlOwnsKey(kind, k, byKeyboard)) return
  // a select the mouse left focused would also type-ahead to an option starting with this letter
  if (kind === 'select' && !byKeyboard) el?.blur()
  if (piano.handleKeyDown(e)) return
  if (e.repeat && !k.startsWith('Arrow')) return
  // handled keys never reach the focused control (Space / Enter would click a button the mouse left focused)
  if (runShortcut(e)) e.preventDefault()
})

function runShortcut(e: KeyboardEvent): boolean {
  const k = e.key
  // top-row digits by position: AZERTY types & é " … unshifted, and Shift+digit is the preset row everywhere
  const digit = /^Digit([1-9])$/.exec(e.code)?.[1] ?? /^[1-9]$/.exec(k)?.[0]
  if (digit && e.shiftKey) {
    if (+digit > SLOTS) return false
    void loadPreset(+digit - 1)
  } else if (e.code === 'Backquote' || k === '`') setUiHidden(!uiHidden()) // F2 needs Fn on a Mac; this is left of 1
  else if (k === 'Enter') {
    // with the perform window open, full screen is that window's (a double-click or Enter there)
    if (perform.isOpen) {
      perform.focus()
      setStatus('Double-click the perform window (or press Enter there) for full screen')
    } else void performanceMode()
  } else if (k === 'm' || k === 'M') perform.toggle()
  else if (k === 'Backspace' || k === 'Delete') resetEngine()
  else if (k === ']' || k === '[') setPalette(settings.palette + (k === ']' ? 1 : -1))
  else if (k === 'r' || k === 'R') void rec.toggle()
  else if (k === 'c' || k === 'C') cycleCamera(e.shiftKey ? -1 : 1)
  else if (k === 'v' || k === 'V') toggleCameraLock()
  else if (k === 'q' || k === 'Q') void takeStill(e.shiftKey ? 2 : 1)
  else if (k === ' ') {
    if (mode === 'file') audio.togglePlay()
  } else if (k === 'ArrowUp' || k === 'ArrowDown') ctls.get('g:zoom')?.set(+(g.zoom * (k === 'ArrowUp' ? 1.08 : 1 / 1.08)).toFixed(2))
  else return false
  return true
}

// ---------------------------------------------------------------- loop
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
let zoomSmooth = 1
let hudN = 0
let fpsEma = 60
let lastBar = 0
const meter = $('meter').firstElementChild as HTMLElement

const playsInstrument = (s: NoteSource) => s === 'midi' || s === 'keys'

/**
 * Performance → frame cap: skip the display frames above it, so a 120 / 144 Hz laptop does half
 * the work. Notes wait in the clock for the next drawn frame. Never during a take (its frames are
 * the file's).
 */
let capDue = 0
function overCap(now: number): boolean {
  const e = engine
  const cap = e && !e.lockQuality ? (FRAME_CAPS[ctl(e.controls, 'fpsCap')] ?? 0) : 0
  if (!cap) return false
  const iv = 1000 / cap
  // up to 3 ms early is on time: a 60 Hz panel never drops a frame to jitter, a 144 Hz one alternates 2 and 3
  if (now < capDue - 3) return true
  capDue = now - capDue > iv ? now + iv : capDue + iv
  return false
}

/**
 * The next frame, from the window that shows the picture: the perform window while it is open (a
 * covered or minimised control window gets few or no frames), else this one. Each call supersedes
 * the last, so moving between windows never runs two loops.
 */
let loopTicket = 0
function nextFrame() {
  const ticket = ++loopTicket
  perform.frameWindow().requestAnimationFrame(() => {
    if (ticket === loopTicket) loop()
  })
}

function loop() {
  nextFrame()
  if (overCap(performance.now())) return
  demo.tick()
  const onset = audio.analyze()
  clock.tick(mode !== 'midi' && audio.active ? audio.features : null, mode !== 'midi' ? onset : 0)
  const m = clock.state
  screenKeys.update(m.active.keys())
  morph.tick()
  simple.tick()
  // the instrument plays what you play (every MIDI channel, the keyboard), never audio pseudo-notes;
  // its voices are per pitch, so a pitch sounds until its last player lets go
  for (const ev of m.events) {
    if (!playsInstrument(ev.source) || ev.regrow) continue
    if (ev.kind === 'on') instrument.noteOn(ev.pitch, ev.velocity)
    else if (![...m.notes.values()].some((n) => n.pitch === ev.pitch && playsInstrument(n.source))) instrument.noteOff(ev.pitch)
  }
  rec.notes(m.events) // an armed take starts on this frame's first note
  if (welcomeOn && (m.events.length > 0 || (mode !== 'midi' && audio.active))) hideWelcome()

  // auto-modulation of the shared knobs
  const beatKick = settings.beatZoom > 0 && m.beat.bpm > 0 ? settings.beatZoom * 0.25 * Math.pow(1 - m.beat.phase, 3) : 0
  const zoomTarget = g.zoom * (1 + g.zoomReact * (0.35 * m.energy + 0.18 * m.onset) + beatKick) * (1 + 0.025 * Math.sin(m.time * 0.35))
  zoomSmooth += (zoomTarget - zoomSmooth) * (1 - Math.exp(-m.dt * (zoomTarget > zoomSmooth ? 14 : 3)))
  g.zoomNow = zoomSmooth
  g.rotNow += (settings.rotSpeed * 0.6 + m.pitchBend * 0.8 + m.cc[1] * 0.5) * m.dt
  if (m.beat.barHit > 0.95 && m.beat.beat !== lastBar) {
    lastBar = m.beat.beat
    if (settings.beatPalette > 0) setPalette(settings.palette + 1)
    // typography = typed text: one word per bar from the text box
    const typed = engine?.controls.find((c) => c.key === 'text')?.value === 2
    const words = textIn.value.trim().split(/\s+/).filter(Boolean)
    if (typed && words.length && engine?.growText) engine.growText(words[textWordI++ % words.length])
  }

  fpsEma += (1 / Math.max(1e-3, m.dt) - fpsEma) * 0.05
  try {
    engine?.frame(m, g)
  } catch (err) {
    setStatus(`frame error: ${(err as Error).message}`)
  }
  rec.afterFrame() // the frame just drawn goes to the encoder, in the same task
  if (stillPending) {
    stillPending = false
    const c = stageCanvas()
    if (c)
      void snapshot(c).then((msg) => {
        setStatus(msg)
        if (msg.startsWith('saved ')) jbAfterExport()
      })
  }

  if (++hudN % 6 === 0) {
    const notes = [...m.active.values()]
      .sort((a, b) => a.pitch - b.pitch)
      .slice(0, 8)
      .map((n) => NOTE_NAMES[pitchClass(n.pitch)] + octave(n.pitch))
    $('hudNotes').textContent = notes.length ? notes.join(' ') : '–'
    meter.style.width = `${Math.round(m.energy * 100)}%`
    $('hudBpm').textContent = m.beat.bpm > 0 ? `${Math.round(m.beat.bpm)}${m.beat.source === 'clock' ? '♩' : ''}` : '–'
    $('hudFps').textContent = String(Math.round(fpsEma))
    const st = engine?.stats?.() ?? ''
    cameraLabel() // presets, random mix and MIDI can all move it
    $('hudRec').textContent = rec.hud() + (st ? ` · ${st}` : '')
    $('hudRec').classList.toggle('live', rec.busy()) // red only while a take is on
    updateTransport()
    statusLights(m)
  }
}

/** The top bar's lights: midi (a device or a held note), audio (live input), rec (red; violet while armed). */
const lights = { midi: $('ledMidi'), audio: $('ledAudio'), rec: $('ledRec') }
function statusLights(m: { active: ReadonlyMap<unknown, { source: NoteSource }> }) {
  const played = [...m.active.values()].some((n) => playsInstrument(n.source))
  lights.midi.classList.toggle('on', mode === 'midi' && (midiDevices > 0 || played))
  lights.audio.classList.toggle('on', mode !== 'midi' && audio.active && (audio.source !== 'file' || audio.playing))
  const take = rec.state()
  lights.rec.classList.toggle('on', take === 'starting' || take === 'recording' || take === 'stopping')
  lights.rec.classList.toggle('armed', take === 'armed' || take === 'counting')
}

// ---------------------------------------------------------------- url params (capture-friendly launch)
const params = new URLSearchParams(location.search)
function captureUrl(): string {
  const u = new URL(location.href)
  u.search = ''
  u.searchParams.set('ui', '0')
  if (currentPreset >= 0) u.searchParams.set('preset', String(currentPreset + 1))
  if (engine) u.searchParams.set('engine', engine.id)
  const cam = engine?.controls.find((c) => c.key === 'camMode')?.value
  if (cam !== undefined) u.searchParams.set('cam', String(cam))
  return u.toString()
}
$('copyCaptureUrl').onclick = async () => {
  const url = captureUrl()
  try {
    await navigator.clipboard.writeText(url)
    $('captureStatus').textContent = 'copied — paste into an OBS Browser Source (set its size to your output)'
  } catch {
    $('captureStatus').textContent = url
  }
}
async function applyParams() {
  const eng = params.get('engine')
  if (eng && ENGINE_META.some((e) => e.id === eng)) await selectEngine(eng)
  const p = params.get('preset')
  if (p) await loadPreset(Math.max(0, Math.min(SLOTS - 1, parseInt(p) - 1)), 0.01)
  const cam = params.get('cam')
  if (cam) ctls.get(`e:${engine?.id}:camMode`)?.set(parseInt(cam))
  const mode = params.get('mode')
  if (mode === 'mic' || mode === 'file') setMode(mode)
}

// ---------------------------------------------------------------- boot
window.addEventListener('resize', () => engine?.resize())
setupTheme(settings.theme) // set before the first paint (index.html)
document.getElementById('ver')!.textContent = 'v' + VERSION
document.title = 'Growth - JAS.BLACK'
// the panel: sections fold (desktop), show a tab at a time (the right column; a phone's whole sheet)
const sheetBody = $('sheetBody')
for (const sec of sheetBody.querySelectorAll<HTMLElement>('.sec[id]')) foldable(sec, sec.id, settings.openSecs)
setupFolds(sheetBody, settings.openSecs, save, () => search.active || 'phone' in document.documentElement.dataset)
const sheet = setupSheet($('sheet'), $('sheetGrab'))
const tabs = new Tabs($('tabs'), sheetBody, $('colRight'), settings, save)
$('tabs').addEventListener('click', () => sheet.open())
$('macroNote').textContent = TOUCH ? 'Drag a knob up or down. Double-tap puts it back.' : 'Drag or scroll a knob. Double-click or right-click puts it back.'
renderGlobalControls()
// the basics panels: views of the same registry
const simple = setupSimple({
  settings,
  save,
  setStatus,
  ctl: (id) => ctls.get(id),
  slider: widget,
  engine: () => engine,
  organism: ensureOrganism,
  apply: applyValues,
  setPalette,
  reset: resetEngine,
  source: { active: () => videoField.active },
  loadModel,
  cameraChanged: () => cameraLabel(),
})
// a search looks through every tab
search.onActiveChange = (on) => document.documentElement.toggleAttribute('data-searching', on)
renderPresets()
setMode('midi')
if (params.get('ui') === '0') setUiHidden(true) // before the engine mounts, so the panel never flashes in a capture
delete document.documentElement.dataset.capture // index.html's first-paint guard: body.hide-ui has taken over
void midi.start()
// first run: the Roots look once the engine is up — never over a capture URL or settings someone made
const launchParams = ['engine', 'preset', 'cam', 'ui'].some((k) => params.has(k))
void selectEngine(ENGINE_META.some((e) => e.id === settings.engine) ? settings.engine : 'organism')
  .then(applyParams)
  .then(() => simple.firstRun(launchParams || !organismUntouched || engine?.id !== 'organism'))
  .then(() => {
    if (!launchParams) showWelcome() // an empty stage says how to start (never over a capture URL)
  })
  .then(() => rememberDefaults()) // right-click a setting: back to how it was when the page loaded
setupResetMenu((name) => setStatus(`${name || 'setting'}: back to its default`))
piano.enabled = true
paintRangesOnInput() // the faders' green fill: every drag repaints, and the static ones start right
// debug handle (console): window.__viz.clock.state, window.__viz.audio.features, window.__viz.engine
;(window as unknown as { __viz: unknown }).__viz = {
  clock,
  audio,
  midi,
  g,
  ctls,
  recorder: rec.recorder,
  morph,
  videoField,
  audioContext,
  recordingStream,
  instrument,
  get engine() {
    return engine
  },
}
loop()
