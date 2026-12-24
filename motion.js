function startMotion(){
 const one=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
 const clamp=v=>Math.min(1,Math.max(0,v))
 const range=(v,a,b)=>clamp((v-a)/(b-a))
 const ease=x=>x*x*(3-2*x)
 const lerp=(a,b,t)=>a+(b-a)*t
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 if(!reduced && window.Lenis){
  const smooth=new Lenis({autoRaf:true,lerp:.09,smoothWheel:true,
   prevent:node=>node.id==='panel'||node.id==='overlay'||document.body.classList.contains('menu')||!!document.querySelector('dialog[open]')})
  window.smoothSite=smooth
  document.querySelectorAll('a[href="#story"],a[href="#home"],a[href="#helmets"],a[href="#shop"]').forEach(link=>{
   link.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey)return
    e.preventDefault()
    smooth.scrollTo(link.hash,{duration:link.hash==='#story'?1.75:1.2,easing:t=>1-Math.pow(1-t,3)})
    if(location.hash)history.replaceState(null,'',location.pathname+location.search)
   })
  })
 }
 const hero=one('#home'),stage=one('.stage'),cover=one('#cover'),portrait=one('.portrait'),visor=one('.visor')
 const paint=one('#paint'),ctx=paint.getContext('2d'),cut=new Path2D(one('#cutline').getAttribute('d'))
 // Fine latitude and longitude lines give the inactive shell a faint technical outline.
 const mesh=document.createElementNS('http://www.w3.org/2000/svg','path')
 let grid=''
 for(let i=1;i<36;i++){
  const a=Math.PI*i/36,x=318+212*Math.cos(a)
  grid+='M318 41 Q'+x+' 42 '+x+' 265 Q'+x+' 531 318 612 '
 }
 for(let j=1;j<31;j++){
  const a=j*Math.PI/31,y=327-286*Math.cos(a),r=218*Math.sin(a)**.7
  grid+='M'+(318-r)+' '+y+' q'+r+' '+(-62*Math.cos(a))+' '+2*r+' 0 '
 }
 mesh.setAttribute('d',grid)
 mesh.setAttribute('class','mesh')
 one('.draft').append(mesh)
 const helmet=new Image()
 const cutout=document.createElement('canvas')
 cutout.width=cutout.height=paint.width
 const face=cutout.getContext('2d')
 // Keep one tapering stroke in visor coordinates. Continue the same path onto the paper.
 const wake=one('#wake'),paper=wake.getContext('2d')
 let ready=false,frame=0,active=false,lock=false,goal=null,head=null
 let trace=[],lastTime=0,startTime=0,released=0,layout,blocked=false
 function schedule(){if(!frame&&ready)frame=requestAnimationFrame(draw)}
 function renderShell(){
   face.setTransform(1,0,0,1,0,0)
   face.clearRect(0,0,cutout.width,cutout.height)
   face.save()
   face.imageSmoothingQuality='high'
   face.scale(paint.width/640,paint.height/640)
   face.clip(cut)
   face.drawImage(helmet,0,0,640,640)
   face.restore()
 }
 helmet.onload=()=>{
   renderShell()
   ready=true
   schedule()
 }
 helmet.src='assets/front.webp'
 function fitBrush(w,h,side,eye){
  const dpr=.5 // the grey swoosh is soft and flat, so half size is plenty
  const size=Math.min(1600,Math.ceil(side*Math.min(1.5,devicePixelRatio)/32)*32)
  if(size!==paint.width){
   paint.width=paint.height=cutout.width=cutout.height=size
   if(ready)renderShell()
  }
  wake.width=w*dpr;wake.height=h*dpr
  layout={scale:side*dpr/paint.width,left:(w-side)*.5*dpr,top:(eye-side*.497)*dpr}
  visor.style.width=side+'px'
  visor.style.top=eye+side*.003+'px'
 }
 function clear(){
  ctx.clearRect(0,0,paint.width,paint.height)
  paper.clearRect(0,0,wake.width,wake.height)
 }
 let idleStart=performance.now(),overHelmet=false,stopTimer
 // While nobody is touching the helmet, a stroke snakes down it, waits, then snakes back up.
 const PASS=1900,REST=2000
 let auto=false
 function autopilot(now){
  if(reduced||blocked||overHelmet||lock||document.body.classList.contains('menu')||document.querySelector('dialog[open]')){stopAuto(now);return}
  const dt=now-idleStart
  if(dt<0)return
  const pass=Math.floor(dt/(PASS+REST)),p=(dt%(PASS+REST))/PASS
  if(p>1){stopAuto(now);return}
  const across=p*Math.PI*4,x=.5-.74*Math.cos(across)
  const down=-.02+1.05*p+.028*Math.sin(across*2),y=pass%2?1-down:down
  if(!auto){auto=active=true;head={x,y};startTime=now;lastTime=now-16;trace=[]}
  goal={x,y}
  schedule()
 }
 function stopAuto(now){
  if(!auto)return
  auto=false
  if(active){active=false;released=now}
 }
 function draw(now){
  frame=0
  if(!layout)return
  clear()
  if(blocked)return
  if(!goal)return
  const dt=Math.min(50,Math.max(1,now-lastTime))
  lastTime=now
  const follow=reduced?1:1-Math.exp(-dt/42)
  const dx=(goal.x-head.x)*follow,dy=(goal.y-head.y)*follow
  const dist=Math.hypot(dx,dy)
  head.x+=dx;head.y+=dy
  const life=625
  if(active&&(!trace.length||now-trace.at(-1).time>=15)){
   trace.push({...head,time:now,speed:Math.min(1,dist*470/dt)})
  }
  if(reduced)trace=trace.slice(-1)
  while(trace.length&&now-trace[0].time>=life)trace.shift()
  if(!trace.length){goal=null;head=null;return}
  const m=paint.width
  const grow=reduced?1:ease(range(now-startTime,0,185))
  const shrink=active?1:1-ease(range(now-released,0,315))
  if(shrink===0){trace=[];goal=null;head=null;return}
  const time=reduced?0:now*.0038
  const path=new Path2D()
  let previous=null
  for(const sample of trace){
   const age=clamp((now-sample.time)/life)
   const phase=time-age*4.4
   const wave=Math.sin(phase+sample.y*5.4+sample.x*3)
   const taper=1-ease(range(age,.05,1))
   const radius=m*grow*shrink*taper*(.151+.013*wave+.009*Math.sin(phase*1.75)+.045*sample.speed)
   const x=m*(sample.x+.058*age*Math.sin(phase+sample.y*7))
   const y=m*(sample.y+.056*age*Math.cos(phase+sample.x*6))
   if(radius<m*.016)continue // no stray crumbs at the end of the tail
   if(previous){
    // Join circles with their common tangents, even on a fast diagonal swipe.
    const vx=x-previous.x,vy=y-previous.y,L=Math.hypot(vx,vy)
    if(L>Math.abs(previous.r-radius)){
     const angle=Math.atan2(vy,vx),spread=Math.acos((previous.r-radius)/L)
     const u=Math.cos(angle-spread),v=Math.sin(angle-spread),s=Math.cos(angle+spread),t=Math.sin(angle+spread)
     path.moveTo(previous.x+u*previous.r,previous.y+v*previous.r)
     path.lineTo(x+u*radius,y+v*radius)
     path.lineTo(x+s*radius,y+t*radius)
     path.lineTo(previous.x+s*previous.r,previous.y+t*previous.r)
     path.closePath()
    }
   }
   path.moveTo(x+radius,y);path.arc(x,y,radius,0,Math.PI*2)
   previous={x,y,r:radius}
  }
  // Gently vary the leading edge even while hovering in one place.
  if(previous&&!reduced){
   const {x,y,r}=previous
   const edge=new Path2D()
   for(let j=0;j<96;j++){
    const a=j*Math.PI/48
    const size=r*(1.085+.094*Math.sin(a*3+time)+.068*Math.sin(a*4-time*.77)+.053*Math.cos(a*2+time*.6))
    edge.lineTo(x+size*Math.cos(a),y+size*Math.sin(a))
   }
   edge.closePath()
   path.addPath(edge)
  }
  paper.save()
  paper.setTransform(layout.scale,0,0,layout.scale,layout.left,layout.top)
  paper.fillStyle='rgba(48,46,37,.068)'
  paper.fill(path)
  paper.restore()
  // Paint the stroke, then keep the helmet only where the stroke is
  ctx.globalCompositeOperation='source-over'
  ctx.fill(path)
  ctx.globalCompositeOperation='source-in'
  ctx.drawImage(cutout,0,0)
  ctx.globalCompositeOperation='source-over'
  if(!reduced)schedule()
 }
 function resetPaint(){
  auto=active=false;goal=head=null;trace=[]
  cover.classList.remove('hovering')
  clear()
 }
 function leave(){
  if(!active)return
  active=false;released=performance.now()
  cover.classList.remove('hovering')
  if(reduced)resetPaint()
  else schedule()
 }
 function point(x,y){
   if(auto){auto=active=false}
   if(blocked||scrollY>hero.offsetHeight)return
   overHelmet=x>.095&&x<.905&&y>-.02&&y<1.04
   idleStart=performance.now()+780
   clearTimeout(stopTimer)
   stopTimer=setTimeout(leave,105)
   const now=performance.now()
   if(!active||!head||now-lastTime>220){
    head={x,y};startTime=now;lastTime=now-16;trace=[]
    active=true
   }
   cover.classList.toggle('hovering',x>0&&x<1&&y>0&&y<1)
   goal={x,y}
   schedule()
 }
 function follow(e){
   if(e.target.closest('button,a')){if(active||overHelmet)away();return}
   if(e.pointerType==='touch'&&!lock&&e.type!=='pointerdown')return
   const box=visor.getBoundingClientRect()
   point((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height)
 }
 cover.addEventListener('pointermove',follow)
 cover.addEventListener('pointerdown',follow)
 function away(){
   overHelmet=false
   idleStart=performance.now()+650
   leave()
 }
 cover.addEventListener('pointerleave',away)
 function tick(now){
   autopilot(now)
   requestAnimationFrame(tick)
 }
 if(!reduced)requestAnimationFrame(tick)
 cover.addEventListener('pointercancel',away)
 cover.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'&&!lock)away()})
 const button=one('#brush')
 function setLock(on){
  lock=on;cover.classList.toggle('painting',on)
  button.setAttribute('aria-pressed',on)
  button.querySelector('span').textContent=on?'Back to scroll':'Helmet mode'
  if(on)point(.53,.47)
  else leave()
 }
 button.onclick=()=>setLock(!lock)
 window.addEventListener('blur',()=>setLock(false))
 document.addEventListener('keydown',e=>{if(e.key==='Escape')setLock(false)})
 const strip=one('.strip'),journal=one('.journal'),progress=one('.progress i'),road=one('.road'),roadPic=one('.roadview img'),roadLogo=one('.mvstamp')
 const bands=all('.band'),stamp=one('.stamp'),sign=one('.bigsign'),story=one('#story'),lines=all('#story h2 span'),split=one('#explore')
 const controls=all('.stage a, .stage button'),links=all('.menuLinks nav a'),photos=all('.menuPics img')
 links.forEach((link,i)=>link.addEventListener('mouseenter',()=>photos.forEach((image,j)=>image.classList.toggle('selected',i===j))))
 const layers=all('#story p,#story .btn,.split h2,.split p,.split .btn,#helmets h2,.sample,#shop h2,.partners a,.endmark')
 const measured={}
 const autograph=one('#sign g').cloneNode(true)
 sign.append(autograph)
 const strokes=[...autograph.querySelectorAll('path')]
 const lengths=strokes.map(path=>path.getTotalLength())
 strokes.forEach((path,i)=>{path.style.strokeDasharray=lengths[i]+1;path.style.strokeDashoffset=lengths[i]+1})
 const fan=one('.fan'),cards=all('.deck img'),shots=all('.strip figure'),gallery=one('.paddock')
 startContours(reduced)
 let night=false,oldProgress=-1
 function measure(){
   const h=stage.clientHeight,w=stage.clientWidth
   if(!reduced) journal.style.height=h+Math.max(0,strip.scrollWidth-w)*.88+'px'
   if(window.smoothSite)window.smoothSite.resize()
   cover.style.transform='none'
   const shape=portrait.getBoundingClientRect()
   Object.assign(measured,{h,w,side:shape.height*.5525,eye:shape.top-stage.getBoundingClientRect().top+shape.height*.2515,travel:hero.offsetHeight-h,delta:strip.scrollWidth-w})
   fitBrush(w,h,measured.side,measured.eye)
   oldProgress=-1
   update()
 }
 function heroFrame(p){
   const {h,w}=measured
   const t=ease(range(p,0,.83)),dim=ease(range(p,.17,.82))
   const target=Math.min(.78,Math.max(.32,.38*h/w))
   const scale=lerp(1,target,t)
   const hide=ease(range(p,0,.16))
   one('header .logo').style.opacity=1-ease(range(p,.15,.34))
   if(p>0&&!blocked){
    if(lock)setLock(false)
    overHelmet=false
    resetPaint()
   }
   if(blocked&&!p)idleStart=performance.now()+650
   blocked=p>0
   stage.style.setProperty('--fill',dim*.59)
   stage.style.setProperty('--controls',1-hide)
   controls.forEach(a=>{a.style.pointerEvents=hide===1?'none':'';a.inert=hide===1})
   cover.style.transform=t?'scale('+scale+')':'none'
   cover.style.clipPath=t?'inset('+Math.max(0,(target-.39)*.285*t*100)+'% 0)':'none'
   portrait.style.filter=dim?'saturate('+(1-.94*dim).toFixed(3)+')':''
   bands.forEach((row,i)=>row.style.transform='translate3d(calc(-50% + '+((p-.92)*(i===1?-1:1)*57)+'vw),0,0)')
   const signed=ease(range(p,.38,.845))
   strokes.forEach((path,i)=>path.style.strokeDashoffset=(lengths[i]+1)*(1-(i?range(signed,.52,1):range(signed,0,.52))))
   sign.style.opacity=range(p,.38,.42)
   stamp.style.opacity=range(p,.59,.79)
   stamp.style.transform='translate(-50%,'+(-100+(1-signed)*52)+'%)'
   oldProgress=p
 }
 function update(){
  const {h,w,travel,delta}=measured
  if(!h)return
  const p=reduced?0:clamp(scrollY/travel)
  if(p!==oldProgress)heroFrame(p)
  if(p===1)one('header .logo').style.opacity=ease(range(scrollY-travel,.26*h,.85*h))
  const isDark=p>.16&&hero.getBoundingClientRect().bottom>42
  if(night!==isDark){night=isDark;document.body.classList.toggle('night',night);theme()}
  if(reduced)return
  const j=journal.getBoundingClientRect(),r=road.getBoundingClientRect(),s=story.getBoundingClientRect(),e=split.getBoundingClientRect()
  const jp=clamp(-j.top/(j.height-h))
  if(j.top<h*1.6&&j.bottom>-h*.6){
    strip.style.transform='translate3d('+(-jp*delta)+'px,0,0)'
    const boxes=shots.map(shot=>shot.getBoundingClientRect())
    for(const [n,shot] of shots.entries()){
     const rect=boxes[n]
     const enter=ease(range((w-rect.left)/w,0,.29))
     const arrive=ease(range((h-j.top)/h,.06,.82))
     shot.style.clipPath='inset('+(1-arrive)*55+'% '+(1-enter)*70+'% 0 0)'
     shot.style.translate='0 '+((1-enter)*65+(1-arrive)*86)+'px'
    }
    progress.style.transform='scaleX('+jp+')'
  }
  if(s.top<h*1.5&&s.bottom>0){
    lines.forEach((el,i)=>{
     const q=ease(range((h-s.top)/h,.16+i*.105,.56+i*.105))
     el.style.clipPath='inset(0 0 '+((1-q)*100)+'% 0)'
     el.style.transform='translateY('+((1-q)*58)+'px)'
    })
  }
  if(e.top<h*1.4 && e.bottom>0){
    const q=ease(range((h-e.top)/h,.15,.93))
    split.style.setProperty('--slide',(-32*(1-q))+'vw')
    split.style.setProperty('--twist',(-13*(1-q))+'deg')
  }
  if(r.top<h*1.5&&r.bottom>0){
    const z=ease(range((h*.62-r.top)/h,0,.99))
    roadPic.style.clipPath='inset('+(28*(1-z))+'% '+(34*(1-z))+'% round '+(24*(1-z))+'px)'
    roadPic.style.transform='scale('+(1+.11*z)+')'
    road.style.setProperty('--shade',range(z,.9,1))
    roadLogo.style.transform='scale('+(1.3-z*.65)+')'
  }
  const bounds=gallery.getBoundingClientRect()
  if(bounds.top<h*1.3&&bounds.bottom>0){
   const spread=ease(range((h-bounds.top)/h,.73,1.39))
   cards.forEach((card,i)=>{
    const d=i-3
    card.style.transform='translate(-50%,-50%) translate('+(d*61*spread)+'%,'+(d*d*2.75*spread)+'%) rotate('+(d*8*spread)+'deg)'
    card.style.zIndex=4-Math.abs(d)
   })
   fan.style.setProperty('--spread',spread)
  }
  const rectangles=layers.map(el=>el.getBoundingClientRect())
  for(const [index,el] of layers.entries()){
    const box=rectangles[index]
    const d=el.classList.contains('sample')?box.left/w*.18:0
    const v=ease(range((h-box.top)/h,.01+d,.27+d))
    if(el._progress===v)continue
    el._progress=v
    el.style.opacity=.08+.92*v
    el.style.translate='0 '+(1-v)*36+'px'
  }
 }
 measure()
 addEventListener('scroll',update,{passive:true})
 addEventListener('resize',measure,{passive:true})
 portrait.addEventListener('load',measure)
 document.fonts.ready.then(measure)
 addEventListener('pageshow',measure)
 if(window.smoothSite)window.smoothSite.resize()
}
