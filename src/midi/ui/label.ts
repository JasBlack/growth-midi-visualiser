// A control's label, split for the panel: the name in front, the small print (what it does, its
// units, "0 = off") on a quieter line under it. The engines write one long label per control
// ("cohesion (spawn near / graft onto / pull together)"); MIDI learn and the search still use it whole.

/** the text after a colon is small print only when it is this long: "soft: wave amplitude" stays a name */
const LONG = 44

/** [name, small print] ('' when the label is only a name). */
export function splitLabel(label: string): [string, string] {
  const s = label.trim()
  // "kick — the camera punches in on hits"
  const dash = s.indexOf(' — ')
  if (dash > 0) return [s.slice(0, dash), s.slice(dash + 3)]
  // "decay (0 = accumulate)": a bracket that runs to the end
  const par = s.indexOf(' (')
  if (par > 0 && s.endsWith(')')) {
    const name = s.slice(0, par)
    const rest = s.slice(par + 2, -1)
    // "conduction: each note sends light … (0 = off)": the sentence after the colon is small print too
    const colon = name.indexOf(': ')
    if (colon > 0 && name.length - colon - 2 >= LONG) return [name.slice(0, colon), `${name.slice(colon + 2)} (${rest})`]
    return [name, rest]
  }
  const colon = s.indexOf(': ')
  if (colon > 0 && s.length - colon - 2 >= LONG) return [s.slice(0, colon), s.slice(colon + 2)]
  return [s, '']
}
