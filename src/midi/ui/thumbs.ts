// Tile pictures for the looks and the species: real renders of the Organism, made once by
// scripts/thumbs.mjs and kept as two sprite sheets (art/looks.webp, art/species.webp). They are
// inlined into the bundle, so the single-file build still needs nothing from the network.
//
// A sheet is a grid of square tiles in index order: looks in LOOKS order, species in SPECIES order
// (`sp:<i>`, append-only). A species appended later has no tile until the sheet is made again: it
// gets a plain dark one.

import looksSheet from './art/looks.webp?inline'
import speciesSheet from './art/species.webp?inline'

const SHEETS = {
  looks: { url: looksSheet, cols: 4, rows: 3 },
  species: { url: speciesSheet, cols: 8, rows: 5 },
} as const

/** The picture for tile `index` of a sheet, as a square element that fills its parent's width. */
export function thumb(sheet: keyof typeof SHEETS, index: number): HTMLElement {
  const s = SHEETS[sheet]
  const el = document.createElement('span')
  el.className = 'art'
  el.setAttribute('aria-hidden', 'true')
  if (index < 0 || index >= s.cols * s.rows) return el
  const col = index % s.cols
  const row = Math.floor(index / s.cols)
  el.style.backgroundImage = `url(${s.url})`
  el.style.backgroundSize = `${s.cols * 100}% ${s.rows * 100}%`
  el.style.backgroundPosition = `${s.cols > 1 ? (col / (s.cols - 1)) * 100 : 0}% ${s.rows > 1 ? (row / (s.rows - 1)) * 100 : 0}%`
  return el
}
