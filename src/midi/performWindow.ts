// The perform window: the picture alone in a window of its own, for a projector or a second screen,
// while the panel stays on the laptop. The engine's canvas itself moves into that window (no copy:
// full resolution, that screen's pixel ratio, no lag) and the stage here shows a live preview of it.
// Keys typed while the perform window has focus play and run shortcuts as they do here; Enter or a
// double-click there toggles its full screen. Closing it (or M, or "bring it back") returns the
// picture to the stage.
//
// While it is open the render loop runs on the perform window's frames (main.ts frameWindow), so a
// covered or minimised control window does not stop the show.

import type { Engine } from './engine'

export interface PerformHost {
  engine(): Engine | null
  /** the engine's canvas now */
  canvas(): HTMLCanvasElement | null
  stage: HTMLElement
  setStatus(s: string): void
  /** opened or closed: the button lights, the render loop moves to the other window's frames */
  changed(open: boolean): void
}

const NAME = 'growth-perform'
const HINT_MS = 6000

const STYLE = `
html, body { margin: 0; height: 100%; background: #000; overflow: hidden; }
#host { position: fixed; inset: 0; }
#host canvas { display: block; width: 100%; height: 100%; }
body.idle, body.idle * { cursor: none; }
#hint {
  position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); max-width: min(560px, calc(100% - 32px));
  padding: 9px 13px; border-radius: 9px; background: rgba(12, 12, 14, .78); color: #e4e4e1; text-align: center;
  font: 11px/1.6 ui-monospace, 'SF Mono', Menlo, Consolas, monospace; letter-spacing: .02em;
  transition: opacity .6s; pointer-events: none;
}
#hint.off { opacity: 0; }
#hint b { color: #39ff88; font-weight: 600; }
`

const HINT =
  'Drag this window to the projector or second screen, then <b>double-click</b> it (or press <b>Enter</b>) for full screen. ' +
  'Your keys still play here. Close this window to bring the picture back.'

export class PerformWindow {
  private win: Window | null = null
  private box: HTMLElement | null = null
  private stream: MediaStream | null = null
  private hintT = 0
  private idleT = 0
  private watch = 0

  constructor(
    private host: PerformHost,
    private out: { panel: HTMLElement; video: HTMLVideoElement },
  ) {
    // leaving the page leaves no orphan window holding a dead canvas
    window.addEventListener('pagehide', () => this.close())
  }

  get isOpen(): boolean {
    return !!this.win && !this.win.closed
  }

  /** The window whose frames drive the render loop: the perform window while it is open. */
  frameWindow(): Window {
    return this.isOpen ? this.win! : window
  }

  toggle() {
    if (this.isOpen) this.close()
    else this.open()
  }

  /** Bring the perform window forward (Enter on the control window while it is open). */
  focus() {
    this.win?.focus()
  }

  open() {
    if (this.isOpen) {
      this.win!.focus()
      return
    }
    // must run inside the click / key press: a window opened later is a blocked pop-up
    const w = window.open('', NAME, 'popup,width=960,height=540')
    if (!w) {
      this.host.setStatus('The browser blocked the perform window: allow pop-ups for this page, then try again')
      return
    }
    try {
      this.box = this.build(w)
    } catch {
      // a window of that name we cannot write to (it went somewhere else): start over
      w.close()
      this.host.setStatus('The perform window could not open — try again')
      return
    }
    this.win = w
    if (!this.adopt()) {
      this.close()
      return
    }
    this.out.panel.hidden = false
    this.host.changed(true)
    this.host.setStatus('Perform window open: drag it to the projector, double-click it for full screen')
    // a window closed with its own close button: pagehide normally says so; this is the backstop
    window.clearInterval(this.watch)
    this.watch = window.setInterval(() => {
      if (this.win && this.win.closed) this.restore()
    }, 500)
  }

  close() {
    const w = this.win
    if (!w) return
    this.restore()
    if (!w.closed) w.close()
  }

  /** The engine was mounted again (a GPU reset): its new canvas goes to the perform window too. */
  engineMounted() {
    if (this.isOpen) this.adopt()
  }

  /** Move the engine's canvas into the perform window and start the preview. False when it failed. */
  private adopt(): boolean {
    const e = this.host.engine()
    const box = this.box
    if (!e?.setHost || !box) {
      this.host.setStatus('The picture cannot move to another window here')
      return false
    }
    try {
      e.setHost(box)
    } catch (err) {
      e.setHost(this.host.stage)
      this.host.setStatus(`The perform window could not take the picture (${(err as Error).message})`)
      return false
    }
    this.startPreview()
    return true
  }

  /** The picture comes home: canvas back on the stage, preview off, the loop back on this window's frames. */
  private restore() {
    if (!this.win) return
    this.win = null
    this.box = null
    window.clearInterval(this.watch)
    window.clearTimeout(this.hintT)
    window.clearTimeout(this.idleT)
    this.stopPreview()
    this.out.panel.hidden = true
    try {
      this.host.engine()?.setHost?.(this.host.stage)
    } catch {
      /* the engine is being replaced; the new one mounts on the stage */
    }
    this.host.changed(false)
    this.host.setStatus('The picture is back on the stage')
  }

  /** The stage shows what the perform window shows (a stream of the moved canvas: no second render). */
  private startPreview() {
    this.stopPreview()
    const c = this.host.canvas()
    if (!c?.captureStream) return
    try {
      this.stream = c.captureStream(30)
      this.out.video.srcObject = this.stream
      void this.out.video.play().catch(() => {})
    } catch {
      this.stream = null // no preview: the label still says where the picture is
    }
  }

  private stopPreview() {
    for (const t of this.stream?.getTracks() ?? []) t.stop()
    this.stream = null
    this.out.video.srcObject = null
  }

  /** The perform window's page: a black box for the canvas, a hint, and the forwarding of keys. */
  private build(w: Window): HTMLElement {
    const d = w.document
    d.head.innerHTML = `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${STYLE}</style>`
    d.title = 'Growth — perform' // after the head is written (it would wipe the title)
    d.body.className = ''
    d.body.innerHTML = `<div id="host"></div><div id="hint">${HINT}</div>`
    const box = d.getElementById('host')!
    const hint = d.getElementById('hint')!
    const showHint = (ms: number) => {
      if (d.fullscreenElement) return
      hint.classList.remove('off')
      window.clearTimeout(this.hintT)
      this.hintT = window.setTimeout(() => hint.classList.add('off'), ms)
    }
    showHint(HINT_MS)
    const fullScreen = () => {
      if (d.fullscreenElement) void d.exitFullscreen().catch(() => {})
      else void d.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})
    }
    w.addEventListener('dblclick', fullScreen)
    d.addEventListener('fullscreenchange', () => {
      hint.classList.toggle('off', !!d.fullscreenElement)
      this.host.engine()?.resize()
    })
    w.addEventListener('resize', () => this.host.engine()?.resize())
    w.addEventListener('mousemove', () => {
      d.body.classList.remove('idle')
      window.clearTimeout(this.idleT)
      this.idleT = window.setTimeout(() => d.body.classList.add('idle'), 2000)
      showHint(3000)
    })
    // the keys play and run shortcuts here as on the control window: each press is handed to it
    const forward = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return // the browser leaves full screen
      if (e.key === 'Enter') {
        if (e.type === 'keydown' && !e.repeat) fullScreen()
        e.preventDefault()
        return
      }
      const copy = new KeyboardEvent(e.type, {
        key: e.key,
        code: e.code,
        location: e.location,
        repeat: e.repeat,
        shiftKey: e.shiftKey,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        metaKey: e.metaKey,
        bubbles: true,
        cancelable: true,
      })
      if (!window.dispatchEvent(copy)) e.preventDefault()
    }
    w.addEventListener('keydown', forward)
    w.addEventListener('keyup', forward)
    // a key let go while the perform window is not looking never sends its keyup: release them all
    w.addEventListener('blur', () => window.dispatchEvent(new Event('blur')))
    w.addEventListener('pagehide', () => this.restore())
    return box
  }
}
