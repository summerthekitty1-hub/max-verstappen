/* Site upgrade: helmet scan (part 1), clearer photos (part 2), section redesign (part 3).
   Load it after main.js:  <script src="site-upgrade.js" defer></script> */

/* ---- Part 1. Helmet wireframe. Replaces the old .draft outline. */
(function () {
  const STRENGTH = 0.95   // darkness of the lines, 0 to 1
  const SPEED = 710       // milliseconds for the scan to travel from the top of the helmet to the chin
  const EVERY = 1000      // milliseconds between the start of one scan and the next
  const FADE = 650        // milliseconds for a line to fade after the scan has passed it
  const THICKNESS = 0.42  // line width, in 1/640ths of the helmet box

  const visor = document.querySelector('.visor')
  const old = document.querySelector('.draft')
  if (!visor || document.querySelector('#wire')) return
  if (old) old.style.display = 'none'
  const canvas = document.createElement('canvas')
  canvas.id = 'wire'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:var(--controls,1)'
  visor.insertBefore(canvas, visor.querySelector('#paint'))
  const view = canvas.getContext('2d')
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches

  // ---- Shape. All coordinates are in the same 640 x 640 box as the painted helmet.
  const CX = 317, RAD = Math.PI / 180
  const sin = Math.sin, cos = Math.cos
  const mix = (a, b, t) => a + (b - a) * t
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
  const profile = [[38,0],[39,14],[41,30],[47,56],[56,80],[68,102],[80,119],[92,134],[104,146],[128,164],[152,179],[176,192],[200,202],[217,207],[250,211],[290,212],[320,211],[344,207],[368,203],[392,197],[416,192],[440,187],[464,181],[488,174],[512,163],[530,153]]
  function width(y) {
    if (y <= 38) return 0
    for (let i = 1; i < profile.length; i++) {
      const [y1, w1] = profile[i], [y0, w0] = profile[i - 1]
      if (y <= y1) return mix(w0, w1, (y - y0) / (y1 - y0))
    }
    return 153
  }
  const EDGE = 76 // where the visor opening ends, in degrees from the centre
  const corner = a => Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(a) / EDGE), 7)), .5)
  const top = a => mix(294, 269, corner(a))
  const bottom = a => mix(310, 326 + 62 * Math.pow(cos(a * RAD), 1.25), corner(a))
  const rim = a => 530 + 81 * Math.pow(Math.max(0, cos(a * RAD)), 2)
  const crown = (a, v) => {
    const y = 38 + 256 * Math.pow(v, 1.32)
    return [CX + width(y) * sin(a * RAD), y + 13 * cos(a * RAD) * sin(Math.PI * v) + (top(a) - 294) * Math.pow(v, 4)]
  }
  const chin = (a, v) => {
    const y = mix(310, 530, v)
    return [CX + width(y) * sin(a * RAD), mix(bottom(a), rim(a), v)]
  }

  // ---- Line collection. Three weights keep the seams darker than the mesh.
  const far = new Path2D(), fine = new Path2D(), mid = new Path2D(), bold = new Path2D()
  const seg = (p, a, b) => { p.moveTo(a[0], a[1]); p.lineTo(b[0], b[1]) }
  const line = (p, pts, close) => { pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (close) p.closePath() }
  const arc = (f, from, to, step) => { const o = []; for (let a = from; a <= to + 1e-6; a += step) o.push(f(a)); return o }
  // Triangulate a grid of cols x rows; skip(i,j) leaves holes for the parts that sit on top.
  function grid(p, cols, rows, at, skip) {
    const g = []
    for (let j = 0; j <= rows; j++) { g[j] = []; for (let i = 0; i <= cols; i++) g[j][i] = at(i / cols, j / rows) }
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      if (skip && skip(g[j][i])) continue
      const right = i < cols && g[j][i + 1], down = j < rows && g[j + 1][i]
      if (right && !(skip && skip(right))) seg(p, g[j][i], right)
      if (down && !(skip && skip(down))) seg(p, g[j][i], down)
      if (right && down) {
        const flip = (i < cols / 2)
        const a = flip ? right : g[j][i], b = flip ? down : g[j + 1][i + 1]
        if (!(skip && (skip(a) || skip(b)))) seg(p, a, b)
      }
    }
  }
  function inside(poly, x, y) {
    let c = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j]
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c
    }
    return c
  }
  // Rounded copy of a polygon, and the same outline scaled towards its middle.
  function round(poly, n = 3) {
    for (; n--;) poly = poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length]; return [[mix(p[0], q[0], .22), mix(p[1], q[1], .22)], [mix(p[0], q[0], .78), mix(p[1], q[1], .78)]] })
    return poly
  }
  function inset(poly, k) {
    const x = poly.reduce((s, p) => s + p[0], 0) / poly.length, y = poly.reduce((s, p) => s + p[1], 0) / poly.length
    return poly.map(p => [mix(x, p[0], k), mix(y, p[1], k)])
  }
  const flipX = poly => poly.map(([x, y]) => [640 - x, y])
  const both = poly => [poly, flipX(poly)]

  // ---- Parts that interrupt the shell
  const cheeks = both([[158, 398], [166, 447], [222, 473], [268, 441], [276, 418]])
  const grilles = both(round([[241, 480], [264, 508], [217, 496]], 2))
  const latch = round([[281, 402], [368, 402], [367, 425], [349, 436], [336, 484], [313, 484], [299, 436], [282, 425]], 2)
  // Crown vents are little scoops: a base, a tip and a tapering width
  const scoops = [[205, 131, 233, 72, 15], [281, 121, 283, 60, 18]].flatMap(([bx, by, tx, ty, w]) => [[bx, by, tx, ty, w], [640 - bx, by, 640 - tx, ty, w]])
  const scoop = ([bx, by, tx, ty, w], k = 1, dy = 0) => (u, v) => {
    const L = Math.hypot(tx - bx, ty - by), nx = -(ty - by) / L, ny = (tx - bx) / L
    const half = w * k * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, v), 1.7)), .75), side = (u - .5) * 2
    const bow = (1 - side * side) * 5 * (1 - v) // the open mouth curves outwards
    return [mix(bx, tx, v * k) + nx * half * side, mix(by, ty, v * k) + ny * half * side + bow + dy]
  }
  const vents = scoops.map(p => { const f = scoop(p); return arc(v => f(0, v), 0, 1, .05).concat(arc(v => f(1, 1 - v), 0, 1, .05)) })
  const holes = [latch, ...grilles, ...vents]
  const cut = p => holes.some(h => inside(h, p[0], p[1]))

  // Shell: dense near the crown and chin, slightly looser over the forehead
  grid(fine, 68, 50, (u, v) => crown(-90 + 180 * u, v), cut)
  grid(fine, 68, 32, (u, v) => chin(-90 + 180 * u, v), cut)
  // Back of the shell and the inner lining, seen faintly through the front
  grid(far, 40, 26, (u, v) => { const a = (-90 + 180 * u) * RAD, y = 40 + 250 * Math.pow(v, 1.2); return [CX + width(y) * .985 * sin(a), y - 15 * cos(a) * sin(Math.PI * v) + 3] })
  grid(far, 44, 18, (u, v) => { const a = -90 + 180 * u; return [CX + (width(mix(320, 530, v)) - 9) * sin(a * RAD), mix(bottom(a) + 12, rim(a) - 14, v)] }, cut)
  for (const s of [-1, 1]) grid(fine, 6, 34, (u, v) => { const y = mix(150, 345, v); return [CX + s * (width(y) - 3 - 15 * u * sin(Math.PI * v)), y + 5 * u] })
  // Side walls between the two halves, next to the hinges
  for (const s of [-1, 1]) grid(fine, 8, 7, (u, v) => {
    const a = s * (EDGE - 3 + (93 - EDGE) * u)
    return [CX + 211.5 * sin(a * RAD), mix(top(a), bottom(a), v)]
  })
  // Far side of the shell, seen through the opening as long thin triangles
  for (let a = -72; a < 72; a += 4) {
    const up = b => [CX + 211 * sin(b * RAD), top(b) + 3], low = b => [CX + 205 * sin(b * RAD), bottom(b) - 3]
    seg(fine, up(a), low(a)); seg(fine, low(a), up(a + 4))
  }

  // Visor frame: stacked edges with a zigzag seal between them
  const upEdge = d => arc(a => [CX + (211 - d * .2) * sin(a * RAD), top(a) + d], -EDGE, EDGE, 2)
  const lowEdge = d => arc(a => [CX + (208 - d * .5) * sin(a * RAD), bottom(a) + d], -EDGE, EDGE, 2)
  ;[0, 5].forEach(d => line(bold, upEdge(d))); [2, 3.5].forEach(d => line(mid, upEdge(d)))
  ;[-4, 0, 9].forEach(d => line(bold, lowEdge(d))); [-2, 3, 6].forEach(d => line(mid, lowEdge(d)))
  const zig = (p, a, b) => { for (let i = 0; i < a.length - 1; i++) { seg(p, a[i], b[i]); seg(p, b[i], a[i + 1]) } }
  const band = (p, f, d0, d1, cols, rows) => { const lines = []; for (let j = 0; j <= rows; j++) lines.push(f(mix(d0, d1, j / rows))); grid(p, cols, rows, (u, v) => lines[Math.round(v * rows)][Math.round(u * (lines[0].length - 1))]) }
  band(mid, upEdge, 0, 5, 76, 2); band(mid, lowEdge, 0, 9, 76, 3)
  band(fine, lowEdge, -12, -4, 76, 2); band(fine, upEdge, 5, 11, 76, 2)
  line(mid, lowEdge(-12)); line(mid, upEdge(11))
  // Sun strip above the opening
  const strip = d => arc(a => [CX + 206.5 * sin(a * RAD), 219 - 8 * cos(a * RAD) + d], -82, 82, 2)
  line(bold, strip(0)); line(mid, strip(2.5)); band(fine, strip, -4, 6, 82, 3); line(mid, strip(-4)); line(mid, strip(6))
  for (const s of [-1, 1]) line(mid, arc(v => [CX + s * mix(104, 108, v), mix(126, 208, v)], 0, 1, .1))

  // Crown vents: outer lip, inner throat and the walls joining them
  scoops.forEach((p, i) => {
    const outer = scoop(p), inner = scoop(p, .74, 3)
    line(bold, vents[i], true); line(bold, arc(u => outer(u, 0), 0, 1, .1))
    grid(mid, 12, 26, (u, v) => outer(u, v * .97)); grid(fine, 9, 18, (u, v) => inner(u, v * .97))
    for (const u of [0, 1]) { line(mid, arc(v => inner(u, v), 0, 1, .05)); zig(fine, arc(v => outer(u, v), 0, 1, .05), arc(v => inner(u, v), 0, 1, .05)) }
    line(mid, arc(u => inner(u, 0), 0, 1, .1)); zig(mid, arc(u => outer(u, 0), 0, 1, .1), arc(u => inner(u, 0), 0, 1, .1))
  })
  // Aero fins on top of the shell
  for (const [x, y, w, h] of [[281, 50, 13, 18], [370, 51, 13, 18]]) {
    const fin = k => arc(t => [x + w * k * cos(Math.PI * t), y - h * k * Math.pow(sin(Math.PI * t), .8)], 0, 1, .05)
    line(bold, fin(1)); line(mid, fin(.72)); line(mid, fin(.42)); zig(fine, fin(1), fin(.72)); zig(fine, fin(.72), fin(.42))
  }
  // Cheek panels: stepped creases that follow the painted red facets
  for (const c of cheeks) {
    const dense = c.flatMap((p, i) => i < c.length - 1 ? arc(t => [mix(p[0], c[i + 1][0], t), mix(p[1], c[i + 1][1], t)], 0, .9, .1) : [p])
    const step = d => dense.map(([x, y]) => [x, y - d])
    line(bold, dense); line(mid, step(3)); line(mid, step(8)); grid(mid, dense.length - 1, 3, (u, v) => { const p = dense[Math.round(u * (dense.length - 1))]; return [p[0], p[1] - mix(0, 8, v)] })
  }
  // Mesh grilles
  for (const g of grilles) {
    line(bold, g, true); line(mid, inset(g, .82), true)
    grid(mid, 20, 14, (a, b) => { const x0 = Math.min(...g.map(p => p[0])), x1 = Math.max(...g.map(p => p[0])); return [mix(x0, x1, a), mix(478, 510, b)] }, p => !inside(g, p[0], p[1]))
  }
  // Centre latch
  ;[1, .93, .8].forEach((k, i) => line(i ? mid : bold, inset(latch, k), true))
  grid(fine, 16, 14, (a, b) => [mix(281, 368, a), mix(402, 484, b)], p => !inside(latch, p[0], p[1]))
  for (const x of [293, 356]) for (const r of [7.5, 5, 2]) { mid.moveTo(x + r, 415); mid.arc(x, 415, r, 0, 7) }
  for (let y = 442; y < 480; y += 5) seg(mid, [314, y], [334, y])

  // Hinge plates and tear-off posts on each side
  function oval(p, x, y, rx, ry, tilt) { p.moveTo(x + rx * cos(tilt), y + rx * sin(tilt)); p.ellipse(x, y, rx, ry, tilt, 0, 2 * Math.PI) }
  for (const s of [-1, 1]) {
    const x = CX + s * 207, tilt = s * -.08
    ;[[9.5, 30], [8, 27.5], [5.5, 22], [3, 14]].forEach(([a, b], i) => oval(i % 2 ? mid : bold, x, 219, a, b, tilt))
    for (let k = 0; k < 40; k++) { const t = k * Math.PI / 20; seg(mid, [x + 9.5 * cos(t), 219 + 30 * sin(t)], [x + 5.5 * cos(t + .15), 219 + 22 * sin(t + .15)]) }
    const X = k => CX + s * k, Y = 292
    ;[[200, 13], [205, 13], [208, 8], [216, 8], [217, 12], [223, 12], [226, 9]].forEach(([k, r], i, all) => {
      oval(i % 2 ? mid : bold, X(k), Y, 2.6, r, 0)
      const next = all[i + 1]
      if (next) for (let t = -1; t <= 1.01; t += .2) seg(mid, [X(k), Y + r * t], [X(next[0]), Y + next[1] * t])
    })
    ;[[201, 246], [198, 322]].forEach(([k, y]) => { for (const r of [5.5, 3.6, 1.5]) oval(mid, X(k), y, r * .6, r, 0) })
    // Visor mechanism: stacked blocks with depth, screws and a slide rail
    const block = (k0, k1, y0, y1, cols, rows) => {
      const face = (o, h) => (u, v) => [X(mix(k0, k1, u) + o), mix(y0, y1, v) + h]
      grid(mid, cols, rows, face(0, 0)); grid(fine, cols, rows, face(-3, -2.5))
      const box = [[k0, y0], [k1, y0], [k1, y1], [k0, y1]].map(([k, y]) => [X(k), y]), back = box.map(([x, y]) => [x - s * 3, y - 2.5])
      line(bold, box, true); line(mid, back, true); box.forEach((p, i) => seg(mid, p, back[i]))
    }
    block(187, 199, 233, 257, 5, 9); block(190, 202, 259, 279, 5, 8); block(184, 197, 281, 303, 6, 8); block(189, 199, 306, 322, 4, 6)
    grid(mid, 2, 40, (u, v) => { const y = mix(196, 338, v); return [X(203 + 3.5 * u - 5 * Math.pow(Math.abs(v - .5) * 2, 3)), y] })
    ;[[193, 245, 5], [196, 269, 4.5], [190, 292, 6]].forEach(([k, y, r]) => {
      for (const q of [r, r * .7, r * .35]) oval(mid, X(k), y, q * .75, q, 0)
      for (let t = 0; t < 6.2; t += Math.PI / 6) seg(mid, [X(k) + r * .75 * cos(t), y + r * sin(t)], [X(k) + r * .26 * cos(t), y + r * .35 * sin(t)])
    })
    // Lower side fixing
    const plate = round([[189, 350], [198, 346], [195, 388], [187, 402], [181, 396]].map(([k, y]) => [X(k), y]))
    ;[1, .8, .55].forEach((k, i) => line(i ? mid : bold, inset(plate, k), true)); zig(mid, plate, inset(plate, .55))
  }

  // Chin lip and bottom trim
  const lip = d => arc(a => [CX + 163 * sin(a * RAD), 474 + 84 * Math.pow(cos(a * RAD), 1.6) + d], -76, 76, 2)
  line(bold, lip(0)); line(mid, lip(3)); line(mid, lip(12)); band(fine, lip, 0, 12, 76, 4)
  const trim = d => arc(a => [CX + (153 + d * .3) * sin(a * RAD), rim(a) - d], -90, 90, 1.5)
  ;[0, 4, 9].forEach(d => line(bold, trim(d))); line(mid, trim(2)); band(mid, trim, 0, 4, 120, 1); band(fine, trim, 4, 14, 120, 3); line(mid, trim(14))
  // Outer silhouette
  for (const s of [-1, 1]) for (const k of [0, 1.2]) line(k ? mid : bold, arc(y => [CX + s * (width(y) - k), y], 38, 530, 4))

  // ---- Drawing. The mesh is rendered once; each frame only moves the scan mask over it.
  const sheet = document.createElement('canvas'), mask = document.createElement('canvas')
  const PACE = 573 / SPEED // the helmet is 573 units tall
  const TRAIL = PACE * FADE, PERIOD = Math.max(PACE * EVERY, 660)
  let size = 0, frame = 0, seen = true
  function build() {
    const next = Math.min(2160, Math.max(700, Math.round(visor.clientWidth * Math.min(2, devicePixelRatio))))
    if (next === size) return
    size = canvas.width = canvas.height = sheet.width = sheet.height = next
    const g = sheet.getContext('2d'), k = size / 640
    g.scale(k, k)
    g.lineJoin = g.lineCap = 'round'
    const unit = Math.max(THICKNESS, .75 / k)
    ;[[far, .2, .9], [fine, .5, 1], [mid, .6, 1], [bold, .95, 1.4]].forEach(([p, alpha, w]) => {
      g.strokeStyle = `rgba(12,14,18,${alpha * STRENGTH})`; g.lineWidth = unit * w; g.stroke(p)
    })
    paint(performance.now())
  }
  // The scan edge bends around the shell instead of cutting straight across it.
  mask.width = 160; mask.height = PERIOD * 2
  {
    const g = mask.getContext('2d')
    for (let x = 0; x < 160; x++) {
      const u = Math.min(1, Math.abs(x * 4 + 2 - CX) / 212), bend = 30 * Math.sqrt(1 - u * u)
      for (let n = -1; n < 3; n++) {
        const y = (n + 1) * PERIOD - TRAIL + bend, f = g.createLinearGradient(0, y, 0, y + TRAIL)
        ;[[0, 0], [.14, .05], [.27, .15], [.4, .25], [.53, .36], [.66, .55], [.78, .74], [.91, .96], [.98, 1], [.998, 1], [1, 0]].forEach(([p, a]) => f.addColorStop(p, `rgba(0,0,0,${a})`))
        g.fillStyle = f; g.fillRect(x, y, 1, TRAIL)
      }
    }
  }
  function paint(now) {
    view.setTransform(1, 0, 0, 1, 0, 0)
    view.globalCompositeOperation = 'copy'
    view.globalAlpha = still ? .45 : 1
    view.drawImage(sheet, 0, 0)
    view.globalAlpha = 1
    if (still) return
    view.globalCompositeOperation = 'destination-in'
    const shift = (now * PACE) % PERIOD
    view.drawImage(mask, 0, PERIOD - shift, 160, 640, 0, 0, size, size)
  }
  function tick(now) {
    frame = 0
    if (!seen) return
    // Skip the work once scrolling has faded the helmet out
    if (getComputedStyle(canvas).opacity > 0) paint(now)
    frame = requestAnimationFrame(tick)
  }
  build()
  new ResizeObserver(build).observe(visor)
  if (still) return
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !frame) frame = requestAnimationFrame(tick) }).observe(visor)
})()

/* ---- Part 3. Section redesign: statement, scattered journal, dark helmet wall,
   layered store, partners, and the footer with the driver rising out of it. */
;(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]
  if (!$('#story') || document.body.classList.contains('v2')) return
  document.body.classList.add('v2')
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches
  const clamp = v => Math.min(1, Math.max(0, v)), range = (v, a, b) => clamp((v - a) / (b - a)), ease = x => x * x * (3 - 2 * x)
  const make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild }
  const signature = '<svg class="v2sign" viewBox="0 0 232 118" aria-hidden="true"><use href="#sign"/></svg>'
  const wreath = '<svg class="wreath" aria-hidden="true"><use href="#champ"/></svg>'


  Shell.loader($('.portrait'), 'Loading Max')

  // Statement: every word is revealed as it scrolls into view
  const title = $('#story h2')
  title.innerHTML = 'The *youngest* winner in F1 history. Four straight *titles* and never once backing off. Flat out from lights to *flag,* on and off the track.'.split(' ')
    .map(w => { const e = w[0] === '*'; w = w.replace(/\*/g, ''); return `<span class="w">${e ? `<em>${w}</em>` : w}</span>` }).join(' ')
  const words = [...title.querySelectorAll('.w')]

  // Journal: keep the existing photos, scatter them and add a few smaller ones
  const strip = $('.strip'), old = {}
  strip.querySelectorAll('figure').forEach(f => { old[f.querySelector('img').src.split('/').pop().split('.')[0]] = f })
  $$('.strip figure img[data-full]').forEach(i => { old[i.dataset.full.split('/').pop().split('.')[0]] = i.closest('figure') })
  function photo(name, caption, w, h, at, mono) {
    const f = old[name] || make(`<figure><img src="assets/${name}.webp" alt="${caption}"><figcaption></figcaption></figure>`)
    f.querySelector('figcaption').textContent = caption
    f.className = 'photo' + (mono ? ' mono' : '')
    f.style.cssText += `;--w:${w};--ht:${h};--at:${at || '50% 50%'}`
    return f
  }
  const group = (cls, ...kids) => { const d = document.createElement('div'); d.className = cls; d.append(...kids); return d }
  const note = (text, sign) => make(`<p class="note">${text}${sign ? signature : ''}</p>`)
  strip.replaceChildren(
    group('duo', photo('cockpit', 'In the cockpit', '23vw', '33svh', '62% 50%'), photo('profile', 'Before the start', '17vw', '30svh', '50% 18%', 1)),
    group('hero-shot', note('First Grand Prix at 17.<br>First win at 18.', 1), photo('victory', 'Abu Dhabi GP, 2026', 'min(43vw,76svh)', '58svh', '50% 50%')),
    group('duo flip', photo('delft', 'Delft blue, 2026', '15vw', '24svh', '45% 50%', 1), photo('lion', 'Ready for the grid', '21vw', '35svh', '60% 50%')),
    group('duo', photo('conversation', 'Max and GP', '16vw', '25svh', '60% 50%', 1), photo('overhead', 'Yas Marina, 2026', '19vw', '40svh', '24% 50%')),
    group('hero-shot', photo('fans', 'The Orange Army', 'min(44vw,78svh)', '60svh', '50% 50%'), note('<b>19</b> wins from 23 races in 2023. Whole grandstands turned orange.')),
    group('duo flip', photo('garage', 'In the garage', '16vw', '25svh', '50% 40%', 1), photo('studio', 'Season portrait', '17vw', '34svh', '50% 25%')),
    group('hero-shot last', photo('gt', 'Endurance racing', 'min(46vw,80svh)', '62svh', '50% 60%'), note('When the Grand Prix weekend is over, he goes racing somewhere else.')))
  const journal = $('.journal')

  // On and off track: handwriting drawn over the title on hover
  const ink = { on: ['M52 14C10 20 2 92 42 94C86 92 92 12 50 16', 'M104 94C110 70 114 52 118 38C116 78 144 24 154 40C162 54 146 88 166 92C176 92 184 84 190 72'], off: ['M48 14C8 20 0 92 38 94C80 92 86 12 46 16', 'M86 118C104 84 128 4 142 8C152 16 120 58 108 68M88 60L132 52M132 118C150 84 174 4 188 8C198 16 166 58 154 68M136 58L184 48'] }
  $$('.split img').forEach((img, i) => { delete img.dataset.full; img.src = 'assets/cut-' + (i ? 'orange' : 'dutch') + '.webp' })
  const arrow = '<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13L13 3M5 3H13V11"/></svg>'
  $$('.split .btn').forEach(b => { b.innerHTML = arrow })
  $$('.split h2').forEach((h, i) => h.append(make(`<svg class="scrawl" viewBox="0 0 200 120" aria-hidden="true">${ink[i ? 'off' : 'on'].map(d => `<path pathLength="1" d="${d}"/>`).join('')}</svg>`)))

  // Helmet wall
  const wall = $('#helmets')
  wall.classList.add('dark')
  const heading = $('#hel-title')
  heading.innerHTML = 'Helmets <em>Hall of Fame</em>'
  const row = make('<div class="headrow"></div>')
  wall.prepend(row)
  row.append(heading, make('<p>From Dutch lions to Delft pottery. The designs Max has worn while winning titles, and the one-offs made for special weekends.</p>'))
  const extra = [['front', 'Season, front · 2026', 'The view every rival gets in the mirrors: the lion on the crown, the flag down the sides.']]
  extra.forEach(([src, title]) => $('.collection').append(make(`<button class="sample" aria-label="View ${title}"><img loading="lazy" alt="" src="assets/${src}.webp"><span>${title}</span></button>`)))
  $('.collection').append(make('<button class="sample" aria-label="View Delft exhibition 2026"><img loading="lazy" alt="" src="assets/delft.webp"><span>On display · 2026</span></button>'))
  const about = typeof helmets !== 'undefined' ? helmets.map(h => h[2]).concat(extra[0][2], 'The Delft blue helmet next to the pottery that inspired it.') : []
  $$('.sample').forEach((card, i) => {
    const label = card.querySelector('span'), [name, year] = label.textContent.split(' · '), box = make('<div class="pic2"></div>')
    const picture = card.querySelector('img'), file = (picture.dataset.full || picture.src).split('/').pop()
    delete picture.dataset.full
    if (file === 'delft.webp') card.classList.add('shot')
    else picture.src = 'assets/cut-' + file
    box.append(picture)
    label.className = 'tag'; label.innerHTML = `${name}<i>${year}</i>`
    card.prepend(make('<svg class="frame" aria-hidden="true"><path/></svg>'), box, make(`<div class="about">${about[i] || ''}</div>`))
  })
  $('.collection').addEventListener('click', e => {
    const card = e.target.closest('.sample')
    if (!card) return
    e.stopPropagation()
    const on = card.getAttribute('aria-pressed') !== 'true' || !card.dataset.open
    $$('.sample').forEach(c => { c.setAttribute('aria-pressed', c === card && on); c === card && on ? c.dataset.open = 1 : delete c.dataset.open })
  }, true)
  $$('.sample').forEach(c => c.setAttribute('aria-pressed', false))
  $('.collection').after(make(`<div class="wallend">${wreath}<p>See race weekends, results and photos from the garage</p><a class="btn" href="#on-track">View on track</a></div>`))

  // Store
  const shop = $('#shop'), pitch = shop.querySelector('div')
  shop.classList.remove('dark'); shop.classList.add('paper')
  pitch.className = 'pitch'
  pitch.querySelector('h2').after(make('<p>Caps, team gear and helmet designs in the colours of the grandstands. Everything comes from the official Verstappen store.</p>'))
  shop.querySelector(':scope>img').classList.add('piece', 'main')
  for (const [n, c] of [['orange', 'cap'], ['fans', 'crowd'], ['lion', 'lid']]) shop.append(make(`<img class="piece ${c}" src="assets/${n}.webp" alt="" loading="lazy">`))

  // Partners
  const partners = $('.partners'), list = partners.querySelector('div')
  list.querySelectorAll('*').forEach(e => e.removeAttribute('style')) // drop half-finished fade-ins
  const links = list.innerHTML
  partners.querySelector('small').remove()
  list.className = 'marquee'
  const run = links.repeat(3)
  list.innerHTML = run + run
  ;[...list.children].slice(3).forEach(a => { a.setAttribute('aria-hidden', true); a.tabIndex = -1 })
  list.before(
    make('<svg class="big" viewBox="0 0 540 300" aria-hidden="true"><path pathLength="1" stroke-width="25" d="M28 262C58 190 82 110 104 46C116 92 122 140 134 184C160 136 186 84 214 34C214 104 214 170 226 236"/><path pathLength="1" stroke-width="25" d="M262 60C272 120 284 176 302 230C340 156 392 82 452 24"/><path pathLength="1" stroke-width="20" d="M176 286C270 254 366 230 484 214"/></svg>'),
    make('<div class="headrow"><h2>Partners <em>&amp; racing</em></h2><p>The teams Max races with: on the Grand Prix grid, in endurance racing and online.</p></div>'))
  const big = [...partners.querySelectorAll('.big path')]

  // Footer
  const foot = $('footer'), panel = Shell.footer(foot)

  // Social heading on two lines, and arrows on the text buttons
  const social = $('.fan h2')
  if (social) social.innerHTML = 'What’s up<br><em>off the grid</em>'
  $$('.wallend .btn, #shop .btn, footer .btn').forEach(b => b.insertAdjacentHTML('beforeend', arrow))

  // Outlines with the stepped tab, drawn in real pixels so corners never stretch
  function shapes() {
    for (const card of $$('.sample')) {
      const w = card.clientWidth, h = card.clientHeight - 8, r = 7, s = 26, x = w * (w < 260 ? .2 : w < 400 ? .42 : .52)
      card.querySelector('.frame path').setAttribute('d', `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - s - r}Q${w} ${h - s} ${w - r} ${h - s}H${x + 22}Q${x + 13} ${h - s} ${x + 8} ${h - s + 6}L${x - 6} ${h - 6}Q${x - 11} ${h} ${x - 20} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`)
    }
    Shell.shape(panel)
  }

  // One scroll handler: read every position first, then write
  let queued = false
  function frame() {
    queued = false
    const h = innerHeight, st = title.getBoundingClientRect(), jr = journal.getBoundingClientRect(), sr = shop.getBoundingClientRect(), pr = partners.getBoundingClientRect(), fr = foot.getBoundingClientRect()
    if (!still && st.top < h * 1.2 && st.bottom > -h * .2) {
      const tops = words.map(w => w.offsetTop), size = title.offsetHeight
      words.forEach((w, i) => w.style.setProperty('--h', 1 - ease(range(h - st.top - tops[i] * .8 - i * 5, h * .08, h * .42))))
    }
    if (jr.top < h * 1.2 && jr.bottom > -h * .2) {
      const p = still ? 1 : clamp(-jr.top / Math.max(1, jr.height - h)), t = ease(range(p, .2, .46)), blend = (a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ')
      journal.style.setProperty('--jb', blend([19, 22, 27], [244, 244, 237]))
      journal.style.setProperty('--jc', blend([251, 251, 247], [19, 22, 27]))
      journal.classList.toggle('dark', t < .5)
    }
    document.body.classList.toggle('v2moved', scrollY > h * .25)
    if (sr.top < h && sr.bottom > 0) shop.style.setProperty('--p', still ? 0 : (h - sr.top) / (h + sr.height) - .5)
    if (!still && pr.top < h * 1.1 && pr.bottom > 0) { const p = range(h - pr.top, h * .25, h * .85); big.forEach((b, i) => { b.style.strokeDashoffset = 1.002 * (1 - range(p, i * .33, i * .33 + .34)) ; b.style.opacity = p > i * .33 ? 1 : 0 }) }
    if (fr.top < h) panel.style.setProperty('--rise', still ? 0 : 1 - ease(range(h - fr.top, h * .2, fr.height)))
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame) } }
  addEventListener('scroll', queue, { passive: true })
  const refresh = () => { shapes(); frame() }
  addEventListener('resize', refresh)
  // The original script measures the photo strip on resize, so tell it the layout changed
  const settle = () => { refresh(); dispatchEvent(new Event('resize')) }
  settle()
  if (document.fonts) document.fonts.ready.then(settle)
  addEventListener('load', settle)
})()

/* ---- Part 2. Photos. Each one is resized to the exact size it is shown at and
   gently sharpened, in the background. If anything fails the original stays. */
;(function () {
  const SHARPNESS = 0.75 // 0 = off, 1.2 = very crisp
  if (!window.Worker || !window.OffscreenCanvas || !window.createImageBitmap) return

  function job() {
    self.onmessage = async ({ data: { id, url, width, height, amount } }) => {
      try {
        const reply = await fetch(url)
        if (!reply.ok) throw 0
        const file = await reply.blob()
        const full = await createImageBitmap(file)
        const k = Math.min(1, Math.max(width / full.width, height / full.height))
        const w = Math.round(full.width * k), h = Math.round(full.height * k)
        // Halve in steps first, so that a large reduction stays clean
        let from = full, cw = full.width, ch = full.height
        while (cw > w * 2) {
          cw = Math.round(cw / 2); ch = Math.round(ch / 2)
          const step = new OffscreenCanvas(cw, ch), s = step.getContext('2d')
          s.imageSmoothingQuality = 'high'; s.drawImage(from, 0, 0, cw, ch); from = step
        }
        const out = new OffscreenCanvas(w, h), g = out.getContext('2d', { willReadFrequently: true })
        g.imageSmoothingQuality = 'high'
        g.drawImage(from, 0, 0, w, h)
        const image = g.getImageData(0, 0, w, h), px = image.data, n = w * h
        // Sharpen brightness only: colours stay true and noise is left alone
        const light = new Float32Array(n), soft = new Float32Array(n), tmp = new Float32Array(n)
        for (let i = 0; i < n; i++) light[i] = .299 * px[i * 4] + .587 * px[i * 4 + 1] + .114 * px[i * 4 + 2]
        const K = [.383, .242, .061, .006]
        for (let y = 0; y < h; y++) for (let x = 0, r = y * w; x < w; x++) {
          let t = K[0] * light[r + x]
          for (let d = 1; d < 4; d++) t += K[d] * (light[r + Math.max(0, x - d)] + light[r + Math.min(w - 1, x + d)])
          tmp[r + x] = t
        }
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let t = K[0] * tmp[y * w + x]
          for (let d = 1; d < 4; d++) t += K[d] * (tmp[Math.max(0, y - d) * w + x] + tmp[Math.min(h - 1, y + d) * w + x])
          soft[y * w + x] = t
        }
        for (let i = 0; i < n; i++) {
          const a = px[i * 4 + 3]
          if (a < 250) continue // leave cut-out edges untouched
          const x = i % w
          if (x > 2 && x < w - 3 && (px[(i - 3) * 4 + 3] < 250 || px[(i + 3) * 4 + 3] < 250)) continue
          if (i >= 3 * w && i < n - 3 * w && (px[(i - 3 * w) * 4 + 3] < 250 || px[(i + 3 * w) * 4 + 3] < 250)) continue
          let d = light[i] - soft[i]
          d = Math.sign(d) * Math.max(0, Math.abs(d) - .8) * amount * 1.6
          d = Math.max(-26, Math.min(22, d)) // no bright halos
          px[i * 4] += d; px[i * 4 + 1] += d; px[i * 4 + 2] += d
        }
        g.putImageData(image, 0, 0)
        self.postMessage({ id, w, h, blob: await out.convertToBlob({ type: 'image/webp', quality: .94 }) })
      } catch (e) { self.postMessage({ id }) }
    }
  }
  let worker
  try { worker = new Worker(URL.createObjectURL(new Blob(['(' + job + ')()'], { type: 'text/javascript' }))) } catch (e) { return }

  const done = new Map(), waiting = new Map(), made = new Set()
  let next = 0
  const photos = () => [...document.querySelectorAll('main img, #overlay img, footer img')]
  const source = img => img.dataset.full || img.src
  const usable = url => /\.(webp|jpe?g|png|avif)(\?|$)/i.test(url)
  async function show(img, result) {
    if (img.src === result.url) return
    const original = source(img), ready = new Image()
    ready.src = result.url
    try { await ready.decode() } catch (e) { return }
    if (source(img) !== original) return // the carousel moved on meanwhile
    img.decoding = 'sync' // swap without a blank frame
    img.dataset.full = original
    img.src = result.url
  }
  function plan() {
    const need = new Map(), dpr = Math.min(2, devicePixelRatio || 1)
    for (const img of photos()) {
      const url = source(img)
      if (!usable(url)) continue
      const w = img.offsetWidth, h = img.offsetHeight
      if (!w || !h) continue
      const extra = img.closest('.sample') ? 1.4 : 1.12 // room for the zoom effects
      const old = need.get(url) || { width: 0, height: 0 }
      need.set(url, { width: Math.max(old.width, w * dpr * extra), height: Math.max(old.height, h * dpr * extra) })
    }
    for (const [url, size] of need) {
      const had = done.get(url)
      if (had && had.width >= size.width * .95 && had.height >= size.height * .95) continue
      done.set(url, { ...size, url: had && had.url })
      const id = next++
      waiting.set(id, url)
      worker.postMessage({ id, url, ...size, amount: SHARPNESS })
    }
  }
  worker.onmessage = ({ data }) => {
    const url = waiting.get(data.id), entry = done.get(url)
    waiting.delete(data.id)
    if (!data.blob) return
    entry.url = URL.createObjectURL(data.blob)
    made.add(entry.url)
    photos().forEach(img => { if (source(img) === url) show(img, entry) })
  }
  // The helmet carousel sets its own src, so follow it.
  const big = document.querySelector('#helmet')
  if (big) new MutationObserver(() => {
    if (made.has(big.src)) return
    delete big.dataset.full
    const entry = done.get(big.src)
    if (entry && entry.url) show(big, entry)
  }).observe(big, { attributes: true, attributeFilter: ['src'] })

  let timer
  const later = ms => { clearTimeout(timer); timer = setTimeout(plan, ms) }
  photos().forEach(img => {
    if (!img.classList.contains('portrait')) img.decoding = 'async'
    // Some photos have no size until they load further down the page
    img.addEventListener('load', () => { if (!done.has(source(img))) later(200) })
  })
  if (document.readyState === 'complete') later(100)
  else addEventListener('load', () => later(100))
  addEventListener('resize', () => later(600))
})()

/* Links that used to open pop-ups now go to the full pages. */
;(function () {
  const pages = { '#on-track': 'on-track.html', '#off-track': 'off-track.html', '#calendar': 'calendar.html' }
  if (pages[location.hash]) { location.replace(pages[location.hash]); return }
  document.querySelectorAll('a[href^="#"]').forEach(a => { const p = pages[a.getAttribute('href')]; if (p) a.setAttribute('href', p) })
  Shell.transitions()
})()
