/* Career timeline. Edit the moments here. photo: a file in assets/, at: which part of it to keep in view.
   Facts from Formula 1, Red Bull Racing and Wikipedia, to the end of the 2026 season. */
(function () {
  const root = document.querySelector('.career')
  if (!root) return
  const moments = [
    { year: 2013, name: 'King of karts', text: 'He got into karting at four. At 15 he wins the world title and two European titles in the same season.', stat: 3, unit: 'karting titles in one year', photo: 'time-2013.webp', at: '36% 60%' },
    { year: 2014, name: 'Straight to F3', text: 'His first full season in cars. He finishes third in European Formula 3, and Red Bull signs him.', stat: 10, unit: 'Formula 3 wins', photo: 'time-2014.webp', at: '48% 40%' },
    { year: 2015, name: 'Youngest ever', text: 'He starts the Australian Grand Prix for Toro Rosso at 17 years and 166 days. Nobody has ever raced in F1 younger.', stat: 17, unit: 'years old on his debut', photo: 'time-2015.webp', at: '52% 60%' },
    { year: 2016, name: 'Winner at 18', text: 'Red Bull moves him up mid-season. He wins in Spain on his very first weekend with the team, the youngest winner in F1 history.', stat: 1, unit: 'race to win for Red Bull', photo: 'time-2016.webp', at: '52% 40%' },
    { year: 2021, name: 'The last lap', text: 'Level on points with Lewis Hamilton going into Abu Dhabi. Max passes him on the final lap of the season to take the title.', stat: 10, unit: 'wins', photo: 'time-2021.webp', at: '48% 80%', title: 1 },
    { year: 2022, name: 'Two in a row', text: 'Title number two is sealed in the rain at Suzuka, with races to spare.', stat: 15, unit: 'wins', photo: 'time-2022.webp', at: '45% 45%', title: 1 },
    { year: 2023, name: 'Unbeatable', text: 'Ten wins in a row and only three races lost all year. No driver has ever won more in a season.', stat: 19, unit: 'wins from 22 races', photo: 'time-2023.webp', at: '62% 50%', title: 1 },
    { year: 2024, name: 'Four straight', text: 'From 17th to first in the rain in São Paulo. Three weeks later he is champion again in Las Vegas.', stat: 9, unit: 'wins', photo: 'time-2024.webp', at: '42% 45%', title: 1 },
    { year: 2025, name: 'So close', text: 'He wins the last race and still misses a fifth title by the smallest of gaps to Lando Norris.', stat: 2, unit: 'points short', photo: 'studio.webp', at: '50% 22%' },
    { year: 2026, name: 'Number 3', text: 'A new number on the car and a win to end the season in Abu Dhabi, his sixth there and the 76th of his career.', stat: 76, unit: 'career wins', photo: 'time-2026.webp', at: '58% 50%' }
  ]
  // Every letter in its own box so it can roll up on its own
  const letters = t => `<span class="sr">${t}</span><span aria-hidden="true">${String(t).split(' ').map(w => `<span class="wd">${[...w].map(l => `<i style="--n:${n++}">${l}</i>`).join('')}</span>`).join(' ')}</span>`
  let n = 0
  const words = t => t.split(' ').map((w, i) => `<i style="--n:${i}">${w}</i>`).join(' ')
  const still = Shell.still, N = moments.length, view = root.querySelector('.cview')
  root.style.setProperty('--stops', N)
  view.innerHTML = '<canvas aria-hidden="true"></canvas><div class="cworld">' + moments.map(m => {
    n = 0
    const year = letters(m.year), name = (n = 0, letters(m.name))
    return `<article class="cstop${m.title ? ' title' : ''}"><div class="yr">${year}</div><h3>${name}</h3><p>${words(m.text)}</p><div class="big"><b data-to="${m.stat}">${m.stat}</b><span>${m.unit}</span></div><figure><img src="assets/${m.photo}" alt="${m.name}, ${m.year}" decoding="async" style="--at:${m.at}"></figure></article>`
  }).join('') + `</div><nav class="cyears" aria-label="Jump to a year">${moments.map(m => `<button type="button">${m.year}</button>`).join('')}<span></span></nav>`
  const canvas = view.querySelector('canvas'), c = canvas.getContext('2d'), world = view.querySelector('.cworld')
  const stops = [...view.querySelectorAll('.cstop')], years = [...view.querySelectorAll('.cyears button')]
  if (still) { root.classList.add('flat'); return }
  const mark = view.querySelector('.cyears span')

  const clamp = v => Math.min(1, Math.max(0, v)), ease = x => x * x * x * (x * (6 * x - 15) + 10)
  // Where each year sits, in screens. The road climbs and drops between them.
  const place = [0, .8, -.1, -1, 0, .9, 0, -.95, .05, .8].map((y, i) => [i * 1.55, y])
  const FOOT = .835, STEP = 100 // the road passes under the text at this height; points between two years
  let W, H, R, road = [], last = -1, seen = false, queued = false, shown = -1, s = -1, speed = 0, time = 0, bits = []

  function build() {
    W = view.clientWidth; H = view.clientHeight; R = Math.min(devicePixelRatio, 2, 2560 / W)
    canvas.width = W * R; canvas.height = H * R
    stops.forEach((s, i) => { s.style.left = place[i][0] * W + 'px'; s.style.top = place[i][1] * H + 'px' })
    const at = i => [(place[i][0] + .5) * W, (place[i][1] + FOOT) * H]
    road = []
    const lead = at(0), end = at(N - 1)
    for (let k = -STEP; k < 0; k++) road.push([lead[0] + k / STEP * W, lead[1]])
    for (let i = 0; i < N - 1; i++) {
      // Flat all the way past the text, then a fast S through the gap between two years
      const [x0, y0] = at(i), [x1, y1] = at(i + 1), flat = W * .47, side = STEP * .28, bend = STEP - side * 2, k = (x1 - x0 - 2 * flat) * .78
      for (let j = 0; j < STEP; j++) {
        if (j < side) { road.push([x0 + flat * j / side, y0]); continue }
        if (j > STEP - side) { road.push([x1 - flat * (STEP - j) / side, y1]); continue }
        const t = (j - side) / bend, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t
        road.push([a * (x0 + flat) + b * (x0 + flat + k) + d * (x1 - flat - k) + e * (x1 - flat), (a + b) * y0 + (d + e) * y1])
      }
    }
    for (let k = 0; k <= STEP; k++) road.push([end[0] + k / STEP * W, end[1]])
    s = last = -1; queue()
  }
  // Scroll position to a place between years, resting for a while at each one
  function where() {
    const r = root.getBoundingClientRect(), p = clamp(-r.top / (r.height - H)) * (N - 1), i = Math.min(N - 2, Math.floor(p))
    return i + ease(clamp((p - i - .2) / .6))
  }
  function point(s) { const f = (s + 1) * STEP, i = Math.min(road.length - 2, Math.floor(f)), t = f - i, a = road[i], b = road[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])] }
  function arrive(k) {
    const el = stops[k], b = el.querySelector('b'), to = +b.dataset.to, start = performance.now()
    ;(function step(t) {
      const p = clamp((t - start - 260) / 900)
      b.textContent = Math.round(to * (1 - Math.pow(1 - p, 4)))
      if (p < 1 && el.classList.contains('on')) requestAnimationFrame(step); else b.textContent = to
    })(start)
    if (moments[k].title) party(k)
  }
  // Orange and gold paper over the line when he wins a title
  function party(k) {
    const [x, y] = point(k), colours = ['#ff631e', '#ffb14a', '#f7f7f2', '#ff8a4c']
    bits = Array.from({ length: W < 760 ? 46 : 90 }, (_, i) => ({ x: x + (Math.random() - .5) * 60, y: y - 10, vx: (Math.random() - .5) * W * .75, vy: -H * (.5 + Math.random() * .85), a: Math.random() * 6, w: 5 + Math.random() * 6, f: colours[i % 4], s: 4 + Math.random() * 7, life: 0, end: 1.5 + Math.random() * .9 }))
  }
  function draw(now) {
    queued = false
    if (!seen) return
    const dt = Math.min(.05, (now - time) / 1000 || .016), goal = where(); time = now
    // The car eases after the scroll, so a mouse wheel feels as smooth as a trackpad
    const before = s
    if (s < 0) s = goal; else { s += (goal - s) * (1 - Math.exp(-dt * 11)); if (Math.abs(goal - s) < .0004) s = goal }
    speed += ((s - before) / dt - speed) * Math.min(1, dt * 8)
    const moving = s !== goal || Math.abs(speed) > .002 || bits.length
    if (s === last && !bits.length) { if (moving) queue(); return }
    if (moving) queue()
    last = s
    const fast = clamp(Math.abs(speed) / 1.4)
    const i = Math.min(N - 2, Math.floor(s)), car = point(s)
    const cx = car[0] - W / 2, t = s - i, cy = car[1] - H * FOOT
    world.style.transform = `translate3d(${-cx}px,${-cy}px,0)`
    stops.forEach((el, k) => {
      const d = Math.abs(k - s)
      el.style.visibility = d < 1.05 ? '' : 'hidden'
      const on = el.classList.contains('on')
      if (!on && d < .3) { el.classList.add('on'); arrive(k) } else if (on && d > .46) el.classList.remove('on')
      // The photo drifts a little inside its frame as you drive past
      if (d < 1.05) el.style.setProperty('--drift', ((k - s) * 9).toFixed(2) + '%')
    })
    const near = Math.round(s)
    if (near !== shown) {
      shown = near
      years.forEach((b, k) => k === near ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))
    }
    const a0 = years[i], a1 = years[i + 1], x0 = a0.offsetLeft + a0.offsetWidth / 2, x1 = a1.offsetLeft + a1.offsetWidth / 2
    mark.style.transform = `translateX(${x0 + (x1 - x0) * t}px)`

    const wide = Math.max(26, Math.min(W * .034, H * .06))
    c.setTransform(R, 0, 0, R, -cx * R, -cy * R)
    c.clearRect(cx, cy, W, H); c.lineJoin = 'round'; c.lineCap = 'butt'
    const from = Math.max(0, Math.floor((s - .15) * STEP)), to = Math.min(road.length - 1, Math.ceil((s + 2.15) * STEP))
    const path = new Path2D(); for (let k = from; k <= to; k++) path.lineTo(...road[k])
    // Kerbs only where the road bends
    for (let k = Math.max(1, from); k < to; k++) {
      const g = ((k % STEP) + STEP) % STEP
      if (!((g > 32 && g < 46) || (g > 54 && g < 68)) || k < STEP || k >= STEP * N) continue
      c.strokeStyle = k % 2 ? '#ff631e' : '#f4f4ee'; c.lineWidth = wide + 12; c.beginPath(); c.moveTo(...road[k]); c.lineTo(...road[k + 1]); c.stroke()
    }
    c.strokeStyle = '#4a4f58'; c.lineWidth = wide + 3; c.stroke(path)
    c.strokeStyle = '#1b1f25'; c.lineWidth = wide; c.stroke(path)
    c.strokeStyle = '#ffffff2e'; c.lineWidth = 1.6; c.setLineDash([16, 20]); c.stroke(path); c.setLineDash([])
    // Start line under every year
    for (let k = 0; k < N; k++) {
      if (Math.abs(k - s) > 1.2) continue
      const [x, y] = point(k), q = wide / 6
      for (let a = 0; a < 6; a++) for (let b = 0; b < 2; b++) { c.fillStyle = (a + b) % 2 ? '#f4f4ee' : '#14171b'; c.fillRect(x + b * q + wide * 1.5, y - wide / 2 + a * q, q, q) }
    }
    // What he has already driven
    const done = new Path2D(), head = (s + 1) * STEP
    for (let k = from; k <= head; k++) done.lineTo(...road[k]); done.lineTo(car[0], car[1])
    c.strokeStyle = '#ff631e33'; c.lineWidth = wide * .5; c.stroke(done)
    c.strokeStyle = '#ff631e'; c.lineWidth = 3.5; c.stroke(done)
    // Streaks of air when he is flat out
    if (fast > .05) {
      c.save(); c.translate(car[0], car[1]); c.rotate(car[2]); const back = speed < 0 ? 1 : -1
      for (let k = 0; k < 7; k++) {
        const y = (k - 3) * wide * .34, l = wide * (2.2 + 3.4 * ((k * 37 + Math.floor(now / 45) * 13) % 10) / 10) * fast, x = back * wide * (1.2 + (k % 3) * .5)
        c.strokeStyle = `rgba(247,247,242,${(.34 * fast).toFixed(3)})`; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + back * l, y); c.stroke()
      }
      c.restore()
    }
    drive(car, wide, Math.max(-.42, Math.min(.42, (point(Math.min(N - .01, s + .05))[2] - car[2]) * 1.6)))
    bits = bits.filter(b => (b.life += dt) < b.end)
    for (const b of bits) {
      b.vy += H * 1.5 * dt; b.vx *= 1 - dt * 1.3; b.vy *= 1 - dt * 1.1; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.s * dt
      c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.scale(1, Math.cos(b.a * 1.7)); c.globalAlpha = clamp((b.end - b.life) * 2.5); c.fillStyle = b.f; c.fillRect(-b.w / 2, -b.w / 3, b.w, b.w * .66); c.restore()
    }
  }
  // A small single-seater from above
  function drive([x, y, q], wide, steer) {
    const u = wide / 11
    c.save(); c.translate(x, y); c.rotate(q); c.scale(u, u)
    const box = (a, b, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(a, b, w, h, r); c.fill() }
    for (const e of [-1, 1]) { box(-9.4, e * 3.6 - 1.15, 4.4, 2.3, .5, '#07080a'); c.save(); c.translate(6.5, e * 3.5); c.rotate(steer); box(-1.9, -1, 3.8, 2, .5, '#07080a'); c.restore(); box(-6.8, e * 2 - .25, .5, .5 + 1.6, 0, '#8b919b') }
    c.strokeStyle = '#8b919b'; c.lineWidth = .4; c.beginPath(); for (const e of [-1, 1]) { c.moveTo(4.6, e * .8); c.lineTo(6.4, e * 3); c.moveTo(-4, e); c.lineTo(-7, e * 3) } c.stroke()
    box(-11.6, -3.6, 2, 7.2, .4, '#ff631e'); box(10, -4.3, 1.9, 8.6, .7, '#ff631e')
    c.fillStyle = '#f7f7f2'; c.beginPath(); c.moveTo(11, -.7); c.lineTo(5, -1.15); c.lineTo(2.6, -1.5); c.quadraticCurveTo(1, -2.9, -1.6, -2.8); c.lineTo(-8.6, -1.2); c.lineTo(-10, -.8); c.lineTo(-10, .8); c.lineTo(-8.6, 1.2); c.lineTo(-1.6, 2.8); c.quadraticCurveTo(1, 2.9, 2.6, 1.5); c.lineTo(5, 1.15); c.lineTo(11, .7); c.closePath(); c.fill()
    box(-.6, -1, 3.4, 2, 1, '#14171b'); c.fillStyle = '#ff631e'; c.beginPath(); c.arc(.7, 0, .85, 0, 7); c.fill()
    box(-8.6, -.3, 7, .6, .3, '#ff631e')
    c.restore()
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw) } }
  years.forEach((b, i) => b.onclick = () => {
    const r = root.getBoundingClientRect(), y = scrollY + r.top + (r.height - H) * i / (N - 1)
    window.smoothSite ? smoothSite.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y })
  })
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) { s = -1; speed = 0; bits = [] } last = -1; queue() }).observe(root)
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', build)
  build()
})()
