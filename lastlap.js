/* The last lap of the 2021 season, rebuilt in 3D and driven by scrolling.
   Track outline: F1 Circuits by Tomislav Bacinger. The order, the corners and the winning gap are
   from the race reports; where exactly each car is between those moments is my own guess. */
(function () {
  const root = document.querySelector('.lastlap')
  if (!root) return
  const OUTLINE = [-13,68,227,100,240,104,249,114,256,128,257,141,253,155,215,317,208,335,199,348,184,361,172,367,104,388,81,399,64,411,49,425,38,438,29,449,19,474,15,493,15,513,19,537,27,562,44,627,50,675,50,708,47,738,28,889,16,984,14,995,11,1004,4,1014,-8,1024,-16,1026,-24,1027,-32,1026,-41,1022,-47,1016,-51,1010,-56,1000,-71,956,-85,892,-205,537,-252,399,-278,322,-298,263,-318,189,-361,53,-402,-69,-406,-81,-408,-90,-406,-95,-402,-101,-391,-101,-353,-96,-345,-96,-338,-104,-316,-186,-312,-202,-298,-236,-286,-260,-259,-299,-228,-334,-190,-367,-27,-495,11,-525,40,-546,79,-571,113,-590,167,-616,216,-638,290,-673,321,-685,339,-685,358,-681,375,-672,384,-663,390,-654,396,-642,400,-629,402,-618,400,-599,396,-585,391,-571,383,-560,372,-549,357,-539,343,-533,321,-530,149,-516,128,-513,119,-511,109,-508,17,-451,7,-444,1,-436,-5,-419,-27,-319,-26,-311,-21,-306,-13,-304,64,-292,73,-288,78,-285,84,-279,90,-268,92,-254,92,-185,87,-173,80,-166,69,-162,55,-159,42,-157,26,-157,9,-158,-150,-182,-164,-183,-182,-182,-199,-180,-211,-176,-218,-169,-227,-160,-270,-81,-293,-44,-298,-34,-301,-19,-302,-7,-303,7,-300,17,-294,24,-287,28,-270,31]
  const view = root.querySelector('.lview'), $ = q => view.querySelector(q)
  // What is on screen, from and to (share of the scroll)
  const beats = [
    [0, .085, `<h2><span>The last <em>lap</em></span></h2><p>Abu Dhabi, 12 December 2021. Max and Lewis Hamilton arrive level on 369.5 points. One lap decides the title.</p>`],
    [.125, .225, `<h3><span>Lap 58</span></h3><p>The safety car pulls in. Hamilton leads on old hard tyres. Max is right behind him on new softs.</p>`],
    [.385, .475, `<h3><span>Turn <em>5</em></span></h3><p>Max goes for the inside.</p>`],
    [.488, .565, `<h3><span>Into <em>first</em></span></h3><p>He leads the race for the first time all day, with most of a lap left to defend.</p>`],
    [.725, .81, `<h3><span>Turn <em>9</em></span></h3><p>Hamilton comes back, side by side. Max holds him off.</p>`],
    [.845, .915, `<h3><span>Nearly <em>home</em></span></h3><p>Under the hotel and round to the line.</p>`],
    [.974, 1.01, `<h2><span>World</span><span><em>Champion</em></span></h2><p>By 2.256 seconds. The first of four in a row.</p>`, 'mid']
  ]
  view.innerHTML = `<canvas aria-hidden="true"></canvas><div class="lflash"></div>${beats.map(b => `<div class="lbeat ${b[3] || ''}">${b[2]}</div>`).join('')}
   <div class="ltower" aria-hidden="true"><small><b>Lap</b><b>58/58</b></small><ol><li class="ham" style="--c:#19d3c5"><i>1</i>HAM<span>Hard</span></li><li class="max p2" style="--c:#ff631e"><i>2</i>VER<span>Soft</span></li></ol></div>
   <div class="lmap" aria-hidden="true"><svg><path stroke="#ffffff66" stroke-width="13"/><path class="run" stroke="#ff631e" stroke-width="13" pathLength="1" stroke-dasharray="0 1"/><circle r="25" fill="#19d3c5"/><circle r="29" fill="#ff631e"/></svg></div>
   <div class="ltag" style="--c:#19d3c5;--t:#06080c" aria-hidden="true">HAM</div><div class="ltag" style="--c:#ff631e;--t:#06080c" aria-hidden="true">VER</div>
   <div class="lnote">Car positions between the key moments are approximate.</div>`
  const cards = [...view.querySelectorAll('.lbeat')]
  if (Shell.still) { root.classList.add('flat'); return }

  const clamp = v => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }
  // Smooth curve through [x, y] pairs that never overshoots
  function curve(k) {
    const n = k.length, h = [], d = [], m = []
    for (let i = 0; i < n - 1; i++) { h[i] = k[i + 1][0] - k[i][0]; d[i] = (k[i + 1][1] - k[i][1]) / h[i] }
    m[0] = d[0]; m[n - 1] = d[n - 2]
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])
    return x => {
      if (x <= k[0][0]) return k[0][1]; if (x >= k[n - 1][0]) return k[n - 1][1]
      let i = 0; while (x > k[i + 1][0]) i++
      const t = (x - k[i][0]) / h[i], a = t * t, b = a * t
      return (2 * b - 3 * a + 1) * k[i][1] + (b - 2 * a + t) * h[i] * m[i] + (3 * a - 2 * b) * k[i + 1][1] + (b - a) * h[i] * m[i + 1]
    }
  }
  // Scroll to metres round the lap: slow through the two fights, quick everywhere else
  const metres = curve([[0, -150], [.09, -90], [.16, 60], [.27, 620], [.35, 1040], [.4, 1185], [.5, 1318], [.56, 1470], [.655, 2330], [.7, 2560], [.755, 3250], [.8, 3520], [.835, 3760], [.9, 4560], [.94, 5110], [.968, 5279], [1, 5440]])
  // Hamilton's place compared with Max, and how far each is from the middle of the road (left is +)
  const gap = curve([[-150, 15], [600, 15], [1050, 11], [1180, 5], [1262, 0], [1320, -7], [1430, -13], [1900, -11], [2330, -5], [2490, -6], [2620, -15], [3000, -13], [3340, -4], [3470, -2], [3580, -6], [3760, -17], [4300, -45], [5279, -130], [5480, -140]])
  const latMax = curve([[-150, 1.5], [150, -2], [700, 0], [1000, .5], [1130, 3.7], [1300, 3.6], [1450, -2], [1650, 2.5], [1850, -2], [2100, 2], [2380, 3.4], [2540, 3], [2760, -1], [3000, 2.4], [3300, 3.4], [3600, 3.6], [3850, -1], [4400, 1], [5480, 0]])
  const latHam = curve([[-150, -1], [150, 1], [900, 0], [1130, -1.4], [1300, -3.2], [1450, -1], [1750, -.5], [2150, -2.8], [2500, -3.4], [2760, 0], [3050, -1.5], [3300, -3.4], [3600, -3.9], [3850, 0], [5480, 0]])

  let started = false
  new IntersectionObserver(([e], o) => { if (e.isIntersecting && !started) { started = true; o.disconnect(); import(new URL('assets/three.min.js', document.baseURI).href).then(start).catch(() => root.classList.add('flat')) } }, { rootMargin: '150% 0px' }).observe(root)

  function start(T) {
    T.ColorManagement.enabled = false
    const canvas = $('canvas'), phone = innerWidth < 760
    let gl
    try { gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }) } catch (e) { root.classList.add('flat'); return }
    gl.outputColorSpace = T.LinearSRGBColorSpace
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, .5, 3200), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
    const NIGHT = new T.Color('#070a10'); scene.background = NIGHT; scene.fog = new T.FogExp2(NIGHT, .0021)
    const time = { value: 0 }, fogs = { value: .0021 }

    // ---- Road. Half size, so a car fills more of it
    const SCALE = .5, raw = []; for (let i = 0; i < OUTLINE.length; i += 2) raw.push([OUTLINE[i] * SCALE, -OUTLINE[i + 1] * SCALE])
    const LONG = 5278, N = 1320, HALF = 6.6
    const seg = raw.map((p, i) => { const q = raw[(i + 1) % raw.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) }), total = seg.reduce((a, b) => a + b)
    let line = [], at = 0, gone = 0
    for (let i = 0; i < N; i++) { const d = i / N * total; while (gone + seg[at] < d) gone += seg[at++]; const t = (d - gone) / seg[at], a = raw[at], b = raw[(at + 1) % raw.length]; line.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]) }
    for (let k = 0; k < 10; k++) line = line.map((p, i) => { const a = line[(i + N - 1) % N], b = line[(i + 1) % N]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4] })
    const dir = line.map((p, i) => { const a = line[(i + N - 1) % N], b = line[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] })
    let bend = dir.map((d, i) => { const e = dir[(i + 4) % N], c = dir[(i + N - 4) % N]; return Math.atan2(c[1] * e[0] - c[0] * e[1], c[0] * e[0] + c[1] * e[1]) })
    for (let k = 0; k < 8; k++) bend = bend.map((b, i) => (bend[(i + N - 1) % N] + 2 * b + bend[(i + 1) % N]) / 4)
    // A place on the lap: metres round, units to the left
    const spot = (m, lat = 0, y = 0, out = V()) => {
      const f = ((m / LONG * N) % N + N) % N, i = Math.floor(f), t = f - i, a = line[i], b = line[(i + 1) % N], d = dir[i], e = dir[(i + 1) % N], dx = mix(d[0], e[0], t), dz = mix(d[1], e[1], t)
      return out.set(mix(a[0], b[0], t) + dz * lat, y, mix(a[1], b[1], t) - dx * lat)
    }
    const heading = m => { const a = spot(m - 3), b = spot(m + 3); return Math.atan2(b.x - a.x, b.z - a.z) }
    // A strip that follows the lap between two offsets
    function strip(l0, l1, y0, y1, keep) {
      const pos = [], uv = [], cur = [], idx = []
      for (let i = 0; i <= N; i++) { const m = i / N * LONG, a = spot(m, l0, y0), b = spot(m, l1, y1); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); uv.push(m, l0, m, l1); cur.push(bend[i % N], bend[i % N]) }
      for (let i = 0; i < N; i++) if (!keep || keep(i / N * LONG, bend[i])) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('cur', new T.BufferAttribute(new Float32Array(cur), 1)); g.setIndex(idx); return g
    }
    const LAMP = 88 // metres between floodlights
    const flat = (g, body, more = {}) => { const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { time, fogs, sky: { value: NIGHT }, ...more.uniforms }, transparent: !!more.transparent, depthWrite: more.depthWrite ?? !more.transparent, polygonOffset: !!more.lift, polygonOffsetFactor: -(more.lift || 0), polygonOffsetUnits: -(more.lift || 0) * 4,
      vertexShader: 'attribute float cur;varying vec2 v;varying float d,k;varying vec3 w;void main(){v=uv;k=cur;w=position;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader: `uniform float time,fogs;uniform vec3 sky;varying vec2 v;varying float d,k;varying vec3 w;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float aa(float e,float x){float q=fwidth(x);return smoothstep(e+q,e-q,x);}
      float lamp(){return .62+.38*cos(v.x/${LAMP}.*6.2832);}
      vec4 fog(vec3 c,float a){float f=1.-exp(-fogs*fogs*d*d);return vec4(mix(c,sky,f),a);}
      void main(){${body}}` })); scene.add(m); return m }

    // Land, then the painted run-off, then the road
    const land = new T.PlaneGeometry(6000, 6000); land.rotateX(-Math.PI / 2); land.translate(0, -.6, 0); land.setAttribute('cur', new T.BufferAttribute(new Float32Array(4), 1))
    flat(land, 'float g=n(w.xz*.018)*.6+n(w.xz*.09)*.4;vec3 c=mix(vec3(.030,.040,.058),vec3(.052,.066,.090),g);gl_FragColor=fog(c,1.);')
    flat(strip(-46, 46, -.3, -.3), `float o=abs(v.y),l=lamp();vec3 c=mix(vec3(.085,.105,.14),vec3(.05,.065,.09),n(w.xz*.12));
      float turn=smoothstep(.05,.12,abs(k));float blue=turn*step(o,24.);float s=step(.5,fract((v.x+o*1.4)/16.));
      c=mix(c,mix(vec3(.05,.17,.42),vec3(.10,.33,.62),s),blue*.85);c*=.6+l*1.1;gl_FragColor=fog(c*smoothstep(46.,14.,o)+vec3(.030,.040,.058)*(1.-smoothstep(46.,14.,o)),smoothstep(46.,32.,o));`, { transparent: true, lift: 1 })
    flat(strip(-HALF, HALF, 0, 0), `float o=abs(v.y),l=lamp();float g=n(vec2(v.x*1.5,v.y*2.6))*.5+n(vec2(v.x*.25,v.y*.7))*.5;
      vec3 c=mix(vec3(.135,.148,.175),vec3(.205,.22,.25),g);c*=1.-.32*exp(-pow((v.y+k*14.)/2.3,2.));
      c*=.55+l*1.05;c+=vec3(.16,.17,.2)*pow(l,5.)*exp(-o*o*.05);
      vec3 white=vec3(.93,.94,.96)*(.55+l*.6);float q=fwidth(o)*1.2;c=mix(c,white,smoothstep(5.72-q,5.72+q,o)*smoothstep(6.12+q,6.12-q,o));
      float m=mod(v.x+30.,5278.)-30.;if(m>-6.&&m<6.){float ch=mod(floor((m+6.)/2.4)+floor((v.y+7.)/1.2),2.);c=mix(c,mix(vec3(.02),white*1.25,ch),step(o,5.7));}
      if(m<-14.||m>5000.){float b=mod(5278.-mod(v.x,5278.),16.);float sd=step(0.,v.y)*8.;b=mod(b+sd,16.);c=mix(c,white,aa(.35,abs(b-3.))*step(abs(o-3.),1.35));}
      gl_FragColor=fog(c,1.);`, { lift: 3 })
    for (const e of [-1, 1]) {
      // Kerbs in the corners, walls with a lit top all the way round
      flat(strip(e * 6.1, e * 7.9, .02, .16, (m, b) => Math.abs(b) > .035), `float s=step(.5,fract(v.x/9.));vec3 c=mix(vec3(.93,.94,.96),vec3(.09,.35,.86),s)*(.5+lamp()*.65);gl_FragColor=fog(c,1.);`, { lift: 4 })
      const free = m => !(m > 2440 && m < 2660 && e > 0)
      flat(strip(e * 15, e * 15, -.3, 1.7, free), `float y=w.y;vec3 c=mix(vec3(.10,.115,.14),vec3(.2,.22,.26),step(.5,fract(v.x/7.)))*(.5+lamp()*.7);c=mix(c,vec3(1.,.39,.12)*1.1,step(1.42,y));gl_FragColor=fog(c,1.);`)
    }

    // ---- Lamps, stands, buildings
    const dot = new T.BufferGeometry(), dots = [], tint = [], size = [], blink = []
    const glow = (p, c, s, b = 0) => { dots.push(p.x, p.y, p.z); tint.push(...c); size.push(s); blink.push(b) }
    const poles = [], boxes = [], rnd = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647 })()
    const clear = (p, r) => line.every((q, i) => i % 3 || Math.hypot(q[0] - p.x, q[1] - p.z) > r)
    for (let m = 0; m < LONG; m += LAMP) { const e = (m / LAMP) % 2 ? 1 : -1; let p = spot(m, e * 21); if (!clear(p, 17)) p = spot(m, -e * 21); if (!clear(p, 17) || m > 5150 || m < 60) continue; poles.push(p); const t = p.clone(); t.y = 21; glow(t, [1, .96, .86], 13); glow(t, [.75, .85, 1], 40, -1) }
    const pole = new T.InstancedMesh(new T.CylinderGeometry(.16, .3, 21, 5), new T.MeshBasicMaterial({ color: '#2a313c' }), poles.length), o3 = new T.Object3D()
    poles.forEach((p, i) => { o3.position.set(p.x, 10.5, p.z); o3.updateMatrix(); pole.setMatrixAt(i, o3.matrix) }); scene.add(pole)
    const addBox = (x, y, z, w, h, d, r, c) => boxes.push([x, y, z, w, h, d, r, c])
    function stand(from, to, side) {
      for (let m = from; m < to; m += 17) for (let row = 0; row < 7; row++) {
        const p = spot(m, side * (23 + row * 2.6)); if (row > 0 && !clear(p, 18)) continue
        addBox(p.x, .7 + row * 1.25, p.z, 2.7, 1.4 + row * 2.5, 9, heading(m), row % 2 ? '#1a2029' : '#212834')
        for (let k = 0; k < (phone ? 5 : 11); k++) { const q = spot(m + (rnd() - .5) * 16, side * (23 + row * 2.6 + (rnd() - .5) * 2), 2.1 + row * 2.45 + rnd() * .5), v = rnd(); glow(q, v < .55 ? [1, .42, .1] : v < .8 ? [.9, .9, .95] : [.35, .55, .95], .9 + rnd() * .8, .2 + rnd()) }
      }
      for (let m = from; m < to; m += 17) { const p = spot(m, side * 34); if (clear(p, 20)) addBox(p.x, 20.5, p.z, 26, .5, 8.9, heading(m), '#39424f') }
    }
    stand(-190, 160, -1); stand(1130, 1400, -1); stand(2360, 2500, -1); stand(3440, 3700, -1); stand(4060, 4170, 1)
    // Pit building
    for (let m = -200; m < 170; m += 20) { const p = spot(m, 27); addBox(p.x, 5, p.z, 12, 11, 10.4, heading(m), '#1c222c'); for (let k = 0; k < 6; k++) glow(spot(m + k * 3.2, 19.6, 3.4 + (k % 2) * 3.6), [.5, .62, .8], 1.3) }
    // Boats in the marina, and the town around it
    for (let i = 0; i < 34; i++) { const p = V(18 + rnd() * 95, 0, 172 + rnd() * 80); if (!clear(p, 26)) continue; const r = rnd() * 6; addBox(p.x, .6, p.z, 3, 2, 11, r, '#c9d2dc'); addBox(p.x, 2.3, p.z, 2.2, 1.7, 5, r, '#8e9cab'); for (let k = 0; k < 5; k++) glow(V(p.x + rnd() * 5 - 2.5, 3 + rnd() * 3, p.z + rnd() * 7 - 3.5), [1, .85, .6], 1.8) }
    for (let i = 0; i < (phone ? 240 : 520); i++) { const a = rnd() * 6.283, r = 300 + rnd() * 900, p = V(Math.cos(a) * r, 0, Math.sin(a) * r * 1.2 - 60); if (!clear(p, 90)) continue; const h = 4 + rnd() * rnd() * 50; if (i % 2) addBox(p.x, h / 2, p.z, 9 + rnd() * 12, h, 9 + rnd() * 12, a, '#121821'); for (let k = 0; k < 3; k++) glow(V(p.x + rnd() * 14 - 7, rnd() * h, p.z + 9), rnd() < .7 ? [1, .8, .5] : [.6, .8, 1], 3 + rnd() * 3) }
    const block = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: '#fff' }), boxes.length), paint = new T.Color()
    boxes.forEach(([x, y, z, w, h, d, r, c], i) => { o3.position.set(x, y, z); o3.rotation.set(0, r, 0); o3.scale.set(w, h, d); o3.updateMatrix(); block.setMatrixAt(i, o3.matrix); block.setColorAt(i, paint.set(c)) }); scene.add(block)
    dot.setAttribute('position', new T.BufferAttribute(new Float32Array(dots), 3)); dot.setAttribute('tint', new T.BufferAttribute(new Float32Array(tint), 3)); dot.setAttribute('size', new T.BufferAttribute(new Float32Array(size), 1)); dot.setAttribute('blink', new T.BufferAttribute(new Float32Array(blink), 1))
    const high = { value: 800 }
    const spark = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { time, high, fogs },
      vertexShader: 'attribute vec3 tint;attribute float size,blink;uniform float time,high,fogs;varying vec3 c;varying float soft;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;float b=blink>0.?.45+.55*sin(time*(1.5+blink*3.)+blink*40.):1.;soft=blink<0.?1.:0.;c=tint*b*exp(-fogs*fogs*d*d*.35)*(blink<0.?.2:1.);gl_PointSize=min(size*high/d*1.25,high*.45);if(gl_PointSize<1.6){c*=gl_PointSize/1.6;gl_PointSize=1.6;}gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec3 c;varying float soft;void main(){float r=length(gl_PointCoord-.5)*2.;float a=soft>.5?pow(max(0.,1.-r),2.2):smoothstep(1.,.1,r);gl_FragColor=vec4(c*a,1.);}' })
    const lights = new T.Points(dot, spark); lights.frustumCulled = false; scene.add(lights)

    // The hotel: a net of lights over the road
    const net = new T.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), hp = net.attributes.position, seen = [], hub = spot(4600, 0)
    for (let j = 0; j < 14; j++) for (let i = 0; i < 40; i++) { const a = j * 41 + i; for (const b of [a + 42, a + 1 + 41 - 1, a + 1]) seen.push(hp.getX(a), hp.getY(a), hp.getZ(a), hp.getX(b), hp.getY(b), hp.getZ(b)) }
    const mesh = new T.BufferGeometry(); mesh.setAttribute('position', new T.BufferAttribute(new Float32Array(seen), 3))
    const hotel = new T.LineSegments(mesh, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { time, fogs }, vertexShader: 'varying vec3 q;varying float d;void main(){q=position;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float time,fogs;varying vec3 q;varying float d;void main(){float a=.5+.5*sin(q.x*5.+q.y*6.-time*1.1);vec3 c=mix(vec3(.25,.35,1.),vec3(1.,.3,.55),a);c=mix(c,vec3(1.,.45,.12),smoothstep(.6,1.,sin(q.z*3.+time*.7)));gl_FragColor=vec4(c*.75*exp(-fogs*fogs*d*d*.5),1.);}' }))
    hotel.position.set(hub.x, 13, hub.z); hotel.rotation.y = heading(4600) + .2; hotel.scale.set(27, 24, 62); scene.add(hotel)

    // Gantry over the line
    const frame = new T.Group(), dark = new T.MeshLambertMaterial({ color: '#2b323d' }), hot = new T.MeshBasicMaterial({ color: '#ff631e' }), bar = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); frame.add(b) }
    bar(1, 13, 1, -12, 6, 0, dark); bar(1, 13, 1, 12, 6, 0, dark); bar(25, 2.6, 1, 0, 12, 0, dark); bar(25, .35, 1.1, 0, 10.6, 0, hot)
    const startAt = spot(0); frame.position.copy(startAt); frame.rotation.y = heading(0); scene.add(frame)
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) bar(1.3, 1.1, 1.06, -5.2 + i * 1.3, 11.5 + j * 1.1, 0, new T.MeshBasicMaterial({ color: '#f4f4ee' }))

    // ---- Cars
    scene.add(new T.HemisphereLight('#dbe6ff', '#364159', 2.3))
    const sun = new T.DirectionalLight('#fff3df', 2.6); sun.position.set(40, 90, 30); scene.add(sun)
    const rim = new T.DirectionalLight('#9dbcff', 1.8); rim.position.set(-60, 40, -50); scene.add(rim)
    // A block that can be wider or taller at one end. Forward is +z
    function wedge(z0, w0, y0, h0, z1, w1, y1, h1, x = 0, x1 = x) {
      const g = new T.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position
      for (let i = 0; i < p.count; i++) { const f = p.getZ(i) > 0; p.setXYZ(i, p.getX(i) * (f ? w1 : w0) + (f ? x1 : x), (f ? y1 : y0) + (p.getY(i) + .5) * (f ? h1 : h0), f ? z1 : z0) }
      g.computeVertexNormals(); return g
    }
    function car(c) {
      const parts = [], put = (g, col) => { g = g.index ? g.toNonIndexed() : g; const a = new Float32Array(g.attributes.position.count * 3), q = new T.Color(col); for (let i = 0; i < a.length; i += 3) { a[i] = q.r; a[i + 1] = q.g; a[i + 2] = q.b } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); parts.push(g) }
      put(wedge(-2.5, 1.5, .12, .07, 1.2, 2.3, .12, .07), '#0a0c10')                                  // floor
      put(wedge(1.1, .92, .24, .62, 3.25, .34, .3, .2), c.nose); put(wedge(3.25, .34, .3, .2, 3.55, .28, .3, .12), c.tip) // nose
      put(wedge(-.3, .98, .2, .72, 1.1, .92, .22, .64), c.body)                                        // cockpit
      for (const e of [-1, 1]) { put(wedge(-2.1, .35, .2, .32, .1, .9, .2, .62, e * .42, e * .86), c.side); put(wedge(.1, .9, .2, .62, .55, .82, .28, .5, e * .86, e * .84), c.stripe)
        put(wedge(3.05, .06, .1, .34, 3.75, .06, .1, .26, e * 1.38), c.accent); put(wedge(-3.25, .06, .42, .95, -2.55, .06, .42, .95, e * .86), c.accent) }
      put(wedge(-2.7, .2, .3, .32, -.35, .72, .3, 1.02), c.body); put(wedge(-1.1, .22, 1.02, .16, -.3, .34, 1.1, .32), c.stripe)          // engine cover, air intake
      put(wedge(-2.6, .05, .5, .5, -.9, .05, .8, .55), c.stripe)
      put(wedge(3.1, 2.7, .12, .05, 3.62, 2.7, .1, .05), c.wing); put(wedge(2.95, 2.7, .24, .04, 3.2, 2.7, .19, .04), c.accent)   // front wing
      put(wedge(-3.2, 1.68, 1.18, .05, -2.75, 1.68, 1.12, .05), c.wing); put(wedge(-3.3, 1.68, 1.33, .05, -3.05, 1.68, 1.22, .05), c.accent)  // rear wing
      const ring = new T.TorusGeometry(.42, .05, 6, 18, Math.PI * 1.25); ring.rotateX(-Math.PI / 2); ring.rotateY(-Math.PI * .125); ring.translate(0, 1.13, .35); put(ring, '#0d0f13'); put(wedge(.74, .06, .84, .3, .82, .06, .8, .32), '#0d0f13') // halo
      const head = new T.SphereGeometry(.23, 12, 9); head.translate(0, 1, .2); put(head, c.helmet)
      for (const e of [-1, 1]) for (const z of [2.35, -2.05]) put(wedge(z - .06, .9, .42, .05, z + .06, .9, .42, .05, e * .66), '#14171c')
      const g = new T.Group(), body = new T.Mesh(T.mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true })); g.add(body)
      const tyre = T.mergeGeometries([new T.CylinderGeometry(.46, .46, .5, 18), new T.CylinderGeometry(.36, .36, .515, 18, 1, false, 0, 6.283)].map((t, i) => { t = t.toNonIndexed(); t.rotateZ(Math.PI / 2); const a = new Float32Array(t.attributes.position.count * 3), q = new T.Color(i ? c.tyre : '#0b0d10'); for (let k = 0; k < a.length; k += 3) { a[k] = q.r; a[k + 1] = q.g; a[k + 2] = q.b } t.setAttribute('color', new T.BufferAttribute(a, 3)); return t }))
      const rimmed = T.mergeGeometries([tyre, (() => { const t = new T.CylinderGeometry(.3, .3, .525, 6).toNonIndexed(); t.rotateZ(Math.PI / 2); const a = new Float32Array(t.attributes.position.count * 3).fill(.09); t.setAttribute('color', new T.BufferAttribute(a, 3)); return t })()])
      const wheels = [[-1.12, 2.35], [1.12, 2.35], [-1.1, -2.05], [1.1, -2.05]].map(([x, z], i) => { const w = new T.Mesh(rimmed, body.material), hold = new T.Group(); w.scale.x = i > 1 ? 1.2 : .92; hold.position.set(x, .46, z); hold.add(w); g.add(hold); return { w, hold } })
      const shade = new T.Mesh(new T.PlaneGeometry(4.4, 9), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -30, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){vec2 q=abs(v);float a=smoothstep(1.,.45,q.x)*smoothstep(1.,.6,q.y);gl_FragColor=vec4(0.,0.,0.,a*.75);}' }))
      shade.rotation.x = -Math.PI / 2; shade.position.y = .04; g.add(shade)
      const lamp = new T.Mesh(new T.BoxGeometry(.24, .2, .06), new T.MeshBasicMaterial({ color: '#ff2a1c' })); lamp.position.set(0, .5, -2.78); g.add(lamp)
      scene.add(g)
      // Light it leaves on the road
      const M = 46, tail = new T.BufferGeometry(), tp = new Float32Array(M * 6), tu = new Float32Array(M * 4), ti = []
      for (let i = 0; i < M; i++) { tu.set([i / (M - 1), 0, i / (M - 1), 1], i * 4); if (i < M - 1) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) }
      tail.setAttribute('position', new T.BufferAttribute(tp, 3)); tail.setAttribute('uv', new T.BufferAttribute(tu, 2)); tail.setIndex(ti)
      const trail = new T.Mesh(tail, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(c.light) }, k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float k;varying vec2 v;void main(){float a=pow(1.-v.x,1.6)*pow(1.-abs(v.y-.5)*2.,1.4);gl_FragColor=vec4(c*a*k,1.);}' }))
      trail.frustumCulled = false; scene.add(trail)
      return { g, wheels, lamp, tail, tp, trail, M, pos: V(), m: 0, lat: 0, yaw: 0 }
    }
    const max = car({ body: '#1a2f63', nose: '#203872', tip: '#ffc926', side: '#1a2f68', stripe: '#dd1f33', accent: '#dd1f33', wing: '#1a2f63', helmet: '#ff631e', tyre: '#d8283a', light: '#ff5a14' })
    const ham = car({ body: '#22272e', nose: '#2b3139', tip: '#17cdbf', side: '#1b2026', stripe: '#17cdbf', accent: '#17cdbf', wing: '#22272e', helmet: '#8a3fe0', tyre: '#e9ebee', light: '#0fae9f' })
    const DROP = .06
    function place(c, m, lat, latOf, lead, spin) {
      c.m = m; c.lat = lat; spot(m, lat, DROP, c.pos); c.g.position.copy(c.pos)
      const drift = Math.atan2((latOf(lead + 8) - latOf(lead - 8)), 16 * SCALE), yaw = heading(m) + drift
      c.yaw = yaw; c.g.rotation.y = yaw
      const f = ((m / LONG * N) % N + N) % N, b = bend[Math.floor(f)]
      c.wheels.forEach((w, i) => { w.w.rotation.x = spin / .46; if (i < 2) w.hold.rotation.y = Math.max(-.4, Math.min(.4, b * 2.1 + drift * .8)) })
      c.g.rotation.z = Math.max(-.03, Math.min(.03, b * .12))
      for (let i = 0; i < c.M; i++) { const back = i / (c.M - 1) * 105 + 4, l = latOf(lead - back), a = spot(m - back, l - .75, .1), z = spot(m - back, l + .75, .1); c.tp.set([a.x, a.y, a.z, z.x, z.y, z.z], i * 6) }
      c.tail.attributes.position.needsUpdate = true
    }

    // ---- Fireworks over the line at the end
    const F = phone ? 700 : 1500, fg = new T.BufferGeometry(), fa = new Float32Array(F * 3), fb = new Float32Array(F * 4), fc = new Float32Array(F * 3), shades = [[1, .39, .12], [1, .72, .3], [1, .95, .85], [.95, .2, .2]]
    for (let i = 0; i < F; i++) { const b = i % 14, u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - u * u), s = 30 + rnd() * 12; fa.set([r * Math.cos(a) * s, u * s, r * Math.sin(a) * s], i * 3); fb.set([b, (b * .377) % 1, ((b * 5) % 14 - 6.5) * 17, 62 + (b * 5 % 6) * 11], i * 4); fc.set(shades[b % 4], i * 3) }
    fg.setAttribute('position', new T.BufferAttribute(fa, 3)); fg.setAttribute('b', new T.BufferAttribute(fb, 4)); fg.setAttribute('tint', new T.BufferAttribute(fc, 3))
    const show = { value: 0 }, fire = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { time, show, high },
      vertexShader: 'attribute vec4 b;attribute vec3 tint;uniform float time,show,high;varying vec3 c;void main(){float t=fract(time*.42+b.y);float e=1.-pow(1.-t,3.);vec3 p=position*e+vec3(b.z,b.w-t*t*13.,(b.y-.5)*70.);vec4 q=modelViewMatrix*vec4(p,1.);c=tint*pow(1.-t,1.4)*show*(1.+2.*exp(-t*14.));gl_PointSize=max(2.2,2.5*high/-q.z);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*smoothstep(1.,.1,r)*1.7,1.);}' }))
    const far = spot(170, 0); fire.position.set(far.x, 0, far.z); fire.rotation.y = heading(0); fire.frustumCulled = false; scene.add(fire)

    // ---- Camera. Each shot returns where it stands, what it looks at and its lens
    const UP = V(0, 1, 0), near = (c, back, left, up) => { const y = heading(c.m), s = Math.sin(y), k = Math.cos(y); return V(c.pos.x - s * back + k * left, up, c.pos.z - k * back - s * left) }
    const both = (h = 1) => max.pos.clone().lerp(ham.pos, .5).setY(h)
    let wide = true
    const shots = [
      [0, .1, p => { const t = p / .1, k = wide ? 1 : 1.5; const c = V(mix(-5, 40, t), 0, mix(wide ? -85 : -10, -60, t)); if (!wide) return [c.clone().add(V(0, mix(800, 420, t), mix(260, 200, t))), c, 42, V(0, .2, -1)]; return [c.clone().add(V(mix(-330, -170, t) * k, mix(640, 420, t) * k, mix(60, 90, t))), c, 42, V(1, 0, -.05)] }],
      [.1, .3, p => [near(max, 15 - (p - .1) * 14, -2.4, 5.2), near(ham, -9, 0, .6), 46]],
      [.3, .385, () => [near(max, 9.5, 2.6, 2.7), near(ham, -7, -.8, .9), 52]],
      [.385, .535, p => { const c = spot(1322, 8), a = mix(.25, 1.35, smooth(.385, .535, p)); return [V(c.x + Math.cos(a) * (wide ? 33 : 31), mix(23, 11, smooth(.39, .53, p)) * (wide ? 1 : 1.5), c.z - Math.sin(a) * (wide ? 36 : 32)), both(.5), 40] }],
      [.535, .665, p => [near(max, -13 + (p - .535) * 20, 4.6, 2.5), near(ham, -2, -1, .9), 46]],
      [.665, .73, p => [both().add(V(-52, 40, 6)), both(0), 40]],
      [.73, .825, p => { const c = spot(3560, 30), t = smooth(.73, .825, p); return t < 0 ? 0 : [near(max, mix(-15, -10, t) * (wide ? 1 : 1.75), mix(-9, 9, t), mix(5, 3, t) * (wide ? 1 : 1.4)), both(.7), 47] }],
      [.825, .925, p => [near(max, mix(20, 12, (p - .825) * 10), 3, mix(13, 4.6, (p - .825) * 10)), near(max, -5, 0, mix(-5.5, -2.2, (p - .825) * 10)), 50]],
      [.925, .972, p => [spot(5278 + 40, -8.6, 2), max.pos.clone().lerp(spot(5278, 0), .35).setY(2.2), mix(24, 46, smooth(.94, .97, p))]],
      [.972, 1.01, p => { const t = smooth(.97, 1, p); return [spot(5278 - mix(26, 60, t), mix(2, 0, t), mix(5, 17, t)), spot(5278 + 130, 0, mix(9, 40, t)), 52] }]
    ]
    const FADE = .02, eye = V(), aim = V(), top = V(), rot = V()
    function film(p) {
      let i = shots.findIndex(s => p < s[1]); if (i < 0) i = shots.length - 1
      const A = shots[i][2](p); eye.copy(A[0]); aim.copy(A[1]); top.copy(A[3] || UP); let f = A[2]
      // Glide into the next shot. The last cut is a real cut
      if (i < shots.length - 1 && i !== 8 && i !== 7 && p > shots[i][1] - FADE) { const B = shots[i + 1][2](p), t = smooth(shots[i][1] - FADE, shots[i][1] + FADE, p); eye.lerp(B[0], t); aim.lerp(B[1], t); top.lerp(B[3] || UP, t); f = mix(f, B[2], t) }
      if (i > 0 && i !== 9 && i !== 8 && p < shots[i][0] + FADE) { const B = shots[i - 1][2](p), t = smooth(shots[i][0] - FADE, shots[i][0] + FADE, p); eye.copy(B[0]).lerp(A[0], t); aim.copy(B[1]).lerp(A[1], t); top.copy(B[3] || UP).lerp(A[3] || UP, t); f = mix(B[2], A[2], t) }
      return f
    }

    // ---- Everything on top of the picture
    const tower = $('.ltower'), rows = { ham: $('li.ham'), max: $('li.max') }, map = $('.lmap'), svg = map.querySelector('svg'), dotsOnMap = svg.querySelectorAll('circle'), run = svg.querySelector('.run'), tags = view.querySelectorAll('.ltag'), flash = $('.lflash'), note = $('.lnote')
    const xs = line.map(q => q[0]), ys = line.map(q => q[1]), bx = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    svg.setAttribute('viewBox', `${bx[0]} ${bx[1]} ${bx[2] - bx[0]} ${bx[3] - bx[1]}`)
    const d = 'M' + line.filter((_, i) => i % 4 === 0).map(q => q.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z'; svg.querySelectorAll('path').forEach(q => q.setAttribute('d', d))
    let ahead = null
    function order(p) {
      const lead = ham.m < max.m - 1
      if (lead === ahead) return
      const first = ahead === null; ahead = lead
      rows.max.className = 'max ' + (lead ? 'lead' : 'p2'); rows.ham.className = 'ham ' + (lead ? 'p2' : 'lead')
      rows.max.querySelector('i').textContent = lead ? 1 : 2; rows.ham.querySelector('i').textContent = lead ? 2 : 1
      if (!first && lead && p < .6) flash.animate([{ opacity: .75 }, { opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.2,.8,.3,1)' })
    }
    const tip = V()
    function label(el, c, on, lift = 0) {
      tip.copy(c.pos); tip.y = 2.5; const dist = tip.distanceTo(cam.position); tip.project(cam)
      const ok = on && tip.z < 1 && Math.abs(tip.x) < 1.05 && Math.abs(tip.y) < 1.05
      el.style.opacity = ok ? 1 : 0; if (ok) el.style.transform = `translate(${(tip.x * .5 + .5) * W}px,${(-tip.y * .5 + .5) * H}px) translate(-50%,${-125 - lift * 120}%) scale(${mix(1.05, .85, clamp(dist / 80))})`
    }

    // ---- Run
    let W = 0, H = 0, sharp = Math.min(devicePixelRatio, 1.6), P = -1, live = false, busy = false, then = 0, slow = 0, spin = 0, lastM = null
    function size2() { W = view.clientWidth; H = view.clientHeight; wide = W > H; gl.setPixelRatio(sharp); gl.setSize(W, H, false); cam.aspect = W / H; high.value = H * sharp; wake() }
    function wake() { if (live && !busy) { busy = true; then = performance.now(); requestAnimationFrame(tick) } }
    const progress = () => { const r = root.getBoundingClientRect(); return clamp(-r.top / (r.height - H)) }
    function tick(now) {
      if (!live) { busy = false; return }
      const dt = Math.min(.05, (now - then) / 1000); then = now; time.value += dt
      const goal = progress(); P = P < 0 || Math.abs(goal - P) > .2 ? goal : P + (goal - P) * (1 - Math.exp(-dt * 7))
      paintAt(P)
      // Keep it smooth on weaker graphics cards
      slow = dt > .024 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && sharp > .75) { sharp *= .82; slow = 0; size2() }
      requestAnimationFrame(tick)
    }
    function paintAt(p) {
      const m = metres(p); if (lastM !== null) spin += (m - lastM) * SCALE; lastM = m
      place(max, m, latMax(m), latMax, m, spin); place(ham, m + gap(m), latHam(m), latHam, m, spin)
      max.lamp.visible = ham.lamp.visible = Math.sin(time.value * 26) > -.2
      let f = film(p); if (!wide) f = Math.min(74, f * 1.32)
      cam.fov = f; cam.up.copy(top).normalize(); cam.position.copy(eye); cam.lookAt(aim)
      // A little shake when it is quick
      const k = smooth(.12, .16, p) * (1 - smooth(.94, .96, p)); rot.set(Math.sin(time.value * 31), Math.sin(time.value * 37 + 1), 0).multiplyScalar(.0011 * k); cam.rotateX(rot.x); cam.rotateY(rot.y)
      cam.updateProjectionMatrix(); cam.updateMatrixWorld()
      fogs.value = scene.fog.density = mix(.00045, .0021, smooth(.05, .13, p)); show.value = smooth(.966, .98, p)
      const sky = smooth(.09, .12, p); max.trail.material.uniforms.k.value = ham.trail.material.uniforms.k.value = .9
      const big = mix(wide ? 7 : 9, 1, smooth(.03, .115, p)); max.g.scale.setScalar(big); ham.g.scale.setScalar(big)
      gl.render(scene, cam)
      cards.forEach((c, i) => c.classList.toggle('on', p >= beats[i][0] && p < beats[i][1]))
      const hud = p > .115 && p < .955; tower.classList.toggle('on', hud); map.classList.toggle('on', hud); note.style.opacity = p < .955 && p > .1 ? '' : 0
      order(p); label(tags[1], max, p > .02 && p < .93)
      const a = max.pos.clone().project(cam), b = ham.pos.clone().project(cam), crowd = 1 - clamp((Math.abs(a.x - b.x) * W / 2 - 34) / 24) // lift one tag when they would overlap
      label(tags[0], ham, p > .02 && p < .87, Math.abs(a.y - b.y) * H / 2 < 60 ? crowd : 0)
      run.setAttribute('stroke-dasharray', `${clamp(m / LONG)} 1`)
      ;[ham, max].forEach((c, i) => { const q = spot(c.m); dotsOnMap[i].setAttribute('cx', q.x); dotsOnMap[i].setAttribute('cy', q.z) })
    }
    window.lastLapAt = p => { paintAt(p) } // used for testing
    new IntersectionObserver(([e]) => { live = e.isIntersecting; if (live) { size2(); wake() } else P = -1 }).observe(root)
    addEventListener('resize', size2)
    size2(); paintAt(progress()); view.classList.add('ready')
  }
})()
