// The panels, a tab at a time. Every section in the sheet carries data-tab. On a desktop the left
// column (the basics) shows all of its sections and the right column one tab's; on a phone the whole
// sheet shows one tab's, basics included (index.html: html[data-phone]). Both layouts keep their own
// current tab, as classes on the sections (tab-d / tab-m) and the tab buttons (on-d / on-m), so the
// CSS picks the layout and this file never asks which one is showing.
//
// Sections fold on a desktop (a click on the title); a phone shows a tab's sections whole. The
// phone's sheet is resized by its handle; a tap folds it down to its tabs and back, as in Fault.

export interface TabDef {
  id: string
  label: string
  /** a basics tab: its sections are always on show in the desktop's left column, so it has no desktop tab */
  basic?: boolean
  /** position among the desktop's tabs (the DOM order is the phone's) */
  desk?: number
}

/** Phone order: the basics on the first row of six, the fine settings on the second. */
export const TABS: readonly TabDef[] = [
  { id: 'look', label: 'look', basic: true },
  { id: 'music', label: 'music', basic: true },
  { id: 'feel', label: 'feel', basic: true },
  { id: 'camera', label: 'camera', desk: 4 },
  { id: 'shape', label: 'shape', desk: 5 },
  { id: 'record', label: 'record', basic: true },
  { id: 'grow', label: 'grow', desk: 1 },
  { id: 'species', label: 'species', desk: 2 },
  { id: 'react', label: 'react', desk: 3 },
  { id: 'light', label: 'light', desk: 6 },
  { id: 'more', label: 'more', desk: 7 },
]

export interface TabState {
  /** the right column's tab on a desktop */
  tab: string
  /** the sheet's tab on a phone */
  tabPhone: string
}

/** The first tab of `order` that has something to show, starting from `want`. */
export function pickTab(want: string, order: readonly string[], filled: ReadonlySet<string>): string {
  if (filled.has(want)) return want
  return order.find((id) => filled.has(id)) ?? want
}

export class Tabs {
  private btns = new Map<string, HTMLButtonElement>()

  constructor(
    nav: HTMLElement,
    /** holds every section (the sheet's body) */
    private root: HTMLElement,
    /** the desktop's tabbed column inside it */
    private deskCol: HTMLElement,
    private state: TabState,
    private save: () => void,
  ) {
    for (const t of TABS) {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = t.label
      b.dataset.tab = t.id
      if (t.basic) b.classList.add('basic')
      if (t.desk) b.style.order = String(t.desk)
      b.onclick = () => this.show(t.id)
      nav.appendChild(b)
      this.btns.set(t.id, b)
    }
    this.refresh()
  }

  /** Open a tab: the phone's sheet goes there, and the desktop's column when the tab has one. */
  show(id: string) {
    const t = TABS.find((x) => x.id === id)
    if (!t) return
    this.state.tabPhone = id
    if (!t.basic) this.state.tab = id
    this.save()
    this.refresh()
    this.root.scrollTop = 0
    this.deskCol.scrollTop = 0
  }

  /** Re-apply the tabs, e.g. after the pattern's own sections were rebuilt. */
  refresh() {
    const secs = [...this.root.querySelectorAll<HTMLElement>('[data-tab]')]
    const all = new Set(secs.map((s) => s.dataset.tab!))
    const desk = new Set(secs.filter((s) => this.deskCol.contains(s)).map((s) => s.dataset.tab!))
    const ids = TABS.map((t) => t.id)
    const deskOrder = TABS.filter((t) => t.desk).sort((a, b) => a.desk! - b.desk!).map((t) => t.id)
    const d = pickTab(this.state.tab, deskOrder, desk)
    const m = pickTab(this.state.tabPhone, ids, all)
    for (const s of secs) {
      s.classList.toggle('tab-d', s.dataset.tab === d)
      s.classList.toggle('tab-m', s.dataset.tab === m)
    }
    for (const [id, b] of this.btns) {
      b.classList.toggle('on-d', id === d)
      b.classList.toggle('on-m', id === m)
      b.classList.toggle('empty-d', !desk.has(id))
      b.classList.toggle('empty-m', !all.has(id))
      b.setAttribute('aria-pressed', String(id === d || id === m))
    }
  }
}

/**
 * Folding sections: a click (or Enter / Space) on a section's title folds it and the state is kept
 * under the section's data-fold key. `locked()` true (a search is showing its matches, or the phone
 * layout, which never folds) leaves the layout alone.
 */
export function setupFolds(root: HTMLElement, open: Record<string, boolean>, save: () => void, locked: () => boolean) {
  const toggle = (sum: Element) => {
    const sec = sum.parentElement
    if (!sec?.classList.contains('sec') || locked()) return
    const folded = sec.classList.toggle('folded')
    sum.setAttribute('aria-expanded', String(!folded))
    const key = sec.dataset.fold
    if (key) {
      open[key] = !folded
      save()
    }
  }
  root.addEventListener('click', (e) => {
    const sum = e.target instanceof Element ? e.target.closest('.sec > .sum') : null
    if (sum) toggle(sum)
  })
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const sum = e.target instanceof Element && e.target.matches('.sec > .sum') ? e.target : null
    if (!sum) return
    e.preventDefault()
    e.stopPropagation()
    toggle(sum)
  })
}

/** Make a section foldable under `key`, in its remembered state (open unless it was folded). */
export function foldable(sec: HTMLElement, key: string, open: Record<string, boolean>) {
  sec.dataset.fold = key
  const sum = sec.querySelector(':scope > .sum')
  const folded = open[key] === false
  sec.classList.toggle('folded', folded)
  if (sum) {
    sum.setAttribute('role', 'button')
    sum.setAttribute('tabindex', '0')
    sum.setAttribute('aria-expanded', String(!folded))
  }
}

/** The phone's sheet: drag the handle to resize it; a tap folds it down to its tabs, or opens it again. */
export function setupSheet(sheet: HTMLElement, grab: HTMLElement) {
  const FOLDED = 84 // the handle and two rows of tabs
  let y0 = 0
  let h0 = 0
  let moved = false
  grab.addEventListener('pointerdown', (e) => {
    y0 = e.clientY
    h0 = sheet.offsetHeight
    moved = false
    sheet.classList.add('dragging')
    try {
      grab.setPointerCapture(e.pointerId)
    } catch {
      // a pointer that is already gone: the drag just ends at the next pointerup
    }
  })
  grab.addEventListener('pointermove', (e) => {
    if (!sheet.classList.contains('dragging')) return
    const d = y0 - e.clientY
    if (Math.abs(d) > 4) moved = true
    if (moved) sheet.style.setProperty('--sheet', `${Math.max(FOLDED, Math.min(innerHeight * 0.8, h0 + d))}px`)
  })
  const end = () => {
    if (!sheet.classList.contains('dragging')) return
    sheet.classList.remove('dragging')
    if (!moved) {
      if (sheet.offsetHeight > FOLDED + 40) sheet.style.setProperty('--sheet', `${FOLDED}px`)
      else sheet.style.removeProperty('--sheet')
    }
  }
  grab.addEventListener('pointerup', end)
  grab.addEventListener('pointercancel', end)
  return {
    /** a folded sheet opens again (a tab was tapped) */
    open() {
      if (sheet.offsetHeight <= FOLDED + 40) sheet.style.removeProperty('--sheet')
    },
  }
}
