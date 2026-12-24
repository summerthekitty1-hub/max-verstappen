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
   <div class="lradio" role="status" aria-label="Team radio"><header><b>Verstappen</b><span>Team radio</span></header><div class="wave" aria-hidden="true">${'<i></i>'.repeat(38)}</div><div class="talk"></div></div>
   <div class="lnote">Car positions between the key moments are approximate.</div>`
  // Real words from the finish and the cooldown lap, shortened (transcripts: RaceFans, Crash.net). [who, words, seconds]
  const RADIO = [['Horner', 'Max Verstappen, you are the world champion! The world champion!', 5], ['Max', 'Oh my God, yes!', 2.6], ['GP', 'Mate, you absolutely deserve it.', 3.2], ['Max', 'I love you so much.', 2.8], ['Max', 'Can we do this for another 10, 15 years together?', 4.6], ['Max', 'Went down to the last lap. Unbelievable.', 3.8], ['GP', 'You enjoy this, mate.', 3.4]]
  const RACE = .85 // share of the scroll before the cooldown lap
  const cards = [...view.querySelectorAll('.lbeat')]
  if (Shell.still) { root.classList.add('flat'); view.querySelector('.talk').innerHTML = RADIO.map(l => `<p class="${l[0]}"><b>${l[0]}</b>${l[1]}</p>`).join(''); return }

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
    const born = performance.now(), canvas = $('canvas'), phone = innerWidth < 760
    let gl
    try { gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }) } catch (e) { root.classList.add('flat'); return }
    gl.outputColorSpace = T.LinearSRGBColorSpace
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, .5, 3200), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
    const NIGHT = new T.Color('#0c1626'); scene.fog = new T.FogExp2(NIGHT, .0021)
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
    const flat = (g, body, more = {}) => { const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { time, fogs, sky: { value: NIGHT }, ads: { value: null }, ...more.uniforms }, transparent: !!more.transparent, depthWrite: more.depthWrite ?? !more.transparent, polygonOffset: !!more.lift, polygonOffsetFactor: -(more.lift || 0), polygonOffsetUnits: -(more.lift || 0) * 4,
      vertexShader: 'attribute float cur;varying vec2 v;varying float d,k;varying vec3 w;void main(){v=uv;k=cur;w=position;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader: `uniform float time,fogs;uniform vec3 sky;uniform sampler2D ads;varying vec2 v;varying float d,k;varying vec3 w;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float aa(float e,float x){float q=fwidth(x);return smoothstep(e+q,e-q,x);}
      float lamp(){return .62+.38*cos(v.x/${LAMP}.*6.2832);}
      vec4 fog(vec3 c,float a){float f=1.-exp(-fogs*fogs*d*d);return vec4(mix(pow(max(c,0.)*1.12,vec3(2.2)),sky,f),a);}
      void main(){${body}}` })); scene.add(m); return m }

    const dome = new T.Mesh(new T.SphereGeometry(2800, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { low: { value: NIGHT } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 low;varying vec3 v;void main(){float h=max(0.,v.y);vec3 c=mix(low*1.25+vec3(.014,.008,.004)*exp(-h*14.),vec3(.0012,.0022,.0055),smoothstep(0.,.42,h));gl_FragColor=vec4(c,1.);}' }))
    dome.frustumCulled = false; scene.add(dome)
    // Boards on the walls
    const print = (w, h, draw) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'); draw(x, w, h); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t }
    const ads = print(2048, 64, (x, w, h) => { const cols = [['#0b4fb8', '#fff'], ['#f2f3f5', '#0d1a33'], ['#ff5a14', '#fff'], ['#0d1a33', '#fff']]; cols.forEach(([b, f], i) => { x.fillStyle = b; x.fillRect(i * w / 4, 0, w / 4, h); x.fillStyle = f; x.font = '800 44px Mona, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(['YAS MARINA CIRCUIT', 'ABU DHABI', 'FAN EDITION', 'SEASON FINALE 2021'][i], (i + .5) * w / 4, h / 2 + 3) }) })
    ads.wrapS = T.RepeatWrapping; ads.colorSpace = ''

    // Land, then the painted run-off, then the road
    const land = new T.PlaneGeometry(6000, 6000); land.rotateX(-Math.PI / 2); land.translate(0, -.6, 0); land.setAttribute('cur', new T.BufferAttribute(new Float32Array(4), 1))
    flat(land, 'float g=n(w.xz*.018)*.6+n(w.xz*.09)*.4;vec3 c=mix(vec3(.12,.12,.125),vec3(.2,.187,.17),g)*(.8+.4*n(w.xz*.6));gl_FragColor=fog(c,1.);')
    flat(strip(-46, 46, -.3, -.3), `float o=abs(v.y),l=lamp();vec3 c=mix(vec3(.17,.18,.2),vec3(.125,.135,.155),n(w.xz*.12))*(.92+.14*n(w.xz*1.7));
      float turn=smoothstep(.05,.12,abs(k));float blue=turn*step(o,24.);float s=step(.5,fract((v.x+o*1.4)/16.));
      c=mix(c,mix(vec3(.05,.15,.36),vec3(.08,.27,.52),s)*(.88+.2*n(w.xz*.7)),blue*.85);c*=.6+l*1.1;gl_FragColor=fog(c*smoothstep(46.,14.,o)+vec3(.15,.147,.145)*(1.-smoothstep(46.,14.,o)),smoothstep(46.,32.,o));`, { transparent: true, lift: 1 })
    flat(strip(-HALF, HALF, 0, 0), `float o=abs(v.y),l=lamp();float g=n(vec2(v.x*1.5,v.y*2.6))*.5+n(vec2(v.x*.25,v.y*.7))*.5;
      float grit=n(vec2(v.x*9.,v.y*17.))*n(vec2(v.x*23.+5.,v.y*41.))*1.6*smoothstep(30.,5.,d);
      vec3 c=mix(vec3(.17,.178,.195),vec3(.245,.25,.265),g)*(.94+grit*.15);
      c*=1.-.06*step(.985,fract(v.x/61.))-.05*smoothstep(.04,.0,abs(v.y+.1))*step(.4,n(vec2(v.x*.01,3.))); // joins in the surface
      float line=v.y+k*14.;c*=1.-.36*exp(-pow(line/2.1,2.)); // rubber on the racing line
      float marks=0.;for(int i=0;i<4;i++){float fi=float(i),q=(fi-1.5)*1.9+sin(v.x*.011+fi*2.)*1.3;marks+=smoothstep(.2,.09,min(abs(v.y-q-.85),abs(v.y-q+.85)))*smoothstep(.56,.74,n(vec2(v.x*.013+fi*7.,fi)));}
      c*=1.-.38*min(marks,1.);c*=.5+l*1.05;
      vec3 e=normalize(cameraPosition-w);float graze=pow(1.-max(e.y,0.),5.);
      c+=vec3(1.,.95,.86)*pow(l,7.)*graze*(.16+.3*n(vec2(v.x*.5,v.y*3.)))*exp(-o*o*.02); // floodlight sheen
            vec3 white=vec3(.80,.81,.83)*(.55+l*.5);float q=fwidth(o)*1.2;c=mix(c,white,smoothstep(5.72-q,5.72+q,o)*smoothstep(6.12+q,6.12-q,o));
      white*=.88+.12*n(v*vec2(.8,6.));float m=mod(v.x+30.,5278.)-30.;if(m>-6.&&m<6.){float ch=mod(floor((m+6.)/2.4)+floor((v.y+7.)/1.2),2.);c=mix(c,mix(vec3(.02),white*1.25,ch),step(o,5.7));}
      if(m<-14.||m>5000.){float b=mod(5278.-mod(v.x,5278.),16.);float sd=step(0.,v.y)*8.;b=mod(b+sd,16.);c=mix(c,white,aa(.35,abs(b-3.))*step(abs(o-3.),1.35));}
      gl_FragColor=fog(c,1.);`, { lift: 3 })
    for (const e of [-1, 1]) {
      // Kerbs in the corners, walls with a lit top all the way round
      flat(strip(e * 6.1, e * 7.9, .02, .16, (m, b) => Math.abs(b) > .035), `float s=step(.5,fract(v.x/9.));vec3 c=mix(vec3(.80,.81,.84),vec3(.07,.27,.68),s)*(.5+lamp()*.55)*(.9+.14*n(v*vec2(.7,5.)));gl_FragColor=fog(c,1.);`, { lift: 4 })
      const free = m => !(m > 2440 && m < 2660 && e > 0)
      flat(strip(e * 15, e * 15, -.3, 1.75, free), `float y=(w.y+.1)/1.75;vec3 b=texture2D(ads,vec2(${e > 0 ? '' : '-'}v.x/150.,clamp(y,0.,1.))).rgb;vec3 c=mix(vec3(.34,.35,.37),b,step(.12,y))*(.42+lamp()*.72);c*=1.-.25*step(.97,fract(v.x/12.));if(gl_FrontFacing==${e > 0})c=vec3(.24,.25,.27)*(.42+lamp()*.6);c=mix(c,vec3(.5,.52,.55),step(.95,y));gl_FragColor=fog(c,1.);`, { uniforms: { ads: { value: ads } } })
      flat(strip(e * 15.2, e * 15.2, 1.7, 6.2, free), `vec2 q=vec2(v.x*.5,w.y)*1.7;vec2 f=abs(fract(q+vec2(q.y,-q.x)*.0)-.5),s=fwidth(q);float a=max(smoothstep(.5-s.x*1.1,.5,f.x),smoothstep(.5-s.y*1.1,.5,f.y))*.5*smoothstep(1.,.25,max(s.x,s.y));float post=smoothstep(.985,.99,fract(v.x/14.));a=max(a,post);float rail=step(6.05,w.y);a=max(a,rail);a*=smoothstep(170.,60.,d)*smoothstep(9.,34.,d);gl_FragColor=fog(vec3(.42,.45,.5)*(.4+lamp()*.7),a*.8);`, { transparent: true })
    }

    // ---- Lamps, stands, buildings
    const dot = new T.BufferGeometry(), dots = [], tint = [], size = [], blink = []
    const glow = (p, c, s, b = 0) => { dots.push(p.x, p.y, p.z); tint.push(...c); size.push(s); blink.push(b) }
    const dirAt = m => dir[Math.floor(((m / LONG * N) % N + N) % N)]
    const poles = [], boxes = [], rnd = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647 })()
    const clear = (p, r) => line.every((q, i) => i % 3 || Math.hypot(q[0] - p.x, q[1] - p.z) > r)
    for (let m = 0; m < LONG; m += LAMP) { const e = (m / LAMP) % 2 ? 1 : -1; let p = spot(m, e * 21); if (!clear(p, 17)) p = spot(m, -e * 21); if (!clear(p, 17) || m > 5150 || m < 60) continue; poles.push(p); const t = p.clone(); t.y = 21; for (const q of [-1.5, -.5, .5, 1.5]) { const g = t.clone(); g.x += dirAt(m)[0] * q * 1.5; g.z += dirAt(m)[1] * q * 1.5; glow(g, [5, 4.7, 4.1], 1.5) } glow(t, [.75, .85, 1], 26, -1) }
    const pole = new T.InstancedMesh(new T.CylinderGeometry(.16, .3, 21, 5), new T.MeshBasicMaterial({ color: '#2a313c' }), poles.length), o3 = new T.Object3D()
    poles.forEach((p, i) => { o3.position.set(p.x, 10.5, p.z); o3.updateMatrix(); pole.setMatrixAt(i, o3.matrix) }); scene.add(pole)
    const addBox = (x, y, z, w, h, d, r, c) => boxes.push([x, y, z, w, h, d, r, c])
    function stand(from, to, side) {
      for (let m = from; m < to; m += 17) for (let row = 0; row < 7; row++) {
        const p = spot(m, side * (23 + row * 2.6)); if (row > 0 && !clear(p, 18)) continue
        addBox(p.x, .7 + row * 1.25, p.z, 2.7, 1.4 + row * 2.5, 9, heading(m), row % 2 ? '#1a2029' : '#212834')
        for (let k = 0; k < (phone ? 9 : 26); k++) { const q = spot(m + (rnd() - .5) * 16, side * (23 + row * 2.6 + (rnd() - .5) * 2), 2.1 + row * 2.45 + rnd() * .5), v = rnd(); v > .985 ? glow(q, [4, 4, 4.4], .9, 2 + rnd() * 3) : glow(q, v < .5 ? [.75, .2, .03] : v < .75 ? [.42, .4, .4] : v < .88 ? [.08, .14, .38] : [.5, .3, .2], .62 + rnd() * .3) }
      }
      for (let m = from; m < to; m += 17) { const p = spot(m, side * 34); if (clear(p, 20)) { addBox(p.x, 20.5, p.z, 26, .5, 8.9, heading(m), '#5a6472'); addBox(p.x, 20, p.z, 25, .3, .4, heading(m), '#2c333d'); const f = spot(m, side * 24, 20); glow(f, [2.2, 2.1, 1.9], 1.4); glow(spot(m, side * 33, 20), [1.6, 1.5, 1.3], 1.2) } }
    }
    stand(-190, 160, -1); stand(1130, 1400, -1); stand(2360, 2500, -1); stand(3440, 3700, -1); stand(4060, 4170, 1)
    // Pit building
    for (let m = -200; m < 170; m += 20) { const p = spot(m, 27); addBox(p.x, 5, p.z, 12, 11, 10.4, heading(m), '#1c222c'); for (let k = 0; k < 6; k++) glow(spot(m + k * 3.2, 19.6, 3.4 + (k % 2) * 3.6), [.5, .62, .8], 1.3) }
    const town = []
    // The hotel body: lit floors on both sides of the road and a bridge over it
    for (const e of [-1, 1]) for (let m = 4500; m < 4680; m += 12) for (let k = 0; k < 6; k++) { const p = spot(m, e * (19 + k * .8)); if (!clear(p, 12.5)) continue; addBox(p.x, 1.6 + k * 2.6, p.z, 7, .5, 6.4, heading(m), '#8b95a3'); addBox(p.x, 2.9 + k * 2.6, p.z, 5.6, 2.1, 6.2, heading(m), '#1a2330'); for (let q = 0; q < 3; q++) if (rnd() < .75) glow(spot(m + q * 4 - 4, e * 15.6, 2.9 + k * 2.6), rnd() < .7 ? [1.5, 1, .5] : [.7, .9, 1.4], 1.3) }
    { const p = spot(4590, 0); addBox(p.x, 14.4, p.z, 42, 3.2, 8, heading(4590), '#252f3d'); for (let q = -16; q <= 16; q += 2) for (const z of [-9, 9]) glow(spot(4590 + z, q, 14.4), [1.5, 1.1, .6], 1.3) }
    // Soft barriers on the outside of the corners, and braking boards
    for (let m = 0; m < LONG; m += 5) { const b = bend[Math.floor(m / LONG * N)]; if (Math.abs(b) < .07) continue; const p = spot(m, -Math.sign(b) * 13.7); if (clear(p, 10)) addBox(p.x, .75, p.z, 1.7, 1.5, 2.42, heading(m), Math.floor(m / 5) % 2 ? '#1c58c4' : '#e8ebef') }
    for (const [t, side] of [[1290, -1], [2520, -1], [3500, -1]]) [150, 100, 50].forEach(k => { const p = spot(t - k * 1.25, side * 9.6, 1.5), b = new T.Mesh(new T.PlaneGeometry(1.7, 1.7), new T.MeshBasicMaterial({ map: print(128, 128, x => { x.fillStyle = '#f5f6f7'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#0c0e12'; x.font = '900 74px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k, 64, 70) }) })); b.position.copy(p); b.rotation.y = heading(t - k * 1.25) + Math.PI; scene.add(b); addBox(p.x, .5, p.z, .16, 1.4, .16, 0, '#333'); const z = spot(t - k * 1.25 + .3, side * 9.6, 1.5); addBox(z.x, 1.5, z.z, 1.72, 1.72, .08, heading(t - k * 1.25), '#40454d') })
    // Water and boats in the marina, and the town around it
    for (let i = 0; i < 34; i++) { const p = V(18 + rnd() * 95, 0, 172 + rnd() * 80); if (!clear(p, 26)) continue; const r = rnd() * 6; addBox(p.x, .6, p.z, 3, 2, 11, r, '#c9d2dc'); addBox(p.x, 2.3, p.z, 2.2, 1.7, 5, r, '#8e9cab'); for (let k = 0; k < 5; k++) glow(V(p.x + rnd() * 5 - 2.5, 3 + rnd() * 3, p.z + rnd() * 7 - 3.5), [1, .85, .6], 1.8) }
    for (let i = 0; i < (phone ? 240 : 520); i++) { const a = rnd() * 6.283, r = 300 + rnd() * 900, p = V(Math.cos(a) * r, 0, Math.sin(a) * r * 1.2 - 60); if (!clear(p, 90)) continue; const h = 4 + rnd() * rnd() * 50; if (i % 2) town.push([p.x, h / 2, p.z, 9 + rnd() * 12, h, 9 + rnd() * 12, a]); for (let k = 0; k < 3; k++) glow(V(p.x + rnd() * 14 - 7, rnd() * h, p.z + 9), rnd() < .7 ? [1, .8, .5] : [.6, .8, 1], 3 + rnd() * 3) }
    const windows = print(128, 256, (x, w, h) => { x.fillStyle = '#07090d'; x.fillRect(0, 0, w, h); for (let a = 0; a < 12; a++) for (let b = 0; b < 26; b++) if (rnd() < .42) { x.fillStyle = `hsl(${rnd() < .75 ? 34 : 212} 70% ${30 + rnd() * 45}%)`; x.fillRect(4 + a * 10.4, 4 + b * 9.7, 6, 5) } })
    const towers = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ map: windows }), town.length)
    town.forEach(([x, y, z, w, h, d, r], i) => { o3.position.set(x, y, z); o3.rotation.set(0, r, 0); o3.scale.set(w, h, d); o3.updateMatrix(); towers.setMatrixAt(i, o3.matrix) }); scene.add(towers)
    const sea = new T.PlaneGeometry(120, 96); sea.rotateX(-Math.PI / 2); sea.translate(66, -.5, 212); sea.setAttribute('cur', new T.BufferAttribute(new Float32Array(4), 1))
    flat(sea, 'vec2 q=w.xz;float a=n(q*vec2(.5,1.6)+time*.35)*.6+n(q*vec2(1.3,.5)-time*.3)*.4;vec3 c=mix(vec3(.03,.07,.12),vec3(.10,.19,.28),a);c+=vec3(.95,.7,.4)*pow(a,9.)*3.;gl_FragColor=fog(c,1.);')
    // Palm trees
    const leaf = [], up = new T.CylinderGeometry(.13, .24, 7, 6); up.translate(0, 3.5, 0); const tone = (g, a, b) => { const n = g.attributes.position.count, k = new Float32Array(n * 3), q = new T.Color(); for (let i = 0; i < n; i++) { q.set(a).lerp(new T.Color(b), rnd()); k.set([q.r, q.g, q.b], i * 3) } g.setAttribute('color', new T.BufferAttribute(k, 3)); return g }
    leaf.push(tone(up.toNonIndexed(), '#5b4a38', '#7b6750'))
    for (let i = 0; i < 11; i++) { const g = new T.PlaneGeometry(.75, 3.4, 2, 5), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = (p.getY(j) + 1.7) / 3.4, x = p.getX(j) * Math.sin(Math.PI * Math.min(1, t * .9 + .1)); p.setXYZ(j, x, 7 + (i % 2 ? 1.5 : .9) * Math.sin(t * 2.3) - t * t * 1.9 - Math.abs(x) * .5, t * 3) } g.rotateY(i / 11 * 6.283 + (i % 2) * .2); g.computeVertexNormals(); leaf.push(tone(g.toNonIndexed(), '#274a2c', '#4f7d45')) }
    const spots = []; for (let i = 0; i < 2600 && spots.length < (phone ? 110 : 260); i++) { const p = spot(rnd() * LONG, (rnd() < .5 ? -1 : 1) * (22 + rnd() * rnd() * 60)); if (clear(p, 20.5) && boxes.every(b => Math.abs(b[0] - p.x) + Math.abs(b[2] - p.z) > 11)) spots.push(p) }
    const palms = new T.InstancedMesh(T.mergeGeometries(leaf), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), spots.length)
    spots.forEach((p, i) => { o3.position.copy(p).setY(-.5); o3.rotation.set((rnd() - .5) * .14, rnd() * 6, (rnd() - .5) * .14); o3.scale.setScalar(.85 + rnd() * .55); o3.updateMatrix(); palms.setMatrixAt(i, o3.matrix) }); scene.add(palms)
    const block = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: '#fff' }), boxes.length), paint = new T.Color()
    boxes.forEach(([x, y, z, w, h, d, r, c], i) => { o3.position.set(x, y, z); o3.rotation.set(0, r, 0); o3.scale.set(w, h, d); o3.updateMatrix(); block.setMatrixAt(i, o3.matrix); block.setColorAt(i, paint.set(c)) }); scene.add(block)
    dot.setAttribute('position', new T.BufferAttribute(new Float32Array(dots), 3)); dot.setAttribute('tint', new T.BufferAttribute(new Float32Array(tint), 3)); dot.setAttribute('size', new T.BufferAttribute(new Float32Array(size), 1)); dot.setAttribute('blink', new T.BufferAttribute(new Float32Array(blink), 1))
    const high = { value: 800 }
    const spark = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { time, high, fogs },
      vertexShader: 'attribute vec3 tint;attribute float size,blink;uniform float time,high,fogs;varying vec3 c;varying float soft;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;float b=blink>1.9?step(.97,sin(time*(1.5+blink)+blink*40.)):1.;soft=blink<0.?1.:0.;c=tint*b*exp(-fogs*fogs*d*d*.35)*(blink<0.?.055:1.);gl_PointSize=min(size*high/d*1.25,high*.45);if(gl_PointSize<1.6){c*=gl_PointSize/1.6;gl_PointSize=1.6;}gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec3 c;varying float soft;void main(){float r=length(gl_PointCoord-.5)*2.;float a=soft>.5?pow(max(0.,1.-r),2.2):smoothstep(1.,.1,r);gl_FragColor=vec4(c*a,1.);}' })
    const lights = new T.Points(dot, spark); lights.frustumCulled = false; scene.add(lights)

    // The hotel: a net of lights over the road
    const net = new T.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), hp = net.attributes.position, seen = [], hub = spot(4600, 0)
    for (let j = 0; j < 14; j++) for (let i = 0; i < 40; i++) { const a = j * 41 + i; for (const b of [a + 42, a + 1 + 41 - 1, a + 1]) seen.push(hp.getX(a), hp.getY(a), hp.getZ(a), hp.getX(b), hp.getY(b), hp.getZ(b)) }
    const mesh = new T.BufferGeometry(); mesh.setAttribute('position', new T.BufferAttribute(new Float32Array(seen), 3))
    const hotel = new T.LineSegments(mesh, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { time, fogs }, vertexShader: 'varying vec3 q;varying float d;void main(){q=position;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float time,fogs;varying vec3 q;varying float d;void main(){float a=.5+.5*sin(q.x*5.+q.y*6.-time*1.1);vec3 c=mix(vec3(.25,.35,1.),vec3(1.,.3,.55),a);c=mix(c,vec3(1.,.45,.12),smoothstep(.6,1.,sin(q.z*3.+time*.7)));gl_FragColor=vec4(c*.62*exp(-fogs*fogs*d*d*.5),1.);}' }))
    hotel.position.set(hub.x, 13, hub.z); hotel.rotation.y = heading(4600) + .2; hotel.scale.set(27, 24, 62); scene.add(hotel)

    // Gantry over the line
    const frame = new T.Group(), dark = new T.MeshLambertMaterial({ color: '#2b323d' }), hot = new T.MeshBasicMaterial({ color: '#ff631e' }), bar = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); frame.add(b) }
    bar(1, 13, 1, -12, 6, 0, dark); bar(1, 13, 1, 12, 6, 0, dark); bar(25, 2.6, 1, 0, 12, 0, dark); bar(25, .35, 1.1, 0, 10.6, 0, hot)
    const startAt = spot(0); frame.position.copy(startAt); frame.rotation.y = heading(0); scene.add(frame)
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) bar(1.3, 1.1, 1.06, -5.2 + i * 1.3, 11.5 + j * 1.1, 0, new T.MeshBasicMaterial({ color: '#f4f4ee' }))

    // ---- Cars
    scene.add(new T.HemisphereLight('#a9c4ff', '#5a5348', .9))
    const sun = new T.DirectionalLight('#fff2dc', 3.4), rim = new T.DirectionalLight('#a9c6ff', 1.5); scene.add(sun, sun.target, rim, rim.target)
    sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3
    const ground = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .62, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 })); ground.rotation.x = -Math.PI / 2; ground.position.y = .035; ground.receiveShadow = true; scene.add(ground)
    // What the paint reflects: a dark sky with rows of floodlights
    const around = new T.Scene(), glass = (c, k) => { const m = new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }); m.color.multiplyScalar(k); return m }
    around.add(new T.Mesh(new T.SphereGeometry(50, 16, 12), glass('#16243c', 1)))
    { const f = new T.Mesh(new T.CircleGeometry(49, 24), glass('#26282c', 1)); f.rotation.x = -Math.PI / 2; f.position.y = -3; around.add(f) }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = new T.Mesh(new T.PlaneGeometry(5, 1.8), glass('#fff1da', 26)); b.position.set(Math.cos(a) * 34, 17 + (i % 3) * 5, Math.sin(a) * 34); b.lookAt(0, 0, 0); around.add(b) }
    { const b = new T.Mesh(new T.PlaneGeometry(26, 3), glass('#ffffff', 5)); b.position.set(0, 30, 0); b.rotation.x = Math.PI / 2; around.add(b) }
    const baker = new T.PMREMGenerator(gl), shine = baker.fromScene(around, .02).texture

    // Shapes. Forward is +z, 1 unit is about 80 cm
    const tube = (a, b, r0, r1 = r0) => { const d = b.clone().sub(a), g = new T.CylinderGeometry(r1, r0, d.length(), 7); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP0, d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g }, UP0 = V(0, 1, 0)
    // Smooth skin through cross-sections [z, half width, bottom, top, squareness, x]
    function skin(S, steps = 34, K = 28) {
      const f = [1, 2, 3, 4, 5].map(c => curve(S.map(s => [s[0], s[c] ?? 0]))), z0 = S[0][0], z1 = S[S.length - 1][0], pos = [], idx = []
      for (let i = 0; i <= steps; i++) { const z = mix(z0, z1, i / steps), [w, a, b, e, x] = f.map(q => q(z)); for (let k = 0; k <= K; k++) { const t = k / K * 6.2832, c = Math.cos(t), s = Math.sin(t); pos.push(x + w * Math.sign(c) * Math.pow(Math.abs(c), 2 / e), (a + b) / 2 + (b - a) / 2 * Math.sign(s) * Math.pow(Math.abs(s), 2 / e), z) } }
      const R = K + 1; for (let i = 0; i < steps; i++) for (let k = 0; k < K; k++) { const a = i * R + k; idx.push(a, a + 1, a + R, a + 1, a + R + 1, a + R) }
      for (const [row, flip] of [[0, 1], [steps, 0]]) { const c = pos.length / 3, z = row ? z1 : z0, [, a, b, , x] = f.map(q => q(z)); pos.push(x, (a + b) / 2, z); for (let k = 0; k < K; k++) flip ? idx.push(c, row * R + k + 1, row * R + k) : idx.push(c, row * R + k, row * R + k + 1) }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return g
    }
    // A thin curved panel from a function of two numbers
    function panel(fn, a = 12, b = 4) { const pos = [], idx = []; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) pos.push(...fn(i / a, j / b)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const k = i * (b + 1) + j; idx.push(k, k + 1, k + b + 1, k + 1, k + b + 2, k + b + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return g }
    const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new T.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g }
    const CARBON = '#0c0e11'

    function car(c) {
      const paint = [], carbon = []
      const dye = (g, col) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, a = new Float32Array(p.count * 3), q = new T.Color(); for (let i = 0; i < p.count; i++) { q.set(typeof col === 'function' ? col(p.getX(i), p.getY(i), p.getZ(i)) : col); a.set([q.r, q.g, q.b], i * 3) } g.setAttribute('color', new T.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g }
      const add = (g, col) => paint.push(dye(g, col)), dark = (g, col = CARBON) => carbon.push(dye(g, col))
      // Nose and tub
      add(skin([[-.5, .47, .16, .86, 3.4], [.4, .5, .17, .9, 3.4], [1.15, .45, .22, .9, 3.2], [1.9, .33, .31, .8, 3], [2.7, .23, .35, .64, 2.8], [3.25, .18, .34, .5, 2.6], [3.52, .12, .35, .44, 2.2]], 70, 32), c.nose)
      dark(skin([[-.18, .2, .8, .92, 2.4], [.1, .3, .8, .925, 2.6], [.55, .29, .8, .925, 2.6], [.86, .12, .8, .905, 2.2]], 16, 20), '#050607')
      for (const e of [-1, 1]) add(skin([[-.42, .07, .82, .98, 2.4, e * .36], [.1, .075, .82, 1.0, 2.4, e * .37], [.7, .045, .82, .94, 2.2, e * .31]], 12, 12), c.collar)
      // Engine cover with the air intake
      add(skin([[-2.95, .07, .4, .56, 2], [-2.5, .13, .26, .72, 2.2], [-1.7, .24, .2, 1.0, 2.2], [-1, .31, .18, 1.22, 2.2], [-.55, .27, .18, 1.38, 2.3], [-.24, .19, .7, 1.4, 2.6]], 44, 28), c.cover)
      dark(skin([[-.3, .13, 1.12, 1.35, 2.4], [-.225, .135, 1.12, 1.355, 2.4]], 2, 20), '#020203')
      dark(panel((u, v) => [0, mix(mix(1.36, .7, u), mix(1.42, 1.06, u), v), mix(-.7, -2.75, u)], 12, 2), c.fin)
      add(box(.05, .1, .16, 0, 1.46, -.42), c.cam)
      for (const e of [-1, 1]) {
        // Sidepods, their inlets, and the floor edge parts
        add(skin([[-2.35, .09, .15, .34, 2.2, e * .2], [-1.7, .22, .14, .48, 2.6, e * .4], [-.9, .33, .15, .66, 3, e * .62], [-.1, .36, .2, .76, 3.4, e * .74], [.55, .33, .3, .78, 3.8, e * .77], [.82, .29, .38, .77, 4, e * .76]], 40, 26), c.side)
        dark(skin([[.78, .24, .43, .72, 4, e * .77], [.84, .25, .42, .73, 4, e * .77]], 2, 20), '#020203')
        for (let i = 0; i < 4; i++) dark(panel((u, v) => [e * (.62 + i * .14 + v * .05), mix(.14, .52 - i * .07, v), mix(1.0 + i * .08, 1.42 - i * .02, u)], 3, 3), i ? CARBON : c.accent)
        dark(panel((u, v) => [e * mix(1.2, 1.24, v), mix(.12, .24, v), mix(-1.7, .55, u)], 10, 2))
        // Mirrors
        add(skin([[.62, .1, .9, 1.02, 3, e * .88], [.72, .11, .9, 1.02, 3, e * .88], [.78, .05, .92, 1, 2, e * .88]], 5, 12), c.accent); dark(tube(V(e * .46, .84, .72), V(e * .8, .94, .7), .018))
        // Suspension
        const F = V(e * .98, .46, 2.35), Q = V(e * .95, .46, -2.05)
        for (const [a, b] of [[V(e * .2, .62, 2.75), [0, .16, 0]], [V(e * .3, .7, 1.85), [0, .16, 0]], [V(e * .2, .36, 2.7), [0, -.16, 0]], [V(e * .32, .34, 1.85), [0, -.16, 0]], [V(e * .3, .74, 2.2), [0, -.1, 0]], [V(e * .22, .58, 2.9), [0, .05, .2]]]) dark(tube(a, F.clone().add(V(...b)), .024))
        for (const [a, b] of [[V(e * .16, .62, -2.45), [0, .15, 0]], [V(e * .24, .66, -1.5), [0, .15, 0]], [V(e * .14, .3, -2.5), [0, -.16, 0]], [V(e * .24, .28, -1.5), [0, -.16, 0]], [V(e * .2, .3, -1.8), [0, .1, 0]]]) dark(tube(a, Q.clone().add(V(...b)), .026))
        // Front wing: four curved blades and an end plate
        for (let i = 0; i < 4; i++) add(panel((u, v) => { const x = mix(.2, 1.34, u), r = smooth(.16, .62, u), z = 3.72 - i * .15 * mix(.55, 1, r) - v * .17 - u * u * .16; return [e * x, .13 + i * .05 * r + v * mix(.012, .075, r) + (1 - smooth(0, .25, u)) * .02, z] }, 16, 4), i > 1 ? c.accent : c.wing)
        dark(panel((u, v) => [e * (1.35 + .05 * v * v), mix(.08, .38 - .08 * u, v), mix(3.0, 3.66, u)], 6, 4), c.plate)
        dark(box(.03, .2, .5, e * .15, .28, 3.42))
        // Rear wing plates and diffuser
        dark(panel((u, v) => [e * (.86 - .06 * smooth(.45, 0, v)), mix(.5, 1.5, v), mix(-2.62 - .1 * smooth(.5, 0, v), -3.36, u)], 6, 8), c.plate)
        dark(panel((u, v) => [e * mix(.1, .78, v), mix(.1, .42, u * u), mix(-2.1, -3.05, u)], 6, 3)); for (let i = 0; i < 3; i++) dark(panel((u, v) => [e * (.2 + i * .24), mix(.1, .1 + .32 * u * u, v), mix(-2.1, -3.02, u)], 5, 2))
      }
      add(panel((u, v) => [mix(-.84, .84, u), 1.18 - .05 * Math.sin(v * 3.1) + .11 * v * v, mix(-2.72, -3.08, v)], 4, 8), c.wing)
      add(panel((u, v) => [mix(-.84, .84, u), 1.31 + .15 * v + .03 * v * v, mix(-3.05, -3.3, v)], 4, 6), c.flap)
      dark(panel((u, v) => [mix(-.7, .7, u), .56 + .07 * v, mix(-2.8, -3.05, v)], 4, 4)); for (const e of [-1, 1]) dark(box(.03, .72, .2, e * .1, .86, -2.86, .16))
      // Floor
      const plan = new T.Shape(); [[.46, 1.5], [.52, 1.1], [1.05, .86], [1.24, .5], [1.24, -1.5], [.86, -1.95], [.78, -2.5]].forEach(([x, z], i) => i ? plan.lineTo(x, z) : plan.moveTo(x, z)); [[-.78, -2.5], [-.86, -1.95], [-1.24, -1.5], [-1.24, .5], [-1.05, .86], [-.52, 1.1], [-.46, 1.5]].forEach(([x, z]) => plan.lineTo(x, z))
      const slab = new T.ExtrudeGeometry(plan, { depth: .045, bevelEnabled: false }); slab.rotateX(Math.PI / 2); slab.translate(0, .145, 0); dark(slab)
      // Halo, driver, wheel
      const arch = new T.TubeGeometry(new T.CatmullRomCurve3([V(-.37, .98, -.36), V(-.4, 1.12, .02), V(-.33, 1.2, .5), V(-.16, 1.225, .8), V(0, 1.23, .87), V(.16, 1.225, .8), V(.33, 1.2, .5), V(.4, 1.12, .02), V(.37, .98, -.36)]), 44, .046, 9); dark(arch); dark(skin([[.8, .03, .86, 1.22, 2], [.92, .05, .84, 1.2, 2.4], [1.02, .02, .84, .98, 2]], 6, 12))
      const head = new T.SphereGeometry(.2, 22, 16); head.scale(1, 1.08, 1.2); head.translate(0, 1.0, .12); add(head, (x, y, z) => z > .2 && y > .95 && y < 1.07 ? '#07080a' : y > 1.13 ? c.helmet2 : c.helmet); add(skin([[-.12, .2, .74, .88, 2.4], [.15, .28, .72, .87, 2.4], [.34, .2, .72, .82, 2.2]], 8, 16), c.suit)
      dark(box(.3, .16, .03, 0, .88, .52, -.3), '#15181d')

      const lookOf = (rough, metal, k) => new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, envMap: shine, envMapIntensity: k, side: T.DoubleSide })
      const g = new T.Group(), skinMat = lookOf(c.gloss, .12, .85), carbonMat = lookOf(.42, .25, .7), body = new T.Group(); g.add(body)
      for (const [l, m] of [[paint, skinMat], [carbon, carbonMat]]) { const k = new T.Mesh(T.mergeGeometries(l), m); k.castShadow = k.receiveShadow = true; body.add(k) }
      // Race number on the nose and the cover
      const no = print(256, 128, x => { x.clearRect(0, 0, 256, 128); x.fillStyle = c.ink; x.font = 'italic 900 118px Mona, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.no, 128, 70) }), noMat = new T.MeshBasicMaterial({ map: no, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, color: '#c9ccd2' })
      { const a = new T.Mesh(new T.PlaneGeometry(.42, .21), noMat); a.position.set(0, .8, 2.02); a.rotation.set(-1.4, 0, Math.PI, 'YXZ'); a.rotation.set(-Math.PI / 2 + .2, 0, 0); a.rotation.order = 'YXZ'; a.rotation.y = 0; a.rotation.x = -Math.PI / 2 + .19; a.position.y = .815; body.add(a); for (const e of [-1, 1]) { const b = new T.Mesh(new T.PlaneGeometry(.6, .3), noMat); b.position.set(e * .012, 1.16, -1.75); b.rotation.y = e * Math.PI / 2; b.position.y = 1.03; b.scale.setScalar(.72); body.add(b) } }

      // Wheels: rounded tyre, coloured ring, rim with spokes, brake disc that glows
      function wheel(w) {
        const pr = [[.27, -w], [.36, -w - .012], [.43, -w * .93], [.458, -w * .72], [.462, -w * .3], [.462, w * .3], [.458, w * .72], [.43, w * .93], [.36, w + .012], [.27, w]].map(q => new T.Vector2(...q)), out = []
        const lathe = (p, col) => { const t = new T.LatheGeometry(p, 40); t.rotateZ(-Math.PI / 2); out.push(dye(t, col)) }
        lathe(pr, (x, y, z) => Math.hypot(y, z) > .44 ? '#17181a' : '#0c0d0f')
        for (const e of [-1, 1]) lathe([[.352, e * (w + .016)], [.385, e * (w + .012)]].map(q => new T.Vector2(...q)), c.tyre)
        lathe([[.275, -w * .98], [.262, -w * .6], [.25, w * .55], [.275, w * .98]].map(q => new T.Vector2(...q)), '#33373d')
        for (const e of [-1, 1]) for (let i = 0; i < 10; i++) { const s = box(.03, .23, .032, 0, .14, 0); s.rotateX(i / 10 * 6.2832); s.translate(e * w * .74, 0, 0); out.push(dye(s, '#4a4f57')) }
        const hubcap = new T.CylinderGeometry(.06, .06, w * 1.6, 12); hubcap.rotateZ(Math.PI / 2); out.push(dye(hubcap, c.accent)); return T.mergeGeometries(out)
      }
      const rubber = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .15, envMap: shine, envMapIntensity: .5, side: T.DoubleSide }), hotDisc = new T.MeshBasicMaterial({ color: '#000' }), front = wheel(.19), rear = wheel(.25), discG = new T.CylinderGeometry(.2, .2, .05, 24); discG.rotateZ(Math.PI / 2)
      const wheels = [[-1.12, 2.35], [1.12, 2.35], [-1.1, -2.05], [1.1, -2.05]].map(([x, z], i) => { const w = new T.Mesh(i > 1 ? rear : front, rubber), hold = new T.Group(); w.castShadow = true; hold.position.set(x, .46, z); hold.add(w, new T.Mesh(discG, hotDisc)); g.add(hold); return { w, hold } })
      const lamp = new T.Mesh(new T.BoxGeometry(.16, .14, .05), new T.MeshBasicMaterial({ color: '#ff1a10' })); lamp.material.color.multiplyScalar(5); lamp.position.set(0, .5, -3.0); g.add(lamp)
      scene.add(g)
      // Light it leaves on the road
      const M = 46, tail = new T.BufferGeometry(), tp = new Float32Array(M * 6), tu = new Float32Array(M * 4), ti = []
      for (let i = 0; i < M; i++) { tu.set([i / (M - 1), 0, i / (M - 1), 1], i * 4); if (i < M - 1) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) }
      tail.setAttribute('position', new T.BufferAttribute(tp, 3)); tail.setAttribute('uv', new T.BufferAttribute(tu, 2)); tail.setIndex(ti)
      const trail = new T.Mesh(tail, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(c.light) }, k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float k;varying vec2 v;void main(){float a=pow(max(0.,1.-v.x),1.6)*pow(max(0.,1.-abs(v.y-.5)*2.),1.4);gl_FragColor=vec4(c*a*k,1.);}' }))
      trail.frustumCulled = false; scene.add(trail)
      return { g, body, wheels, lamp, tail, tp, trail, M, hotDisc, pos: V(), m: 0, lat: 0, yaw: 0 }
    }
    const NAVY = '#14234d', RED = '#b80d20', GOLD = '#ffb90a', WHITE = '#e9edf2', BLACK = '#121418', TEAL = '#00c2b0'
    const max = car({ no: '33', ink: '#ffffff', gloss: .46, nose: (x, y, z) => z > 3.1 ? GOLD : Math.abs(x) < .07 && z > 1.6 ? RED : NAVY, collar: NAVY, cover: (x, y, z) => { const s = y - .95 - z * .22; return s > -.05 && s < .16 && z < -.6 ? RED : z > -.45 && y > 1.1 ? GOLD : NAVY }, fin: NAVY, cam: '#111', side: (x, y, z) => { const s = y - .55 - (z + .2) * .16; return s > -.03 && s < .13 && z < .45 ? RED : NAVY }, accent: RED, wing: NAVY, flap: RED, plate: NAVY, helmet: '#f1f3f5', helmet2: '#ff5a14', suit: '#1b2c5c', tyre: '#e01224', light: '#ff5a14' })
    const ham = car({ no: '44', ink: '#00d6c3', gloss: .34, nose: (x, y, z) => z > 3.2 ? TEAL : Math.abs(x) > .3 && y < .45 ? TEAL : BLACK, collar: BLACK, cover: (x, y, z) => y < .62 + z * .06 && y > .52 + z * .06 ? TEAL : z > -.45 && y > 1.1 ? RED : BLACK, fin: BLACK, cam: '#e7c31a', side: (x, y, z) => y < .33 ? TEAL : BLACK, accent: TEAL, wing: BLACK, flap: BLACK, plate: BLACK, helmet: '#5b22b5', helmet2: '#7d3be0', suit: '#15171b', tyre: '#eceef0', light: '#0fae9f' })
    const DROP = .06
    function place(c, m, lat, latOf, lead, spin) {
      c.m = m; c.lat = lat; spot(m, lat, DROP, c.pos); c.g.position.copy(c.pos)
      const drift = Math.atan2((latOf(lead + 8) - latOf(lead - 8)), 16 * SCALE), yaw = heading(m) + drift
      c.yaw = yaw; c.g.rotation.y = yaw
      const f = ((m / LONG * N) % N + N) % N, b = bend[Math.floor(f)]
      c.wheels.forEach((w, i) => { w.w.rotation.x = spin / .46; if (i < 2) w.hold.rotation.y = Math.max(-.4, Math.min(.4, b * 2.1 + drift * .8)) })
      c.body.rotation.z = Math.max(-.022, Math.min(.022, b * .09)); c.body.position.y = Math.sin(spin * 2.1 + lat) * .006
      for (let i = 0; i < c.M; i++) { const back = i / (c.M - 1) * 90 + 5, l = latOf(lead - back), a = spot(m - back, l - .3, .09), z = spot(m - back, l + .3, .09); c.tp.set([a.x, a.y, a.z, z.x, z.y, z.z], i * 6) }
      c.tail.attributes.position.needsUpdate = true
    }

    // Sparks from under the cars
    const SN = phone ? 90 : 220, sg = new T.BufferGeometry(), sp = new Float32Array(SN * 3).fill(-99), sv = new Float32Array(SN * 3), sl = new Float32Array(SN), sc = new Float32Array(SN); let next = 0
    sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('life', new T.BufferAttribute(sc, 1))
    const sparks = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { high }, vertexShader: 'attribute float life;uniform float high;varying float a;void main(){a=life;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(.09*high/-p.z,1.5,7.);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(5.,2.1,.5)*a*smoothstep(1.,.2,r),1.);}' })); sparks.frustumCulled = false; scene.add(sparks)
    function scrape(c, dt, rate, v) {
      const n = Math.random() < (rate * dt * 60) % 1 ? Math.ceil(rate * dt * 60) : Math.floor(rate * dt * 60), s = Math.sin(c.yaw), k = Math.cos(c.yaw)
      for (let i = 0; i < n; i++) { const j = next++ % SN, x = (Math.random() - .5) * 1.1; sp.set([c.pos.x - s * 2.6 + k * x, .14, c.pos.z - k * 2.6 - s * x], j * 3); const b = v * (.35 + Math.random() * .4); sv.set([s * b + (Math.random() - .5) * 5, Math.random() * 3.4, k * b + (Math.random() - .5) * 5], j * 3); sl[j] = .35 + Math.random() * .5 }
    }
    function flySparks(dt) { for (let j = 0; j < SN; j++) { if (sl[j] <= 0) { sc[j] = 0; continue } sl[j] -= dt; sv[j * 3 + 1] -= 9 * dt; for (let a = 0; a < 3; a++) sp[j * 3 + a] += sv[j * 3 + a] * dt; if (sp[j * 3 + 1] < .05) { sp[j * 3 + 1] = .05; sv[j * 3 + 1] *= -.4 } sc[j] = clamp(sl[j] * 2.4) } sg.attributes.position.needsUpdate = sg.attributes.life.needsUpdate = true }

    // ---- Fireworks over the line at the end
    const F = phone ? 700 : 1500, fg = new T.BufferGeometry(), fa = new Float32Array(F * 3), fb = new Float32Array(F * 4), fc = new Float32Array(F * 3), shades = [[1, .39, .12], [1, .72, .3], [1, .95, .85], [.95, .2, .2]]
    for (let i = 0; i < F; i++) { const b = i % 14, u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - u * u), s = 30 + rnd() * 12; fa.set([r * Math.cos(a) * s, u * s, r * Math.sin(a) * s], i * 3); fb.set([b, (b * .377) % 1, ((b * 5) % 14 - 6.5) * 17, 62 + (b * 5 % 6) * 11], i * 4); fc.set(shades[b % 4], i * 3) }
    fg.setAttribute('position', new T.BufferAttribute(fa, 3)); fg.setAttribute('b', new T.BufferAttribute(fb, 4)); fg.setAttribute('tint', new T.BufferAttribute(fc, 3))
    const show = { value: 0 }, fire = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { time, show, high },
      vertexShader: 'attribute vec4 b;attribute vec3 tint;uniform float time,show,high;varying vec3 c;void main(){float t=fract(time*.42+b.y);float e=1.-pow(1.-t,3.);vec3 p=position*e+vec3(b.z,b.w-t*t*13.,(b.y-.5)*70.);vec4 q=modelViewMatrix*vec4(p,1.);c=tint*pow(1.-t,1.4)*show*(1.+2.*exp(-t*14.));gl_PointSize=max(2.2,2.5*high/-q.z);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*smoothstep(1.,.1,r)*3.,1.);}' }))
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

    // ---- The lens: glow around lights, blur at the edges when it is quick, film colours
    const target = (w, h, s = 0) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: s, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: !!s }), flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), stage = new T.Scene(), sheet = new T.Mesh(new T.PlaneGeometry(2, 2)); sheet.frustumCulled = false; stage.add(sheet)
    const pass = (f, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: { a: { value: null }, ...u }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D a;varying vec2 v;' + f })
    const pick = pass('uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(a,v+o*px).rgb,vec3(14.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.15,2.6,l),1.);}', { px: { value: new T.Vector2() } })
    const blur = pass('uniform vec2 px;void main(){vec3 c=texture2D(a,v).rgb*.196;c+=(texture2D(a,v+px*1.41).rgb+texture2D(a,v-px*1.41).rgb)*.297;c+=(texture2D(a,v+px*3.29).rgb+texture2D(a,v-px*3.29).rgb)*.095;c+=(texture2D(a,v+px*5.2).rgb+texture2D(a,v-px*5.2).rgb)*.012;gl_FragColor=vec4(c,1.);}', { px: { value: new T.Vector2() } })
    const last = pass(`uniform sampler2D b1,b2;uniform float fast,time;uniform vec2 mid;
      vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 d=v-mid;float r=smoothstep(.16,.75,length(d*vec2(1.25,1.)));vec3 c=vec3(0.);float n=fract(sin(dot(v,vec2(12.98,78.23))+time)*43758.5);
      if(fast*r>.002){for(int i=0;i<9;i++){float k=(float(i)+n)/9.*fast*r;c+=min(texture2D(a,v-d*k).rgb,vec3(6.));}c/=9.;}else c=texture2D(a,v).rgb;
      c+=texture2D(b1,v).rgb*.5+texture2D(b2,v).rgb*.42;c=film(c*1.6);c=mix(c*12.92,1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055,step(.0031308,c));
      c=mix(c,c*c*(3.-2.*c),.22);c*=1.-.3*smoothstep(.45,.95,length(v-.5));c+=(n-.5)*.022;gl_FragColor=vec4(c,1.);}`, { b1: { value: null }, b2: { value: null }, fast: { value: 0 }, time, mid: { value: new T.Vector2(.5, .5) } })
    let main, g1, g2, h1, h2
    function lens(w, h) { [main, g1, g2, h1, h2].forEach(t => t && t.dispose()); const q = 4, e = 12, S = (a, b) => [Math.max(2, Math.round(a)), Math.max(2, Math.round(b))]; main = target(w, h, phone ? 2 : 4); g1 = target(...S(w / q, h / q)); g2 = target(...S(w / q, h / q)); h1 = target(...S(w / e, h / e)); h2 = target(...S(w / e, h / e)) }
    function run2(mat, from, to, x, y) { mat.uniforms.a.value = from.texture; if (mat.uniforms.px) mat.uniforms.px.value.set(x, y); sheet.material = mat; gl.setRenderTarget(to); gl.render(stage, flatCam) }
    function shoot(fast) {
      gl.setRenderTarget(main); gl.render(scene, cam)
      run2(pick, main, g1, 1 / main.width, 1 / main.height); run2(blur, g1, g2, 1 / g1.width, 0); run2(blur, g2, g1, 0, 1 / g1.height)
      run2(blur, g1, h1, 1.3 / h1.width, 0); run2(blur, h1, h2, 0, 1.3 / h1.height); run2(blur, h2, h1, 2 / h1.width, 0); run2(blur, h1, h2, 0, 2 / h1.height)
      last.uniforms.b1.value = g1.texture; last.uniforms.b2.value = h2.texture; last.uniforms.fast.value = fast; last.uniforms.a.value = main.texture; sheet.material = last; gl.setRenderTarget(null); gl.render(stage, flatCam)
    }

    // ---- Team radio on the cooldown lap
    const radio = $('.lradio'), talk = radio.querySelector('.talk'), bars = [...radio.querySelectorAll('.wave i')]; let on = -1, clock = 0
    const esc = t => t.split(' ').map((w, i) => `<i style="--n:${i}">${w}</i>`).join(' ')
    function talkBox(whole, dt) {
      const show = whole >= RACE * .9675 // the moment he crosses the line
      radio.classList.toggle('on', show)
      if (!show) { if (whole < RACE * .95 && (on >= 0 || clock)) { on = -1; clock = 0; talk.innerHTML = '' } return }
      clock += dt
      let k = 0, t = clock - .25; while (k < RADIO.length && t > RADIO[k][2]) t -= RADIO[k++][2]
      if (t >= 0 && k !== on && k < RADIO.length) { on = k; const [who, words] = RADIO[k], p = document.createElement('p'); p.className = who; p.innerHTML = `<b>${who}</b><span>${esc(words)}</span>`; talk.append(p); while (talk.children.length > 2) talk.firstChild.remove(); radio.dataset.who = who }
      radio.classList.toggle('done', k >= RADIO.length)
      const loud = k < RADIO.length && t > 0 && t < RADIO[k][2] - .7 ? 1 : 0
      bars.forEach((b, i) => { const v = .1 + loud * Math.abs(Math.sin(time.value * (7 + i % 5) + i * 1.7) * Math.sin(time.value * 3.1 + i * .4)) * (1 - Math.abs(i / 37 - .5) * 1.2); b.style.transform = `scaleY(${Math.max(.07, v).toFixed(3)})` })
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
    const FULL = Math.min(devicePixelRatio, phone ? 1.3 : 1.5)
    let W = 0, H = 0, sharp = FULL, woke = 0, mean = .012, count = 0, trial = 0, settled = false, P = -1, live = false, busy = false, then = 0, spin = 0, lastM = null, lite = false, idle = 0, pace = 0, brake = 0
    function size2() { W = view.clientWidth; H = view.clientHeight; wide = W > H; gl.setPixelRatio(sharp); gl.setSize(W, H, false); cam.aspect = W / H; high.value = H * sharp; lens(Math.round(W * sharp), Math.round(H * sharp)); wake() }
    function wake() { if (live && !busy) { busy = true; then = woke = performance.now(); requestAnimationFrame(tick) } }
    const progress = () => { const r = root.getBoundingClientRect(); return clamp(-r.top / (r.height - H)) }
    function tick(now) {
      if (!live) { busy = false; return }
      const dt = Math.min(.05, (now - then) / 1000); then = now; time.value += dt
      const goal = progress(); P = P < 0 || Math.abs(goal - P) > .25 ? goal : P + (goal - P) * (1 - Math.exp(-dt * 7))
      paintAt(P, dt)
      // Keep it smooth on weaker graphics cards
      // On a weak graphics card, draw fewer pixels. If that does not make it quicker the card was
      // never the problem (a busy browser, a capped screen), so go back to full sharpness for good
      if (now - woke > 2500 && !document.hidden && !settled) {
        mean += (dt - mean) * .04; count++
        if (count > 90) {
          if (trial && mean > trial * .88) { sharp = FULL; settled = true; size2() }
          else if (mean > .021) { if (sharp > .75) { trial = mean; sharp *= .82; size2() } else { lite = settled = true } }
          count = 0
        }
      }
      requestAnimationFrame(tick)
    }
    function paintAt(whole, dt = 0) {
      const p = Math.min(1, whole / RACE), cool = clamp((whole - RACE) / (1 - RACE))
      // On the cooldown lap he keeps rolling even when you stop scrolling
      if (cool > .04) idle += dt * 15; else if (cool === 0) idle = 0
      const m = metres(p) + cool * 260 + idle, moved = lastM === null ? 0 : m - lastM; spin += moved * SCALE; lastM = m
      if (dt) { const v = moved / dt; brake = mix(brake, clamp((pace - v) / 260 + smooth(1090, 1180, m) * (1 - smooth(1290, 1400, m)) + smooth(2400, 2480, m) * (1 - smooth(2550, 2660, m)) + smooth(3380, 3470, m) * (1 - smooth(3560, 3680, m))), Math.min(1, dt * 6)); pace = mix(pace, v, Math.min(1, dt * 5)) }
      place(max, m, latMax(m), latMax, m, spin); place(ham, m + gap(m), latHam(m), latHam, m, spin)
      max.lamp.visible = ham.lamp.visible = Math.sin(time.value * 26) > -.2
      let f = film(p)
      if (cool > 0) { // drift round the car, low and slow
        const t = smooth(0, .22, cool), a = max.yaw + .95 - Math.min(1.5, time.value * 0 + idle * .0022) + (1 - t) * 1.6, far = wide ? 9.6 : 12.5
        rot.set(max.pos.x + Math.sin(a) * far, 1.75 + cool * .4, max.pos.z + Math.cos(a) * far); eye.lerp(rot, t); rot.copy(max.pos).setY(wide ? 1.55 : -.1); if (wide) { rot.x -= Math.cos(a) * 2.1; rot.z += Math.sin(a) * 2.1 } aim.lerp(rot, t); f = mix(f, 40, t)
      }
      if (!wide) f = Math.min(74, f * 1.32)
      cam.fov = f; cam.up.copy(top).normalize(); cam.position.copy(eye); cam.lookAt(aim)
      // A little shake when it is quick
      const k = smooth(.12, .16, p) * (1 - smooth(.94, .96, p)); rot.set(Math.sin(time.value * 31), Math.sin(time.value * 37 + 1), 0).multiplyScalar(.0011 * k); cam.rotateX(rot.x); cam.rotateY(rot.y)
      cam.updateProjectionMatrix(); cam.updateMatrixWorld()
      fogs.value = scene.fog.density = mix(.0003, .0017, smooth(.05, .13, p)); show.value = smooth(.966, .98, p); dome.position.copy(cam.position)
      if (cool > 0) { rot.set(Math.sin(max.yaw), 0, Math.cos(max.yaw)); fire.position.set(max.pos.x + rot.x * 85, 0, max.pos.z + rot.z * 85); const v = cam.position; fire.position.lerp(rot.set(max.pos.x + (max.pos.x - v.x) * 24, -14, max.pos.z + (max.pos.z - v.z) * 24), smooth(0, .25, cool)); fire.rotation.y = Math.atan2(max.pos.x - v.x, max.pos.z - v.z) } else { fire.position.set(far.x, 0, far.z); fire.rotation.y = heading(0) }
      // The nearest floodlight lights the car, so the shine and the shadow sweep past
      const ph = m / LAMP, a = ph * Math.PI, focus = p > .1 ? rot.copy(max.pos).lerp(ham.pos, clamp(1.25 - max.pos.distanceTo(ham.pos) / 16) * .5) : rot.copy(max.pos), q = heading(m), sx = Math.sin(q), sz = Math.cos(q), side = Math.cos(a) * 13, along = Math.sin(a * 2) * 9
      sun.target.position.copy(focus); sun.position.set(focus.x + sz * side - sx * along, 25, focus.z - sx * side - sz * along); sun.target.updateMatrixWorld(); sun.intensity = 2.4 + Math.cos(ph * 6.283) * .7
      rim.target.position.copy(focus); rim.position.set(focus.x - sz * side * 1.4 + sx * 16, 11, focus.z + sx * side * 1.4 + sz * 16); rim.target.updateMatrixWorld(); rim.intensity = 1.5 + cool * 2.2; ground.position.x = focus.x; ground.position.z = focus.z
      const heat = brake * brake; for (const c of [max, ham]) c.hotDisc.color.setRGB(7 * heat + .02, 1.5 * heat * heat + .02, .15 * heat + .02)
      const quick = clamp(Math.abs(pace) / 420); if (dt && p > .13 && p < .95) { const flatOut = (Math.sin(m * .013) > .55 ? 1 : 0) * smooth(.1, .5, quick) * (1 - brake); scrape(max, dt, flatOut * 1.6, 22); scrape(ham, dt, (Math.sin(m * .017 + 2) > .7 ? 1 : 0) * smooth(.1, .5, quick) * 1.3, 22) } flySparks(dt)
      max.trail.material.uniforms.k.value = ham.trail.material.uniforms.k.value = .55 * smooth(.02, .3, quick) * (1 - cool)
      const big = mix(wide ? 7 : 9, 1, smooth(.03, .115, p)); max.g.scale.setScalar(big); ham.g.scale.setScalar(big); sun.castShadow = big < 1.05 && !lite
      const chase = smooth(.12, .16, p) * (1 - smooth(.365, .385, p)) + smooth(.545, .57, p) * (1 - smooth(.645, .665, p)) + smooth(.74, .76, p) * (1 - smooth(.905, .925, p))
      shoot(.16 * chase * smooth(.05, .6, quick) + (cool > 0 ? 0 : .012 * chase))
      talkBox(whole, dt)
      cards.forEach((c, i) => c.classList.toggle('on', p >= beats[i][0] && p < beats[i][1] && cool < .1))
      const hud = p > .115 && p < .955; tower.classList.toggle('on', hud); map.classList.toggle('on', hud); note.style.opacity = p < .955 && p > .1 ? '' : 0
      order(p); label(tags[1], max, p > .02 && p < .93)
      const pa = max.pos.clone().project(cam), pb = ham.pos.clone().project(cam), crowd = 1 - clamp((Math.abs(pa.x - pb.x) * W / 2 - 34) / 24) // lift one tag when they would overlap
      label(tags[0], ham, p > .02 && p < .87 && cool === 0, Math.abs(pa.y - pb.y) * H / 2 < 60 ? crowd : 0)
      run.setAttribute('stroke-dasharray', `${clamp(m / LONG)} 1`)
      ;[ham, max].forEach((c, i) => { const q = spot(c.m); dotsOnMap[i].setAttribute('cx', q.x); dotsOnMap[i].setAttribute('cy', q.z) })
    }
    window.lastLapAt = (p, dt = 0) => paintAt(p, dt) // used for testing
    new IntersectionObserver(([e]) => { live = e.isIntersecting; if (live) { size2(); wake() } else P = -1 }).observe(root)
    addEventListener('resize', size2)
    size2(); paintAt(progress()); window.lastLapBuilt = Math.round(performance.now() - born); view.classList.add('ready')
  }
})()
