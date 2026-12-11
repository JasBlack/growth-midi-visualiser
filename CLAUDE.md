# CLAUDE.md — Growth (MIDI / music visualiser)

## What it is

Growth is a browser-based, live music visualiser for performance and recording. Notes (MIDI,
computer keyboard, or onsets detected in audio) grow organic 3D structures — roots, coral, neurons,
crystals, soft ribbons — that extend while a note is held, retract on release, fuse into larger
organisms, and visibly react to the music (ignition flares, light pulses along branches, breathing
reach, director camera cuts). It runs entirely client-side, works offline as a single HTML file, and
records clean MP4/WebM in the browser.

## Tech stack

- **TypeScript 5.8 + Vite 6** (`vite.config.ts`: `base: './'`, `three` aliased to `three/webgpu`).
- **three.js r185** — `WebGPURenderer` with automatic **WebGL2 fallback** (`forceWebGL` when
  `navigator.gpu` is missing), **TSL** node materials for all shaders, `RenderPipeline` + BloomNode.
- **three-mesh-bvh** — fast raycasts against loaded 3D models (shell/skin modes).
- **mp4-muxer / webm-muxer** + **WebCodecs** — recording (H.264+AAC MP4 or VP9+Opus WebM).
- **Vitest 3** — unit tests for pure logic (`src/**/*.test.ts`, Node environment).
- Web MIDI, Web Audio (AudioWorklet PCM tap), File System Access (optional streaming of recordings).
- Package manager: **Yarn 1** (`packageManager: yarn@1.22.22`). No backend, no database.

## Folder structure

```
index.html                    UI markup + CSS, inline (JAS.BLACK console look, docs/ui-ref/DESIGN.md): top bar,
                              basics column (left), stage well, tabbed settings column (right); on a phone
                              (html[data-phone], set by a head script) the same sections sit in a pull-up
                              sheet under the stage, one tab at a time
src/vite-env.d.ts
src/midi/
  main.ts                     app wiring: inputs, panel/widgets, ctls map, presets + morph, CC learn,
                              recording/stills, render loop, URL params, window.__viz debug handle
  engine.ts                   Engine interface the Organism implements (controls, frame, …)
  engines/
    organism.ts               OrganismEngine — the only engine (~3.1k lines): species table, plants/
                              segments/tips, growth/retract/fusion, instanced meshes, render
    organism/                 feature modules plugged into OrganismEngine via feature.ts hooks:
      types.ts feature.ts       shared types; OrganismFeature hook interface
      pacing.ts uploads.ts      segment credits (newest note first); dirty-range GPU uploads
      camera.ts bounce.ts       CameraRig: modes 0–11 (9 Framed = default, 10 Director, 11 Flight); screen bounce
      ignition.ts conduction.ts note-on flares/rings/lunge/envelopes; light waves root→tip (GPU)
      breath.ts song.ts         music breath (reach expands/contracts with music); energy-arc scene response
      layout.ts                 pitch → space layouts, harmony-driven grafting
      reference.ts              picture / video / camera reference growth
      soft.ts                   13 soft deforming species + chrome ribbon/coil surfaces
      tips.ts                   tip markers (built-in shapes, PNG/OBJ upload)
      quality.ts                adaptive quality tiers
      haze.ts flight.ts debris.ts  high-key haze world, flight content, debris particles (the former "Webs" look)
  shaders.ts materials.ts     TSL growth/env shaders, reactify() (swell/flash/emphasis/rim/breath/fog)
  music.ts beat.ts arcs.ts    MusicClock/MusicState, tempo tracking, energy arcs (build/drop/breakdown)
  inputMidi.ts inputAudio.ts  Web MIDI + keyboard piano; audio file/mic/tab input, onset detection, stems
  audioCtx.ts pcmTap.ts       one shared 48 kHz AudioContext, recording buses, AudioWorklet PCM tap
  recorder.ts recordUi.ts     WebCodecs recorder (CFR, fixed capture size), Output panel logic
  looks.ts simpleUi.ts macros.ts   the twelve authored looks, the basics panels (look / feel / camera / shape), macro knobs
  demo.ts                     the built-in demo tune (pushes notes into the clock like the keyboard)
  performWindow.ts            the perform window: the engine's canvas moves into a pop-up for a projector; stage preview, key forwarding
  ui/                         dom.ts (LED-key state, fader fill) knob.ts (LED-ring knob over a range input)
                              theme.ts (light/dark) reset.ts (right-click a setting: back to its default)
                              thumbs.ts + art/ (look and species tile pictures: two sprite sheets) toast.ts
                              tabs.ts (tabs, folding sections, the phone's sheet) label.ts (name + small print)
                              pianoKeys.ts (on-screen keyboard under the stage: touch/mouse, multi-finger, glissando)
                              familyLinks.ts (JAS.BLACK family links: the eye key in the top bar opens a menu with the updates
                              sign-up → jas.black/subscribe.php on submit only, Ko-fi and jas.black; jbAfterExport() after each
                              saved take / still; markup + CSS .jb-* in index.html)
  keys.ts panelSearch.ts storage.ts presets.ts synth.ts videoField.ts color.ts version.ts
public/                       copied to dist/ as is: og.jpg (1200×630 link-preview card), favicon-32.png,
                              apple-touch-icon.png; the SVG icon is inline in index.html (works offline)
scripts/
  release.mjs                 builds single-file HTML + README.txt + launchers + zip (Node zlib)
  thumbs.mjs                  renders the look and species tile pictures from the built app (Playwright)
  launch.py                   local static server used by the shipped start scripts (port 8765)
  test-server.py              test helper: static server + POST /?name=… to save uploaded recordings
docs/
  FEATURES.md                 full user-facing feature guide and release notes
  ui-ref/                     the JAS.BLACK console look (DESIGN.md)
  webs-ref/                   reference frames + plan for the flight / haze work (the former Webs look)
```

## Commands

```sh
yarn              # install
yarn dev          # dev server, http://localhost:5180 (.claude/launch.json runs this)
yarn build        # tsc --noEmit + vite build + scripts/release.mjs
yarn test         # vitest run (~2 s, 131 tests)
yarn run check    # tsc + vitest  (note: bare `yarn check` is Yarn 1's own integrity command)
yarn preview      # serve the built dist/
```

`yarn build` outputs `dist/` (folder build), `dist/growth-visualiser-v<version>.html` (single file)
and `growth-visualiser-v<version>.zip` in the project root (gitignored).

## Deployment

No server-side component. Hosted at https://growth.jas.black via GitHub Pages:
`.github/workflows/pages.yml` builds `dist/` on every push to `main` (Pages source = GitHub Actions,
custom domain set in repo Settings → Pages; DNS is a `growth` CNAME → `jasblack.github.io`).
Also distributed as the release zip / single HTML file that users open locally
(double-click, or the bundled `start-mac.command` / `start-windows.cmd`, which run `launch.py` on
`http://localhost:8765/`). Any static host works (built with relative `base: './'`); it must be HTTPS
or localhost because MIDI, microphone, camera and screen capture need a secure context. For live
shows it is captured into OBS as a Browser Source (`?ui=0` hides the panel; "copy capture URL" in the
panel).

## Environment variables / secrets

None. The app reads no env vars and has no API keys. `.env.example` exists only to document that.
Settings are made in the panel at runtime and kept in `localStorage`.

## Current status (v0.28.0, 2026-12-11)

**Works (verified in Chrome on Windows):** Organism engine with the v0.26 looks (Roots, Coral, Neural,
Crystal, Liquid, Silk); one panel (basics + tabs), settings search, macros, presets,
MIDI CC learn; MIDI + keyboard + audio file/mic/tab input; note ignition, conduction pulses, music
breath, Director and Flight cameras; picture/video reference growth; soft species, materials, tip
shapes; recording — ffprobe-verified H.264 High 1920×1080, moov-first, exact CFR 30 fps, AAC 48 kHz;
stills; adaptive quality; WebGL2 fallback spot-checked; 131 unit tests pass. v0.26's layout (desktop,
phone portrait and landscape), demo tune and new defaults, and v0.27's twelve looks (Garden, Frost,
Sparks, Magma, Jelly and Chrome are new), tile pictures and grow-forever default, and v0.28's perform window (WebGL2 only: WebGPU resets under
software rendering, so the canvas moving to another window on WebGPU is untested) were checked in
headless Chromium only (software rendering).

**Known issues:**
- Small dark notches where tube segments join — very visible up close in Flight. Planned fix:
  seamless mitered tubes.
- The lightning species renders as strings of points, not continuous bolts (the Sparks look is built
  on that). The chrome ribbon species is faint in its species tile.
- Music breath can draw large structures back to their core in quiet passages (tune the `breath`
  control or `BREATH_ARC` in shaders.ts).
- 1440p60 recording exceeds some machines' encoders (frames dropped; reported in the status line).

**Not verified:** the phone layout on a real phone (iOS Safari, Android Chrome); macOS (Quick Look playback of recordings, start-mac.command, audio sync with the
Mac AAC encoder), real MIDI hardware (sustain pedal, DAW clock, hot-unplug), Safari/Firefox beyond the
WebGL2 spot checks.

**Unfinished / next:** seamless tubes; GPU-compact segments, shader-side motion, a scene bank with a
crossfader, a perform HUD. `organism.ts` is still large; new work
should go into `organism/` feature modules.

## Decisions, gotchas, context

- **Owner's aesthetic rules:** organic growth, never kaleidoscopic/mirror-symmetric/uniform; black
  space is the default (the Webs look is the bright exception); every feature optional via controls;
  must stay light enough for a weak laptop; growth must always follow the music (nothing grows in
  silence; released notes retract unless lignified). When given a visual reference, apply its
  behaviour to the existing looks rather than building a separate world.
- **Indices are append-only:** species (`sp:<i>`), camera modes (`camMode` 0–11), growth shaders,
  palettes and env shaders are stored by index in presets/settings — never reorder; append new ones.
- **Persistence:** `localStorage` keys `midiviz_settings_v3` and `midiviz_presets_v1`; writes go
  through `storage.ts` (never throws). Looks reset a base set of controls (`LOOK_BASE` in looks.ts).
- **Family rules (Nov 2026):** one interface purple, `--accent2: #8b6cff` (knob LEDs, saved-preset
  LEDs, CC tags, MIDI-learn glow; green `#39ff88` stays); palettes, look art and icons keep their own
  colours. The case's dot grid is the family tile (16 px, a 32 px PNG per theme as `--dotgrid` in
  index.html, never a CSS gradient). **Right-click any setting resets it**: registry widgets (faders,
  knobs, switches, lists) go back to the control's default via `resetCtl` in main.ts and
  **Shift+right-click stays MIDI learn**; every other setting (input mode, pattern, camera style, toggle
  keys, selects, checkboxes) goes back to its state when the page loaded (`ui/reset.ts`). Looks, draw-a-
  source intents, the tabs, the seek bar and action keys keep the browser menu
  (`data-noreset`). Under the stage, the family key-hint bar (`.keys`, as in Align): real shortcuts
  only, hidden on touch phones and narrow screens.
- **Keys (as in Fault):** a key's label sits in the middle (`.key` `align-items: center`), an LED-carrying text key has
  its LED just left of the label; icon keys (`.key.ico`) keep theirs on top. On a desktop the top bar's keys are the family size (34 px, 10 px type,
  as in Fault), the eye 25 px inside its key; 32 / 24 on phones. Every family tool's top bar matches (`family eye key` CSS).
- **One layout (v0.26):** there is no easy / console split and there are no numbered steps. Every
  panel is a `<section class="sec panel" data-tab="…">` inside `#sheetBody`; `ui/tabs.ts` marks the
  current tab for the desktop (`tab-d` / `on-d`) and the phone (`tab-m` / `on-m`) at once and the CSS
  picks (`html[data-phone]` vs `html:not([data-phone])`), so no script asks which layout is showing.
  Engine control groups map to tabs and plain titles in `GROUP_TAB` / `GROUP_INFO` (main.ts); a control
  label is split into a name and small print by `ui/label.ts` (" — " or a trailing "(…)"), so write
  new labels that way. A new setting goes into an existing tab; do not add a second button for
  something a panel already does.
- **First run:** the first look in `LOOKS` (Neural), a welcome card on the empty stage and the demo
  tune (`demo.ts`); a stored look that no longer exists is replaced by it too. *Bounds* defaults to
  "none — grow forever" and the camera to Framed (`open27` in main.ts migrates old browsers once).
  The demo's held notes end on `pagehide` / a hidden tab (a hidden tab pauses the clock that would
  have ended them).
  Defaults are judged with the demo playing: a look must be worth looking at after 20 s of it.
  Palette values are **linear light** (they display much paler than the numbers read), species
  `brighten` mixes toward white, and tone mapping is neutral by default (ACES greys saturated colour).
- **Spread (v0.27.2):** `layoutSpread` (label "spread") scales where every new growth roots: free
  roots, chord tones and the pitch layouts (`SPREAD` = 2 in layout.ts; Neural 4). At 1 roots landed
  2–3 units apart while one growth reaches 5–10, so everything fused into one ball. Judge spacing
  with the demo playing for 20 s. `spread272` migrates a stored 1 once.
- **Looks (v0.27):** twelve in `looks.ts`, each with its own species, first palette and behaviour
  (looks.test.ts enforces no shared species and unique first palettes); Webs and Webs (night) were
  removed as looks, the haze / flight / debris controls stay. White growth blows out fast (Frost holds
  glow, bloom and exposure down). The tile pictures are real renders in two sprite sheets
  (`src/midi/ui/art/looks.webp` 4×3, `species.webp` 8×5), inlined with `?inline` so the single file
  stays offline. After changing a look or appending a species: `yarn build && node scripts/thumbs.mjs
  [looks|species] && yarn build` (needs Playwright; update the rows in `ui/thumbs.ts` if a sheet grows).
- **Perform window (v0.28):** `performWindow.ts` opens a same-origin pop-up (`window.open('', 'growth-perform')`,
  must run inside the click / key press) and moves the engine's canvas into it with `engine.setHost(el)`
  (the GPU context goes with the element; `pixelMax` reads the host window's devicePixelRatio). While it
  is open the render loop runs on the pop-up's `requestAnimationFrame` (`nextFrame()` in main.ts; a
  ticket stops two loops running), so a covered control window does not freeze the show. Keys in the
  pop-up are re-dispatched on the main window (Enter = its full screen, Esc stays the browser's). The
  stage previews it with `canvas.captureStream(30)`. Pop-up `pagehide` (and a 500 ms `closed` check)
  bring the canvas home; a GPU-reset remount re-adopts (`engineMounted`). A take's `outSize` still wins.
- **Versioning:** bump `src/midi/version.ts` AND `package.json` by hand per release; tag `vX.Y.Z`.
- **GPU uploads:** instance data is uploaded via coalesced dirty ranges (`organism/uploads.ts`).
  Never call `clearUpdateRanges()` on ranges three hasn't uploaded yet — that bug made branches
  render black. `StorageInstancedBufferAttribute` is used only on WebGPU (uniform path caps at 64 KB).
- **Recording:** must stay WebCodecs + muxer (frame n stamped n/fps, fixed capture size, AudioWorklet
  PCM). An earlier MediaRecorder version produced fragmented, variable-frame-rate files that Quick
  Look/VLC/Resolve rejected.
- **Bloom / stills:** `RenderPipeline` renders the scene pass once per animation frame unless forced;
  stills therefore render explicitly (see `ensureBloom` in organism.ts).
- **Testing in an automated/hidden browser:** a hidden tab pauses `requestAnimationFrame`. Drive
  frames by hand via the debug handle: `__viz.clock.tick(null,0); __viz.renderer?._nodes?.nodeFrame?.update?.();
  __viz.engine.frame(__viz.clock.state, __viz.g)`; play notes with `KeyboardEvent` keydown/keyup on
  `window` (keys a…k, `shiftKey: true`). Recording needs a visible tab (real rAF).
- **Single-file HTML must work offline:** no CDNs or runtime fetches (the AudioWorklet is inlined
  via a Blob URL).
- **Dev environment so far:** Windows 11, Git Bash; expect CRLF warnings from git.
- **History:** v0.15.1–v0.19.0 were made outside this repo by patching the minified bundle; v0.20.0
  ported all of it back into TypeScript. Commit messages record why each change was made.
- **Cut in v0.26 (do not bring back without being asked):** the four older patterns
  (reaction-diffusion, branching, cells, crystal) with the pattern picker and mirror folds, WHIP
  casting, webcam gestures (MediaPipe) and the developer folders `docs/v19-dist` and `docs/v20-plan`.
  All of it is in git history before v0.26.0. Stored settings from those features are dropped on load
  (`uiMode`, `symmetry`, `castUrl`); a preset saved with a removed pattern says so instead of loading.
