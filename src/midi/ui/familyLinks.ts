// The JAS.BLACK family links at the right-hand end of the top bar: one key with the animated eye,
// opening a menu that holds the Updates sign-up (posting to jas.black/subscribe.php), Support on
// Ko-fi and jas.black. The markup and CSS live in index.html (.jb-menu-wrap). Plus jbAfterExport(): the "tag @jas___black" message after
// some saved recordings and stills. Nothing here touches the network until the form is submitted,
// so the offline single file fetches nothing at load.

const SLUG = 'growth'
const OPENED = Date.now() // the sign-up's 3-second spam trap counts from page load

export function setupFamilyLinks() {
  const btn = document.getElementById('jbEyeBtn')
  const pop = document.getElementById('jbMenu')
  const form = document.getElementById('jbUpdForm') as HTMLFormElement | null
  const mail = document.getElementById('jbUpdMail') as HTMLInputElement | null
  const go = document.getElementById('jbUpdGo') as HTMLButtonElement | null
  const note = document.getElementById('jbUpdNote')
  if (!btn || !pop || !form || !mail || !go || !note) return
  const NOTE = note.textContent ?? ''
  const open = (on: boolean) => {
    pop.hidden = !on
    btn.setAttribute('aria-expanded', String(on))
    if (on) {
      note.textContent = NOTE
      note.className = 'jb-pop-note'
    }
  }
  btn.addEventListener('click', (e) => {
    e.stopPropagation()
    open(pop.hidden)
  })
  document.addEventListener('pointerdown', (e) => {
    const t = e.target as Node | null
    if (!pop.hidden && !pop.contains(t) && t !== btn && !btn.contains(t)) open(false)
  })
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !pop.hidden) {
        open(false)
        btn.focus()
      }
    },
    true,
  )
  // links close the menu
  pop.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => open(false)))
  // keep typing in the box from reaching the tool's keyboard shortcuts
  pop.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') e.stopPropagation()
  })
  pop.addEventListener('keyup', (e) => e.stopPropagation())
  // Kit: once jas.black has the sign-up, the browser sends it to Kit's form the way Kit's own hosted
  // form does, which sends the double opt-in email (Kit's API adds people without it).
  async function jbKit(email: string, source: string): Promise<{ status?: string; url?: string; blocked?: boolean } | null> {
    const kf = new FormData()
    kf.append('email_address', email)
    kf.append('fields[source]', source)
    kf.append('tags[]', '26946511')
    try {
      const kr = await fetch('https://app.kit.com/forms/10283940/subscriptions', { method: 'POST', body: kf, headers: { Accept: 'application/json' } })
      return await kr.json()
    } catch {
      return null
    }
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (!mail.checkValidity() || !mail.value.trim()) {
      note.textContent = 'Please check your email address.'
      note.className = 'jb-pop-note err'
      return
    }
    const fd = new FormData()
    fd.append('email', mail.value.trim())
    fd.append('into[]', 'tools')
    fd.append('from', SLUG)
    fd.append('t', String(OPENED))
    fd.append('website', '')
    go.disabled = true
    try {
      const r = await fetch('https://jas.black/subscribe.php', { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; kit?: boolean }
      if (r.ok && j.ok) {
        const k = j.kit ? await jbKit(String(fd.get('email')), SLUG) : null
        if (k && k.blocked) {
          const a = document.createElement('a')
          a.href = 'https://jas-black.kit.com/list'
          a.target = '_blank'
          a.rel = 'noopener'
          a.textContent = 'confirm here'
          note.textContent = 'Nearly there: your browser blocked the list service, so please '
          note.append(a, '.')
          note.className = 'jb-pop-note ok'
          mail.value = ''
          go.disabled = false
          return
        }
        if (k && k.status === 'quarantined' && /^https:\/\/app\.kit\.com\//.test(k.url || '')) {
          const a = document.createElement('a')
          a.href = k.url!
          a.target = '_blank'
          a.rel = 'noopener'
          a.textContent = 'confirm you’re human'
          note.textContent = 'Nearly there: '
          note.append(a, ' and you’re in.')
          note.className = 'jb-pop-note ok'
          mail.value = ''
          go.disabled = false
          return
        }
        note.textContent = ''
        note.className = 'jb-pop-note ok'
        mail.value = ''
        // double opt-in: Kit has just emailed them; the menu stays open until they press Got it
        const b = document.createElement('b')
        b.textContent = 'Almost in.'
        const line = document.createElement('span')
        line.className = 'jb-okline'
        line.textContent = 'I just sent you an email. Click “Yes, add me” to join the list.'
        const got = document.createElement('button')
        got.type = 'button'
        got.className = 'jb-go jb-got'
        got.textContent = 'Got it'
        got.addEventListener('click', () => {
          open(false)
          btn.focus()
        })
        note.append(b, line, got)
      } else {
        note.textContent = j.error || 'That didn’t work. Please try again in a moment.'
        note.className = 'jb-pop-note err'
      }
    } catch {
      note.textContent = 'That didn’t work. Try again, or join at jas.black.'
      note.className = 'jb-pop-note err'
    }
    go.disabled = false
  })
}

// The message after an export: call jbAfterExport() once each time a recording or still has been
// saved. Shown on the 2nd export and then every 5th (2, 7, 12, ...), for 9 s, closable.
let tagT = 0
export function jbAfterExport() {
  let n = 0
  try {
    n = (+(localStorage.getItem('jb-exports') ?? 0) || 0) + 1
    localStorage.setItem('jb-exports', String(n))
  } catch {
    n = 2
  }
  if (n < 2 || (n - 2) % 5) return
  let el = document.getElementById('jbTag')
  if (!el) {
    const tag = document.createElement('div')
    tag.id = 'jbTag'
    tag.className = 'jb-tag'
    tag.setAttribute('role', 'status')
    tag.innerHTML =
      '<span>If you post it, tag <b>@jas___black</b>. I love seeing what people make, and I repost my favourites.</span><button type="button" aria-label="Close">×</button>'
    tag.querySelector('button')!.onclick = () => {
      tag.classList.add('out')
      setTimeout(() => (tag.hidden = true), 300)
    }
    document.body.appendChild(tag)
    el = tag
  }
  const shown = el
  shown.hidden = false
  shown.classList.remove('out')
  clearTimeout(tagT)
  tagT = window.setTimeout(() => {
    shown.classList.add('out')
    setTimeout(() => (shown.hidden = true), 300)
  }, 9000)
}
if (typeof window !== 'undefined') (window as unknown as { jbAfterExport: typeof jbAfterExport }).jbAfterExport = jbAfterExport
