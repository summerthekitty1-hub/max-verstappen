/* Pieces shared by every page: loading screen, footer and page changes. */
const Shell = (function () {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches
  const make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild }
  const arrow = '<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13L13 3M5 3H13V11"/></svg>'
  const socials = [['Instagram', 'https://www.instagram.com/maxverstappen1/'], ['YouTube', 'https://www.youtube.com/@MaxVerstappen1'], ['Facebook', 'https://www.facebook.com/MaxVerstappen'], ['X', 'https://x.com/Max33Verstappen']]
  const CUT = 'M271 47 Q274 14 294 44 Q325 35 356 45 Q374 16 382 51 C445 65 487 112 515 192 Q521 181 527 205 L533 241 Q529 260 531 286 L544 287 L544 308 L530 308 C527 350 509 435 489 479 Q481 515 436 564 Q374 611 317 612 Q259 611 195 563 Q148 520 140 480 Q110 385 105 299 L91 298 L91 276 L106 276 L106 233 Q100 229 109 205 L118 181 L123 183 Q171 70 271 47Z'
  const mark = '<svg viewBox="0 0 120 58"><path d="M0 0H26L60 34L94 0H120L60 58Z"/><path style="animation-delay:.14s" d="M0 56L22 34L36 47L28 56Z"/><path style="animation-delay:.26s" d="M120 56L98 34L84 47L92 56Z"/></svg>'

  // Orange loading screen. Lifts once the logo has built and the main photo is ready.
  function loader(photo, label) {
    if (still || document.hidden) return
    const quick = sessionStorageGet('v2seen'), load = make('<div class="v2load' + (quick ? ' quick' : '') + '" aria-hidden="true">' + mark + '<small>' + label + '</small></div>')
    const pause = ms => new Promise(r => setTimeout(r, ms))
    document.body.append(load)
    sessionStorageSet('v2seen', 1)
    Promise.race([Promise.all([photo ? photo.decode().catch(() => {}) : 0, pause(quick ? 450 : 1250)]), pause(5000)]).then(() => {
      load.classList.add('go')
      setTimeout(() => load.remove(), 900)
    })
  }
  function sessionStorageGet(k) { try { return sessionStorage.getItem(k) } catch (e) { return null } }
  function sessionStorageSet(k, v) { try { sessionStorage.setItem(k, v) } catch (e) {} }

  // Wipe to orange before moving to another page of the site
  function transitions() {
    if (still) return
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]')
      if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.origin !== location.origin || a.pathname === location.pathname) return
      e.preventDefault()
      document.body.append(make('<div class="v2load wipe" aria-hidden="true"></div>'))
      setTimeout(() => { location.href = a.href }, 430)
    })
    // Coming back with the browser's back button must not leave the wipe on screen
    addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('.v2load').forEach(l => l.remove()) })
  }

  function footer(foot) {
    const lines = foot.querySelector('.terrain'), home = /(^|\/)(index\.html)?$/.test(location.pathname) ? '#home' : 'index.html'
    foot.classList.remove('dark')
    const panel = make(`<div class="panel dark">
      <p class="line"><svg class="v2sign" viewBox="0 0 232 118" aria-hidden="true"><use href="#sign"/></svg>Always <em>flat</em><br><em>out</em> to win.</p>
      <svg class="driver" viewBox="0 0 1000 885" aria-hidden="true"><defs><clipPath id="v2cut"><path d="${CUT}"/></clipPath></defs>
        <image href="assets/max-front.webp" x="-94" y="4" width="1216" height="1368"/>
        <svg x="136.8" y="-28" width="760" height="760" viewBox="0 0 640 640"><image href="assets/front.webp" width="640" height="640" clip-path="url(#v2cut)"/></svg></svg>
      <nav class="col" aria-label="Pages"><small>Pages</small><a href="${home}">Home</a><a href="on-track.html">On track</a><a href="off-track.html">Off track</a><a href="calendar.html">Calendar</a><a class="shoplink" href="https://store.verstappen.com/en/" target="_blank" rel="noopener">Store</a></nav>
      <div class="col follow"><small>Follow Max</small>${socials.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</div>
      <div class="marquee" aria-hidden="true">${'<span>Red Bull Racing</span><span>Verstappen Racing</span><span>Team Redline</span><span>Orange Army</span>'.repeat(6)}</div>
      <a class="btn" href="calendar.html">Race calendar</a></div>`)
    if (lines) panel.prepend(lines)
    foot.replaceChildren(panel, make(`<div class="legal"><span>Independent fan site · Unofficial</span><a href="${home === '#home' ? '' : 'index.html'}#credits">Credits</a></div>`))
    return panel
  }
  function shape(panel) {
    const w = panel.clientWidth, h = panel.clientHeight, r = 14, top = 26, c = w / 2, a = Math.min(130, w * .16), f = 26, m = Math.min(235, w * .3)
    const tab = w < 560 ? '' : `H${w - m}Q${w - m - 14} ${h - f} ${w - m - 22} ${h - f + 9}L${w - m - 30} ${h - 9}Q${w - m - 38} ${h} ${w - m - 52} ${h}H${m + 52}Q${m + 38} ${h} ${m + 30} ${h - 9}L${m + 22} ${h - f + 9}Q${m + 14} ${h - f} ${m} ${h - f}` // phones have no room for the lower tab
    panel.style.clipPath = `path("M${r} ${top}H${c - a - 34}Q${c - a - 18} ${top} ${c - a - 6} ${top - 11}L${c - a + 4} ${10}Q${c - a + 14} 0 ${c - a + 28} 0H${c + a - 28}Q${c + a - 14} 0 ${c + a - 4} 10L${c + a + 6} ${top - 11}Q${c + a + 18} ${top} ${c + a + 34} ${top}H${w - r}Q${w} ${top} ${w} ${top + r}V${h - f - r}Q${w} ${h - f} ${w - r} ${h - f}${tab}H${r}Q0 ${h - f} 0 ${h - f - r}V${top + r}Q0 ${top} ${r} ${top}Z")`
  }
  return { still, make, arrow, socials, loader, transitions, footer, shape }
})()
