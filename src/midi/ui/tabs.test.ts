import { describe, expect, it } from 'vitest'
import { TABS, pickTab } from './tabs'

describe('tabs', () => {
  it('has unique ids and a desktop slot for every tab that is not a basics tab', () => {
    expect(new Set(TABS.map((t) => t.id)).size).toBe(TABS.length)
    for (const t of TABS) expect(!!t.desk).toBe(!t.basic)
    const desk = TABS.filter((t) => t.desk).map((t) => t.desk)
    expect(new Set(desk).size).toBe(desk.length)
  })
  it('keeps the wanted tab while it has sections, else the first that has', () => {
    const order = ['grow', 'species', 'more']
    expect(pickTab('species', order, new Set(['grow', 'species']))).toBe('species')
    expect(pickTab('species', order, new Set(['grow', 'more']))).toBe('grow')
    expect(pickTab('species', order, new Set())).toBe('species')
  })
})
