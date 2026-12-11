# Growth — MIDI / music visualiser

A black 3D space where every note grows an organism. Hold a key: a growth
appears and expands like roots, coral, lightning, crystal, moss… Release: it
retracts. Hold longer and it stays; tips that touch fuse. Play chords and the
growths bind into one structure. Feed it MIDI, an audio file or a microphone.

Vite + TypeScript + three (WebGPU, WebGL2 fallback). No backend.

## v0.28.0 — a perform window

- **Perform window** (the new key next to full screen in the top bar, or `M`):
  the picture alone in a window of its own, for a projector, a TV or a second
  screen, while the panel stays on your laptop. Drag the window to the other
  screen, then double-click it (or press `Enter` in it) for full screen; `Esc`
  leaves full screen.
- The picture itself moves into that window, so it renders at that screen's
  full resolution with no copy and no lag. The stage on the control window
  shows a live preview with **in the perform window** and **bring it back**.
- Keys typed while the perform window has focus still play the keyboard piano
  and run every shortcut (clear, record, still, camera, colours…). Recording
  and stills work as usual.
- The picture keeps moving even when the control window is covered or
  minimised: it takes its frames from the perform window while that is open.
- Closing the perform window (its close button, **bring it back** or `M`)
  puts the picture back on the stage; leaving the page closes it. A browser
  that blocks pop-ups says so in the status line: allow pop-ups for the page.
- Not on phones (there is no second screen to send a window to).

## v0.27.2 — growths spread out

- **Growths no longer pile into one ball.** New growths used to start only 2–3
  units apart while each one reaches 5–10, so after a minute everything had
  grown into a single dense mass. They now start about twice as far apart, so
  the music builds separate groups with dark space between them.
- **One setting for it: spread** (the **grow** tab, near the top, *how far apart
  new growths start*). It used to work only with a pitch layout; now it sets the
  distance for every new growth, chords included. The default is 2 (it was 1);
  **Neural** uses 4, so its neurons stand apart like a network. Lower it to pack
  growth together again; the slider now goes to 6.
- The other settings that pull growth together are unchanged: **grow together**
  (start on or near what is already there), **harmony** (notes of a chord root
  side by side) and **pitch layout**.
- Browsers that had the old spread of 1 get the new one once; a spread you set
  yourself is kept. The look pictures were made again.

## v0.27.1 — the JAS.BLACK family links

- **The JAS.BLACK eye** at the right-hand end of the top bar, as in the other
  JAS.BLACK tools: one key with the animated eye. Click it for a small menu:
  **Stay in the loop** (leave an email to hear when a new tool or a big update
  comes out; sent to jas.black only when you press *join*, and nothing is
  fetched when the page loads, so the offline file stays offline), **Support
  on Ko-fi** and **jas.black** (both open in a new tab). Esc or a click
  outside closes it. Typing in the email box never plays the keyboard piano or
  a shortcut. Hidden with the rest of the panel in full screen and in a
  `?ui=0` capture.
- **"Tag @jas___black"**: after your 2nd saved recording or still, and then
  every 5th, a small note in the corner says that if you post it, tag
  @jas___black. It closes by itself after 9 s. No watermark is ever added.

## v0.27.0 — twelve looks, pictures of every shape, grow forever

- **Twelve looks**, made to differ as much as they can — each has its own
  shapes, its own colours and its own way of answering a note:
  **Neural** (thin glowing wires; the look a first visit starts in), **Roots**
  (hanging amber roots), **Coral** (stubby pink branches), **Garden** (ferns,
  vines and moss in greens), **Crystal** (purple spines), **Frost** (fine white
  ice), **Sparks** (showers of gold points that are gone when the note ends),
  **Magma** (glowing orange blocks with dark, cooled patches), **Liquid**
  (glossy blobs), **Jelly** (soft glowing bells and fans that keep
  drifting when the music is quiet), **Silk** (ribbons) and **Chrome** (mirror
  metal coils). The pictures on the look buttons are real renders of each look
  playing the demo tune.
- **Webs and Webs (night) are no longer looks.** Their parts are still ordinary
  settings (the *Flight* camera, the *haze* sky, the *threads* and *chrome*
  shapes, *debris*), so a save can still build them. A browser that was left on
  a Webs look opens in Neural.
- **A picture of every shape.** In the **species** tab each of the 40 shapes is
  a small render of what it grows (a three-note chord, in plain grey), with its
  name under it. Lit tiles are switched on.
- **Grow forever is the default.** *Bounds* now starts at **none — grow
  forever** instead of holding growth inside a sphere; the **Framed** camera
  (the default) keeps the whole thing in view as it spreads. Browsers that had
  the old default, or were left on the Webs flight camera, get the new ones
  once.
- **The demo goes quiet when you leave.** Switching tabs, minimising the window
  or leaving the page used to leave the demo's last note sounding for as long as
  the page stayed in the background; now its notes end at once, and the tune
  carries on when you come back.

## v0.26.0 — one layout, a phone layout, a demo, warmer defaults

- **One layout.** The **easy | console** switch is gone. The left column holds
  the basics, top to bottom: **Music**, **Look**, **Feel**, **Camera**, **Shape**,
  **Record**. The right column holds the detailed settings behind seven tabs:
  **grow**, **species**, **react**, **camera**, **shape**, **light**, **more**.
  A click on a panel's title folds it; **find a setting…** searches every tab.
- **Phones.** The picture stays on top with the on-screen keys under it; the
  settings sit in a sheet below, one tab at a time (the basics on the first row
  of tabs, the detailed settings on the second). Drag the sheet's handle to make
  it taller or shorter; tap the handle to fold it down to its tabs. In landscape
  the sheet stands to the right of the picture.
- **A first visit moves.** An empty stage says *Play music. Watch it grow.* with
  two buttons: **play the demo** (a built-in tune that plays the keys, in any
  look; you can play along) and **open a song**. The first note takes the card
  away. **demo** in the top bar starts and stops the tune at any time.
- **Top bar:** **open music**, **demo**, **clear**, **rec**, full screen, light /
  dark. One full-screen button replaces *perform*, *hide* and *full*
  (`Enter`, `F2` and `` ` `` still work).
- **Plainer words.** Each setting shows a short name with its explanation in
  small print under it, and each group starts with a line on what it is for
  (Species → **Shapes**, React → **Beat & bass**, Notes → **Each note**, Look →
  **Surface & light**, Stems → **Song parts**).
- **Your saves** (in Look): click an empty slot to save, a full one to load;
  Shift+click or press and hold to save over it. A loaded save lights the look
  it was made from.
- **Removed, because each did the same as something else:** the numbered steps,
  the second 3D-model and record buttons, the material quick row, the *output*
  panel (its settings are in Record), *camera lock* and *next camera* buttons
  (`V` and `C` still do it) and the engine / input / zoom / version read-outs
  under the stage.
- **Cut for good**, to keep one thing done well:
  - the four older patterns (reaction–diffusion, branching, cells, crystal) and
    their number keys `1`–`5`; Growth is the Organism. A save made with one of
    them says so and can be saved over.
  - **mirror folds**, which only those patterns used.
  - **WHIP casting** and **webcam gestures** (neither had been tested since
    v0.15). Sending the picture to OBS with **copy capture URL** stays. The
    folder build loses an 11 MB gesture library and the page's script is
    about a tenth smaller.
  - the developer folders `docs/v19-dist` and `docs/v20-plan` (still in the
    repository's history).
- **Defaults.**
  - Growth keeps its light and colour as it ages: **highlight new / dim old**
    0.5 → 0.3, **age grading** 0.6 → 0.25, **tone mapping** ACES → neutral
    (ACES greyed saturated colours).
  - **Roots** is warm amber and brown (it had gone grey toward the top);
    **Coral** is pink, coral and gold (it had washed out to cream).
  - Browsers that saved the old defaults get the new ones once; values you set
    yourself are kept.

## v0.25.0 — three distinct organic looks, an easy 3D upload

- **Roots, Coral and Neural no longer look alike.** Each has its own colour world
  (new palettes **earth**, **reef** and **synapse**) and its own habit:
  - **Roots**: gnarled and earthy, thick at the base and splitting into fine hair
    roots; warm browns, matte, dim tips.
  - **Coral**: chunky, stiff, upright and knobbly, with a polyp texture, in reef
    magenta, coral pink, peach and gold.
  - **Neural**: fine long axons with bright cell bodies in electric blue; strong,
    fast pulses of light run along them.
  These three keep most of their colour as growth ages (less **age grading**), so
  they stay distinct after a minute of playing.
- **Uploading a 3D model:** a **3D model** button in step 1 (Source), next to
  video / camera / picture. `.glb`, `.gltf`, `.obj` or `.stl`; dropping the file
  anywhere on the page does the same. The music then grows over the model's
  surface; the loaded model shows under the buttons with **remove**. Step 5's button
  is now **grow on 3D model**. A file that is not a model says so.

## v0.24.2 — smaller rings, growths spread out

- **Smaller shock rings:** the rings of light that spread from a note's flare are
  half as wide by default. New control **ignition: shock ring size** (console →
  Notes, or search "ring"); **ignition: shock ring** next to it sets how often and
  how bright they are (0 = off).
- **Growths spread out** instead of piling up in the middle: **cohesion** 0.35 → 0.1
  (fewer notes graft onto existing growth) and **harmony** 0.6 → 0.3 (chords root
  less tightly together). Measured with chord bursts like an audio file's onsets:
  roots sit about 25% further apart and half as many overlap. Both are still in
  console → Growth if you want the denser, fused look back. Browsers that saved
  the old defaults get the new ones once; values you set yourself are kept.

## v0.24.1 — the keys make a sound

Playing now sounds by default (the **keys** instrument, an electric piano), on
the on-screen keyboard, the computer keyboard and MIDI alike. The speaker key at
the left of the keyboard mutes it and brings back the last instrument; console →
**Play → instrument** picks another sound. On iPhone the first tap already sounds,
also with the ringer switch on silent.

## v0.24.0 — an on-screen keyboard, and phones

- **A keyboard under the stage**, playable with a mouse or fingers: several
  notes at once, slide across the keys for a glissando, and the lower on a key
  you touch, the louder the note. It fits as many keys as the width allows (about
  1½ octaves on a phone, 3 on a desktop), starts at the computer keyboard's octave
  (‹ › or Z / X move both) and lights every note held from any source. Switch it
  off with **keys** in Source.
- **Phones and tablets:** the stage and the keyboard stay pinned at the top while
  the panels scroll under them, also with the phone on its side. In **perform** on
  a touch screen the keyboard stays at the bottom, so you can keep playing (it is
  never in a `?ui=0` capture).

## v0.23.2 — an icon and a link preview

Growth now has its own icon in browser tabs, bookmarks and on phone home
screens, and links to growth.jas.black show a preview card (a grown organism
and the GROWTH wordmark) when pasted into chats and social posts.

## v0.23.1 — no camera punch by default

The camera no longer punches in on every hit. **kick** (React group in the
console) now starts at 0 in every look; dial it back up for that effect.
Browsers that saved the old setting are switched off once.

## New in v0.23.0 — a new look for the controls

The interface now belongs to the same family as Code Painter (paint.jas.black)
and SnipSnap (snap.jas.black): a dark hardware console with LED keys, an
**easy | console** switch, numbered steps on the left (source, look tiles,
response knobs, camera, draw a source, export), the visual in a framed stage
with a green status line, and a light/dark theme. **perform**, F2 or ` still
give a full-screen stage with no controls.

## Since v0.22.0 — Flight on any look, music breath

- **Flight with every look:** pick the **Flight** camera (Simple mode's camera
  menu, or camera 11) with Roots, Coral, Neural, Crystal, Liquid or Silk and
  the look stays itself — black space, its species and materials — while the
  camera flies on through it: each note grows ahead of you, in view, a held
  note keeps reaching ahead, a release retracts like anywhere else, and what
  the camera has passed is retired, so it never ends. Nothing grows in
  silence. Choosing a look while flying keeps flying.
- **Music breath** (Notes section, *music breath*, 0–1, default 0.55; the
  Reaction macro scales it): every strand and shape reaches out with the music
  and draws back toward its roots when it goes quiet — fast in on a note, slow
  out over about half a second. The notes you are holding stay out; grafted
  growth draws back with the branch it stands on; soft surfaces swell and
  shrink with it; tip markers go with their ends. It runs in the growth shader,
  in every look and camera mode.

## New in v0.22.0 — Webs

A new look modelled on a "piano webs" reference: the camera flies forward through
an endless tangle of fine wires, chrome ribbons and tumbling debris in a bright,
hazy world with light at the end of the tunnel. Notes grow strands and ribbons
ahead of you; the flight speeds up with the music. Click **Webs** or **Webs
(night)** in Simple mode, or pick the **Flight** camera with any look. Details
in "The Webs look" below. Also: stills taken with bloom on are now always the
current frame (a 2x still used to be an upscaled 1x).

## New in v0.21.0 — an obvious music visualiser

- **Notes ignite**: every note flares at its root with a shock ring, the
  first segments lunge out, and growth follows a per-note envelope (strike,
  pluck, swell, pad). Tips glint on release.
- **Conduction**: each note sends a wave of light root to tip through its own
  branches, in its own colour; chords make separate waves, held notes
  shimmer. Old growth cools to bark and a passing pulse relights it.
- **Director camera** (camera 10): shots cut on the bar; a build pushes in, a
  drop hard-cuts to wide, a breakdown drifts close. The song's energy arc
  also drives bursts, glow and bloom (Song response).
- **Macros**: Reaction, Energy, Complexity, Motion, Chaos — one knob moves
  many settings around the current look, MIDI-learnable, saved in presets.
- **Light**: ACES tone mapping, a rim light in each plant's colour, HDR tips
  and bloom on by default; adaptive quality steps down bloom, then
  resolution, on slow machines (never during a recording); optional 60/30
  fps cap.
- **Pitch and harmony in space**: layouts (strata: bass roots low, melody
  high; helix; circle of fifths), consonant notes graft together, chords
  root as one cluster, soft and strong notes look different.
- Fixes: chord notes that grafted onto a neighbour grew nothing; instance
  updates could be lost before upload (branches rendered black); a macro
  base bug on fresh settings. 91 unit tests (`yarn test`).

## New in v0.20.0

v0.15.1–v0.19.0 were built outside this repo by patching the compiled bundle.
v0.20.0 brings all of it back into the TypeScript source (details and the
analysis behind it are in the repository's history, `docs/v20-plan/` before v0.26), and fixes what those releases broke:

- **Recording** is WebCodecs again: H.264 + AAC MP4 with the index at the front
  (or VP9 + Opus WebM), a fixed 1080p / 1440p / 4K frame, constant frame rate
  and audio that cannot be dropped. Opens in Quick Look, QuickTime, VLC and
  Resolve. Input-only or full-mix audio, 30 / 60 fps, save-while-recording.
- **Growth no longer stalls**: a few held notes used to freeze at a third of
  the budget; tips now wait for room instead of dying.
- **Much lighter per frame**: only changed instances are uploaded to the GPU.
- **Simple mode** (default): six looks, Surprise me, growth / detail /
  sensitivity sliders, camera and source choices. Advanced shows everything.
- **Framed camera** (default) keeps the growth in view and clear of the panel;
  lock, calm, tip glide, cinematic tour, wide pulse, screen bounce, Shift+middle
  pan.
- **Music response**: new growth is highlighted as it appears, an audio
  sensitivity setting, sharper onsets, MIDI sustain pedal / all-notes-off /
  every channel / clock fixes.
- **Picture, video and camera tracing** (face-on, double-sided, no lost tips),
  **13 soft species**, **10 animated materials**, **custom tip shapes**
  (PNG / OBJ), settings search, F2 or ` to hide the UI.

## Run

```sh
yarn            # install
yarn dev        # http://localhost:5180
yarn build      # dist/ + dist/growth-visualiser-vX.html (single file) + growth-visualiser-vX.zip
```

Chrome, Edge or Brave (2023+) on macOS or Windows use WebGPU. Safari 26+ and
current Firefox fall back to WebGL2 (slower). Safari has no Web MIDI: use an
audio file, the microphone or the computer keyboard there.

## What is in the panel

The top bar keeps **open music**, **demo**, **clear**, **rec**, the perform
window, full screen and light / dark in reach. The left column holds the basics: **Music** (where the
music comes from), **Look** (the looks, colours and your eight saves), **Feel**
(five knobs), **Camera**, **Shape** (a picture, video, camera or 3D model to
grow over) and **Record**. The right column holds every other setting behind
tabs: **grow**, **species**, **react**, **camera**, **shape**, **light** and
**more** (wild life, speed, the whole picture's zoom and fading, extras such as
sound-back and the MIDI map, OBS capture, shortcuts). On a phone the same
panels sit in a sheet under the picture, one tab at a time.


- **Input:** Web MIDI (hot-plug), computer keyboard as a piano (`A`…`K` white,
  `W`…`U` black, `Z`/`X` octave, Shift = full velocity), audio files (drop one
  or many on the page for a playlist that auto-advances; shift-drop appends),
  a playlist you can click through, mic / line in with a device picker (a loopback device such as BlackHole on
  macOS or VB-Cable on Windows feeds any desktop app in), or **tab / system
  audio**: Chrome captures another tab, so the Spotify web player or YouTube
  drive the visuals with no extra software (Windows can also share system
  audio with the whole screen). Audio is analysed for energy, bands, chroma and
  onsets; onsets become pseudo notes. **Stems** (audio mode) splits drums /
  bass / voice / other with their own detectors.
- **React** — what makes it an obvious music visualiser. A master
  *intensity*, then: *swell* (every growth thickens on the bass and on hits —
  a vertex push along the normal in the shader, so it costs nothing), *music
  breath* (in Notes: branches reach out with the music and draw back toward
  their roots in the quiet, also in the shader), *flash*
  (every surface lights up its own colour on hits), *kick* (the camera punches
  in), *shake* (the camera trembles with the bass) and *growth speed follows
  the energy*. Hits come from audio onsets, beats while music is playing, and
  every note you play.
- **Model moves to the music:** *breathe* swells the whole model; *ripple*,
  *boil*, *spikes* and *explode* displace its vertices along smooth normals,
  driven by bass, energy, mids, treble or hits, with an amount slider. Growth
  in skin / nerves mode rides the moving surface, and containment follows it
  (the BVH is refitted each frame). Models up to 150k vertices morph; bigger
  ones still breathe.
- **Organism:** species as picture tiles, each a render of the shape (bacteria, roots, fungi, lightning,
  rocks, crystals, spirals, corals, staghorn coral, sea fan, tree, slime mould,
  moss, anemone, vines, fern, antlers, neuron, snowflake, veins, kelp,
  stalactites, stalagmites, brambles, and the soft and chrome shapes) picked by note / octave / random /
  cycle; cohesion (spawn near, graft onto, pull together); organism size;
  *bounds* (none — grow forever, the default — or a soft sphere of the organism
  size); shell boundary
  (sphere, cube, torus, cylinder, cone, capsule, octahedron, knot, or any
  number of loaded GLB / OBJ / STL models — each one you load joins the list;
  looks: invisible, faint / plain / glowing wireframe, glass, solid,
  silhouette, points; a *shell cycle* swaps shape and size every N seconds,
  optionally waiting for the next bar); *contain* mode bounces growth inside, *skin* mode grows
  it over the surface so the object is slowly built as the song develops,
  with coverage % in the HUD; *nerves* mode grows neurons and veins just under
  the skin with signals pulsing outward along them; a rigged GLB plays its
  animation (free-running or beat-synced) and every growth rides the surface
  vertex it grew from); camera (orbit, weave through, tunnel, drift inside,
  sit inside, chase the newest growth) with a *camera follows new growth*
  amount that keeps the focus where segments are appearing, and growth that
  can spawn along the camera path; wild (mutants, style shifts,
  bursts, sway, pulse); beat lock; light reaction; bloom; environment
  (floor / cave / shadows); physics (droop, wind); seasons; nested organisms;
  typography (chord names or typed words as letterforms); a timed *cycle*
  that every N seconds resets, reverses (everything retracts, then regrows) or
  sheds the oldest half; auto quality;
  *segment budget* — the instance buffers start at 20k and double on demand up
  to this slider (250k max), geometry detail dropping as they grow, so the
  scene is limited only by what you set and what the GPU can draw; *new
  segments per second* and *growths building at once* pace how fast it fills;
  *recycle* —
  near that limit the oldest growths retire (dimmed, visibly unwinding), as
  many at once as it takes to free segments as fast as they are created, so
  new growth never stops;
  *growth shader* (20 procedural TSL surface materials — stripes, marble,
  cells, lava, iridescent, hologram, toon, chrome, neon, x-ray, fire… all
  music-reactive) and *environment shader* (starfield, nebula, gradient,
  grid horizon, aurora, deep sea sky spheres). Both run on WebGPU and the
  WebGL2 fallback; add your own in `src/midi/shaders.ts`.
- **Performing:** 8 preset slots with a 2 s morph (click / shift+click /
  `Shift+1…8` / MIDI program change), MIDI CC learn (Shift+right-click a control,
  move a knob; a plain right-click puts any setting back to its default), tempo from onsets or MIDI clock with beat-sync options,
  `R` record (start now, after a 3 s countdown, or on the next note). Frames
  are encoded with WebCodecs the moment they are drawn and written into a
  proper container: MP4 (H.264 High + AAC, index at the front, even
  dimensions, constant 30 fps) opens in Finder Quick Look, QuickTime, VLC,
  Premiere and Resolve; WebM (VP9 + Opus) has cues and a duration. A take
  carries everything you hear — the input, the instrument you play and the
  sound-back. Browsers without WebCodecs fall back to MediaRecorder. `Q`
  still (`Shift+Q` 2×), a built-in
  polyphonic instrument (pluck, pad, bass, bell, organ, strings, lead, keys)
  that plays your MIDI / keyboard notes, middle-drag orbit / right-drag pan /
  wheel zoom,
  sound-back plucks.
- **Keys:** `Enter` full screen · `M` perform window · `F2` or `` ` `` hide the panels ·
  `Esc` show them · `Tab` next control · `Backspace` clear · `[` `]` colours ·
  `Space` play/pause · `R` record · `Q` still · `C` camera · `V` hold the view ·
  `↑` `↓` zoom · `Shift`+`1`…`8` your saves. Shortcuts and the keyboard piano work whenever you are not
  typing in a text field (a focused slider keeps its arrow keys). **Find a
  setting** at the top of the panel filters it down to matching controls.

## Haze, flight and debris

Until v0.27 these came together as the **Webs** look: a flight through an
endless tangle in a pale haze. The look is gone; its parts are ordinary
settings that mix with any look:

- the **Flight** camera (the Camera panel's style list, or camera 11: wander,
  bank, music response). Notes grow ahead of the camera, pitch sets where round
  the tunnel, and the flight speeds up with the energy, tempo and hits. The
  *ambient web* and *ribbons* that fill the tunnel are off unless you switch
  them on, and appear only while something sounds.
- the **haze** sky (environment shader: colour, glow, speed lines, atmosphere,
  reflections, with mist, dusk and ink presets),
- the **threads** and **chrome** shapes, and **debris** (drifting flakes and
  ash).

The ambient web and the debris are the first things adaptive quality thins out
on a slow machine.

## Video or a picture as a guide

A camera, a video file (mp4, mov, webm) or a still picture can steer the
growth. Load one from the Input section or drop it on the page, then open the
**Video** section:

- **depth** turns the picture into a height field and growth rides its relief,
  so a lit subject on a darker background gets growth crawling over its form.
- **lines** runs a Sobel pass and growth follows the edges — the line-art idea:
  tips travel along a contour and are drawn toward stronger ones.
- **depth + lines** does both, and new growth starts on the subject rather than
  in empty space.
- **mimic** is for a picture: growth starts on its lines, follows them, and the
  linework stands proud of the relief so the drawing reads in 3D from any
  angle. The HUD shows how much of the picture has been drawn. Play, and the
  image emerges over time.

Sliders set the picture's size, how deep the relief is, how hard growth clings
to the lines and to the surface, and whether the picture itself shows behind.

Honest about the depth: real monocular depth estimation needs a ~50 MB network.
This uses blurred luminance as the height field, which reads as relief for a lit
subject but is a look, not a measurement — a white wall behind a dark coat will
read "closer" than the coat. The line following is genuine edge detection and
works on any footage. Everything runs on a 192 px working copy of the frame at
about 30 Hz, so it costs well under a millisecond.

## A projector or second screen

Open the **perform window** (`M`), drag it to the other screen and double-click
it for full screen. The panel stays where you are; your keys, MIDI and music
keep driving the picture.

## Syphon / Spout / NDI out

Browsers cannot publish Syphon or Spout textures, so capture the page:

1. OBS → add a **Browser Source** with the capture URL from the panel
   (`copy capture URL`; it looks like `…/?ui=0&preset=1&cam=0`), sized to
   your output. OBS's Chromium has no WebGPU, so the page runs on its WebGL2
   fallback there.
2. Send it on: Windows **obs-spout2** plugin → Spout; macOS an OBS Syphon
   output plugin, or **DistroAV** (NDI) → the NDI Syphon app. Resolume,
   TouchDesigner and MadMapper accept NDI directly.

URL parameters: `ui=0` bare page, `preset=N` load slot N,
`cam=0…11` camera mode, `mode=file|mic` input.

Settings persist in `localStorage` (`midiviz_settings_v3`, presets in
`midiviz_presets_v1`). Version lives in `src/midi/version.ts`.

## Layout

```
index.html              page + panel markup
src/midi/main.ts        wiring: inputs, panel, presets, CC learn, record, loop
src/midi/music.ts       shared MusicState + beat tracker
src/midi/input*.ts      Web MIDI / keyboard piano / audio analysis (+ stems)
src/midi/engines/       organism.ts (species table, growth model) and its feature modules in organism/
src/midi/*.ts           beat, presets, recorder, synth (sound-back), demo (the built-in tune)
src/midi/ui/            tabs and the phone sheet, knobs, on-screen keys, theme
scripts/                release.mjs (single file + zip), launch.py (local server for the folder version)
```
