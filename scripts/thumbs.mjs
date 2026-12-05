// Tile pictures for the looks and the species: real renders of the app, written as the two sprite
// sheets src/midi/ui/art/looks.webp and species.webp (ui/thumbs.ts shows them).
//
//   yarn build && node scripts/thumbs.mjs            both sheets
//   node scripts/thumbs.mjs looks | species          one of them
//
// Run it again after a look changes or a species is appended (then also set the sheet's rows in
// ui/thumbs.ts), and rebuild. It needs Playwright with its Chromium (not a dependency of the app:
// `npx playwright install chromium` once, or a global install). It serves dist/ itself, renders in
// software so every machine gives the same pictures, and takes about ten minutes.
//
// Species: one species switched on, a three-note chord held for a few seconds in a plain grey
// palette with the flares turned down, so the tile shows the shape. Looks: the look as it is, with
// the demo tune playing. Each render is cropped to what grew and squared.

import { createServer } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { createRequire } from 'node:module'

// require, not import: a global Playwright (NODE_PATH) is found that way too
const { chromium } = createRequire(import.meta.url)('playwright')

const DIST = 'dist'
const ART = 'src/midi/ui/art'
const SIZE = 520 // the render, square
const which = process.argv[2] ?? 'all'

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' }
const server = createServer(async (req, res) => {
  try {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '') || 'index.html'
    const body = await readFile(join(DIST, path))
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body)
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const url = `http://127.0.0.1:${server.address().port}/?ui=0`

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
const open = async () => {
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => console.log('page error:', e.message))
  await page.goto(url)
  await page.waitForFunction(() => window.__viz?.engine, null, { timeout: 60000 })
  await page.waitForTimeout(1500)
  return page
}
const shot = async (page) => (await page.locator('#stage').screenshot({ timeout: 60000 })).toString('base64')

/** Crop each render to what grew, square it, lay the tiles out in a grid and return the sheet as WebP. */
async function sheet(page, shots, cols, px, level) {
  const b64 = await page.evaluate(
    async ({ shots, cols, px, level }) => {
      const rows = Math.ceil(shots.length / cols)
      const out = document.createElement('canvas')
      out.width = cols * px
      out.height = rows * px
      const g = out.getContext('2d')
      g.fillStyle = '#000'
      g.fillRect(0, 0, out.width, out.height)
      g.imageSmoothingQuality = 'high'
      for (let i = 0; i < shots.length; i++) {
        const img = new Image()
        img.src = 'data:image/png;base64,' + shots[i]
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        const cg = c.getContext('2d', { willReadFrequently: true })
        cg.drawImage(img, 0, 0)
        const d = cg.getImageData(0, 0, c.width, c.height).data
        // what grew: everything brighter than a fifth of the brightest part (a glow's haze and stray
        // specks are not the shape), and of that the middle 99% each way
        const luma = new Float32Array(c.width * c.height)
        let max = 1
        for (let o = 0; o < luma.length; o++) {
          const l = 0.299 * d[o * 4] + 0.587 * d[o * 4 + 1] + 0.114 * d[o * 4 + 2]
          luma[o] = l
          if (l > max) max = l
        }
        const floor = Math.max(26, max * 0.2)
        const xs = new Uint32Array(c.width)
        const ys = new Uint32Array(c.height)
        let lit = 0
        for (let y = 0; y < c.height; y++)
          for (let x = 0; x < c.width; x++)
            if (luma[y * c.width + x] > floor) {
              xs[x]++
              ys[y]++
              lit++
            }
        const span = (counts) => {
          const cut = lit * 0.005
          let a = 0, b = counts.length - 1
          for (let n = 0; a < b && (n += counts[a]) <= cut; a++);
          for (let n = 0; b > a && (n += counts[b]) <= cut; b--);
          return [a, b]
        }
        const [x0, x1] = lit ? span(xs) : [0, c.width]
        const [y0, y1] = lit ? span(ys) : [0, c.height]
        const s = Math.max(120, Math.max(x1 - x0, y1 - y0) * 1.2)
        const cx = (x0 + x1) / 2
        const cy = (y0 + y1) / 2
        // faint species (bolts, threads) come up to the brightness of the rest
        g.filter = level ? `brightness(${Math.min(3, 245 / max)})` : 'none'
        g.drawImage(c, cx - s / 2, cy - s / 2, s, s, (i % cols) * px, Math.floor(i / cols) * px, px, px)
      }
      const blob = await new Promise((ok) => out.toBlob(ok, 'image/webp', 0.82))
      const bytes = new Uint8Array(await blob.arrayBuffer())
      let bin = ''
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
      return btoa(bin)
    },
    { shots, cols, px, level },
  )
  return Buffer.from(b64, 'base64')
}

async function species() {
  const page = await open()
  const names = await page.evaluate(() => {
    const set = (k, v) => window.__viz.ctls.get('e:organism:' + k)?.set(v)
    const sel = document.getElementById('palette')
    sel.value = String([...sel.options].findIndex((o) => o.textContent === 'mono'))
    sel.dispatchEvent(new Event('change'))
    // a plain, even picture: no rings or flashes over the shape, old growth keeps its light
    const base = { thickness: 2.5, species: 0, shader: 0, camMode: 9, orbit: 0.5, bounds: 1, igniteRing: 0, ignite: 0.3, flash: 0.2, pulse: 0.3, shake: 0, musicFocus: 0, ageGrade: 0, breath: 0, glow: 1, bloom: 0.3, rim: 0.9, toneMap: 3, exposure: 1.5, tipBrightness: 0.8, conduct: 0.3, lignify: 0.5, sustain: 0.5, cohesion: 0.35, harmony: 0.6, layout: 0, envShader: 0, debris: 0, flightFill: 0, flightRibbons: 0 }
    for (const [k, v] of Object.entries(base)) set(k, v)
    return window.__viz.engine.controls.filter((c) => /^sp:\d+$/.test(c.key)).map((c) => c.label)
  })
  const shots = []
  for (let i = 0; i < names.length; i++) {
    await page.evaluate((i) => {
      for (const c of window.__viz.engine.controls) if (/^sp:\d+$/.test(c.key)) window.__viz.ctls.get('e:organism:' + c.key).set(c.key === 'sp:' + i ? 1 : 0)
    }, i)
    await page.keyboard.press('Backspace')
    await page.waitForTimeout(300)
    for (const k of 'adg') {
      await page.keyboard.down(k)
      await page.waitForTimeout(250)
    }
    await page.waitForTimeout(4000)
    shots.push(await shot(page))
    for (const k of 'adg') await page.keyboard.up(k)
    console.log(`species ${i}: ${names[i]}`)
  }
  await writeFile(`${ART}/species.webp`, await sheet(page, shots, 8, 96, true))
  await page.close()
  console.log(`${ART}/species.webp: ${names.length} tiles, 8 columns (rows in ui/thumbs.ts: ${Math.ceil(names.length / 8)})`)
}

async function looks() {
  const page = await open()
  const ids = await page.evaluate(() => [...document.querySelectorAll('#looks button[data-look]')].map((b) => b.dataset.look))
  const demo = (on) =>
    page.evaluate((on) => {
      const b = document.getElementById('demoBtn')
      if ((b.getAttribute('aria-pressed') === 'true') !== on) b.click()
    }, on)
  const shots = []
  for (const id of ids) {
    await page.evaluate((id) => document.querySelector(`#looks button[data-look="${id}"]`).click(), id)
    await page.waitForTimeout(400)
    await page.keyboard.press('Backspace')
    await demo(true)
    await page.waitForTimeout(20000)
    shots.push(await shot(page))
    await demo(false)
    console.log(`look: ${id}`)
  }
  await writeFile(`${ART}/looks.webp`, await sheet(page, shots, 4, 160, false))
  await page.close()
  console.log(`${ART}/looks.webp: ${ids.length} tiles, 4 columns (rows in ui/thumbs.ts: ${Math.ceil(ids.length / 4)})`)
}

try {
  if (which === 'all' || which === 'species') await species()
  if (which === 'all' || which === 'looks') await looks()
} finally {
  await browser.close()
  server.close()
}
