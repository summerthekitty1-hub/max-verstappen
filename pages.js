/* Behaviour for the On track, Off track and Calendar pages. */
;(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]
  const { still, make, arrow, socials } = Shell
  const clamp = v => Math.min(1, Math.max(0, v)), range = (v, a, b) => clamp((v - a) / (b - a)), ease = x => x * x * (3 - 2 * x)
  const body = document.body

  Shell.loader($('.lead'), body.dataset.label)
  if (!still && window.Lenis) {
    const smooth = window.smoothSite = new Lenis({ autoRaf: true, lerp: .09, smoothWheel: true, prevent: () => body.classList.contains('menu') })
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); smooth.scrollTo(a.hash, { duration: 1.2 }) }))
  }
  const panel = Shell.footer($('footer'))
  startContours(still)
  $$('.btn:not(#menuBtn):not(.store):not(.cnav .btn)').forEach(b => b.insertAdjacentHTML('beforeend', arrow))

  // Menu
  const menu = $('#overlay'), burger = $('#menuBtn')
  menu.querySelector('.socials').innerHTML = socials.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')
  function open(on) {
    body.classList.toggle('menu', on)
    burger.setAttribute('aria-expanded', on)
    burger.setAttribute('aria-label', on ? 'Close menu' : 'Open navigation menu')
    menu.hidden = !on
    $('main').inert = $('footer').inert = on
    if (on) menu.querySelector('a').focus({ preventScroll: true })
  }
  burger.onclick = () => open(menu.hidden)
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { open(false); burger.focus() } })
  const pics = $$('.menuPics img')
  $$('.menuLinks nav a').forEach((a, i) => a.addEventListener('mouseenter', () => pics.forEach((p, j) => p.classList.toggle('selected', i === j))))

  // Race details from the calendar
  const today = new Date().toISOString().slice(0, 10)
  let at = agenda.findIndex(r => r.end >= today)
  if (at < 0) at = agenda.length - 1
  const next = agenda[at], round = r => races.indexOf(r) + 1
  $$('[data-next]').forEach(e => { e.textContent = next.city })
  $$('[data-round]').forEach(e => { e.textContent = next.series ? '24 hours' : 'Rnd. ' + round(next) })
  $$('[data-intro]').forEach(e => { e.textContent = next.series ? 'First up is a 24-hour race in Daytona. Then the Formula 1 season starts in Bahrain in March.' : 'Pick a circuit below or see the full list.' })
  $$('[data-when]').forEach(e => { e.textContent = `${next.name} · ${next.date}` })
  $$('[data-route]').forEach(e => { e.innerHTML = `<path d="${next.d}"/>` })
  const born = new Date(1997, 8, 30), now = new Date()
  const age = now.getFullYear() - born.getFullYear() - (now < new Date(now.getFullYear(), 8, 30) ? 1 : 0)
  $$('[data-age]').forEach(e => { e.textContent = age + ' y.o' })

  // The next race, with tickets
  const card = $('.nextrace')
  if (card) {
    const go = next.start && new Date(next.start), facts = [['When', next.date + ' 2027'], ...(go ? [['Starts', go.toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + ' your time']] : []), ...(next.facts || [['Race', 'Round ' + round(next) + ' of ' + races.length]])]
    const link = (url, text, cls) => `<a class="btn ${cls}" href="${url}" target="_blank" rel="noopener">${text}</a>`
    card.innerHTML = `<div><small>Next race · ${next.series || 'Formula 1'}</small><h2>${next.title || next.name + ' <em>Grand Prix</em>'}</h2><dl>${facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="buy">${link(maxTickets, 'Max’s official tickets', 'hot')}${next.tickets ? link(next.tickets, next.city + ' tickets', '') : ''}</p>${next.tickets ? `<p class="fine">Max’s own ticket site sells his Formula 1 grandstands. ${next.city} sells tickets for this race itself.</p>` : ''}</div><svg viewBox="4 4 134 80" aria-hidden="true"><path d="${next.d}"/><path class="run" pathLength="1" d="${next.d}"/></svg>`
    if (location.hash === '#next') requestAnimationFrame(() => card.scrollIntoView())
  }

  // Countdown to the start of race day
  const clock = $('.clock')
  if (clock) {
    const goal = new Date(next.start || next.end + 'T00:00:00').getTime(), two = n => String(n).padStart(2, '0')
    const tick = () => {
      const s = Math.max(0, Math.floor((goal - Date.now()) / 1000))
      for (const [k, v] of [['d', Math.floor(s / 86400)], ['h', Math.floor(s / 3600) % 24], ['m', Math.floor(s / 60) % 60], ['s', s % 60]]) clock.querySelector(`[data-${k}]`).textContent = two(v)
    }
    tick(); setInterval(tick, 1000)
  }

  // Circuit viewer
  const viewer = $('.cframe')
  if (viewer) {
    const paths = viewer.querySelectorAll('.ctrack path'), box = viewer.querySelector('.ctrack')
    let shown = at
    const show = i => {
      shown = (i + agenda.length) % agenda.length
      const r = agenda[shown]
      paths.forEach(p => p.setAttribute('d', r.d))
      viewer.querySelector('.cname span').textContent = r.city
      viewer.querySelector('.cdate').textContent = r.date
      viewer.querySelector('.cround').textContent = r.series ? r.name + ' · ' + r.series : r.name + ' Grand Prix'
      viewer.querySelector('.cnum').textContent = `${shown + 1}/${agenda.length}`
      viewer.querySelector('.clink').href = raceLink(r)
      if (!still) box.animate([{ opacity: 0, scale: .86 }, { opacity: 1, scale: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' })
    }
    const [prev, forward] = viewer.querySelectorAll('.cnav button')
    prev.onclick = () => show(shown - 1); forward.onclick = () => show(shown + 1)
    viewer.addEventListener('pointermove', e => { const b = viewer.getBoundingClientRect(); box.style.setProperty('--tx', (e.clientX - b.left) / b.width - .5); box.style.setProperty('--ty', (e.clientY - b.top) / b.height - .5) })
    show(at)
  }
  function edge() {
    const e = $('.cedge')
    if (!e) return
    const w = e.clientWidth, h = e.clientHeight, x = Math.min(w * .055, 90), y = h * .52, r = 9, phone = innerWidth <= 760, l = phone ? 0 : x
    e.firstElementChild.setAttribute('d', phone ? `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`
      : `M${l + r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - 190}Q${w} ${h - 180} ${w - 8} ${h - 173}L${w - 78} ${h - 118}Q${w - 86} ${h - 112} ${w - 86} ${h - 102}V${h - r}Q${w - 86} ${h} ${w - 86 - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${y + 60}Q0 ${y + 50} 8 ${y + 44}L${l - 8} ${y + 8}Q${l} ${y + 2} ${l} ${y - 8}V${r}Q${l} 0 ${l + r} 0Z`)
  }

  // Full race list
  const list = $('.rounds2')
  if (list) list.innerHTML = agenda.map(r => `<a class="${r === next ? 'now' : ''}" href="${raceLink(r)}" target="_blank" rel="noopener"><small>${r.series || 'R' + String(round(r)).padStart(2, '0')}</small><svg viewBox="0 0 144 84" aria-hidden="true"><path d="${r.d}"/></svg><b>${r.name}<span>${r.city}${r === next ? ' · Next race' : ''}</span></b><time datetime="${r.end}">${r.date}</time>${arrow}</a>`).join('')

  // Statements appear word by word
  const says = $$('[data-words]').map(h => {
    const text = h.textContent
    h.innerHTML = text.split(' ').map(w => { const e = w[0] === '*'; w = w.replace(/\*/g, ''); return `<span class="w">${e ? `<em>${w}</em>` : w}</span>` }).join(' ')
    return { h, words: [...h.children], pic: h.parentElement.querySelector('.float') }
  })
  // Numbers count up once
  const seen = new IntersectionObserver(list => list.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) return
    seen.unobserve(target)
    const end = +target.dataset.count, start = performance.now(), time = 1100
    ;(function step(t) { const p = clamp((t - start) / time); target.textContent = Math.round(end * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(step) })(start)
  }), { threshold: .25 })
  if (!still) $$('[data-count]').forEach(n => seen.observe(n))

  const rise = $$('.feat>*,.headrow,.years tr,.results tbody tr,.statrow h2,.more>*')
  if (!still) rise.forEach(e => e.classList.add('rise'))
  const lead = $('.top2.on .lead'), full = $('.fullshot'), fullPic = full && full.firstElementChild
  let queued = false
  function frame() {
    queued = false
    const h = innerHeight, read = says.map(s => [s.h.getBoundingClientRect(), s.words.map(w => w.offsetTop)]), lifts = still ? [] : rise.map(e => e.getBoundingClientRect().top), f = full && full.getBoundingClientRect()
    const dark = $$('.dark').some(e => { const r = e.getBoundingClientRect(); return r.top < 44 && r.bottom > 44 }) || (f && f.top < 44 && f.bottom > 44)
    body.classList.toggle('inverse', !!dark)
    body.classList.toggle('v2moved', scrollY > h * .25)
    if (!still) {
      says.forEach((s, k) => {
        const [r, tops] = read[k]
        if (r.top > h * 1.2 || r.bottom < -h * .4) return
        s.words.forEach((w, i) => w.style.setProperty('--h', 1 - ease(range(h - r.top - tops[i] * .8 - i * 5, h * .08, h * .42))))
        if (s.pic) s.pic.style.setProperty('--p', (h / 2 - (r.top + r.height / 2)) / h * -1)
      })
      rise.forEach((e, i) => { const v = 1 - ease(range(h * 1.02 - lifts[i], 0, h * .26)); if (e._v !== v) { e._v = v; e.style.setProperty('--h', v) } })
      if (lead) lead.style.setProperty('--p', clamp(scrollY / h))
      if (f && f.top < h && f.bottom > 0) fullPic.style.setProperty('--p', (h - f.top) / (h + f.height))
      const b = panel.getBoundingClientRect()
      if (b.top < h) panel.style.setProperty('--rise', 1 - ease(range(h - b.top, h * .2, b.height)))
    }
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame) } }
  const fit = () => { Shell.shape(panel); edge(); frame() }
  addEventListener('scroll', queue, { passive: true })
  addEventListener('resize', fit)
  addEventListener('load', fit)
  document.fonts.ready.then(fit)
  fit()
  Shell.transitions()
})()
