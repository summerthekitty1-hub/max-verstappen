// Backgrounds behind the page. "logo" (the default) sends sharp lines out from the MV logo.
// Set data-bg on <html> to "tracks" for circuits Max has won at, or "smoke" for orange smoke.
function startContours(reduced){
 const mode=document.documentElement.dataset.bg||'logo'
 const sheets=[...document.querySelectorAll('#cover,.bands,#story,.window,#explore,.partners,.lines,footer')].map((el,i)=>{
  const layer=document.createElement('canvas')
  layer.className='terrain'
  layer.setAttribute('aria-hidden','true')
  el.prepend(layer)
  return {el,layer,ctx:layer.getContext('2d'),i}
 })
 const active=new Set()
 let w=0,h=0,ratio=1,frame=0,prev=0,px=0,py=0,x=0,y=0
 const painter=mode==='tracks'?tracks():shaders(mode)
 if(!painter)return
 function resize(){
  w=innerWidth;h=innerHeight
  ratio=Math.min(devicePixelRatio,1.5,2560/Math.max(w,h))
  for(const s of sheets){s.layer.width=Math.round(w*ratio);s.layer.height=Math.round(h*ratio)}
  painter.resize(w,h,ratio)
  schedule()
 }
 function schedule(){if(!frame&&active.size)frame=requestAnimationFrame(draw)}
 function draw(now){
  frame=0
  if(!active.size)return
  if(!reduced&&now-prev<7){schedule();return}
  const ease=1-Math.exp(-Math.min(60,now-prev)/140)
  prev=now
  x+=ease*(px-x);y+=ease*(py-y)
  painter.frame(reduced?4000:now,x,y)
  const night=document.body.classList.contains('night')
  for(const s of active){
   if(night&&s.el.id==='cover')continue
   painter.paint(s,x,y)
  }
  if(!reduced)schedule()
 }

 // ---- Circuits
 function tracks(){
  const plan=[['Spielberg',1.12,.5,.5,0],['Spa',1.15,.5,.5,0],['Suzuka',1.1,.5,.52,0],['Monaco',1.1,.5,.5,0],['São Paulo',1.12,.5,.5,0],['Baku',1.1,.5,.5,0],['Austin',1.1,.5,.5,0],['Las Vegas',1.05,.5,.5,0]]
  const cache=new Map()
  function load(name){
   if(cache.has(name))return cache.get(name)
   const race=races.find(r=>r.city===name)||races[cache.size%races.length]
   const path=document.createElementNS('http://www.w3.org/2000/svg','path')
   path.setAttribute('d',race.d)
   const len=path.getTotalLength(),N=720
   let pts=Array.from({length:N},(_,i)=>{const p=path.getPointAtLength(len*i/N);return [p.x,p.y]})
   // Round the coarse map outline so it stays smooth at full-screen size
   for(let k=0;k<14;k++)pts=pts.map((p,i)=>{const a=pts[(i+N-1)%N],b=pts[(i+1)%N];return [(a[0]+2*p[0]+b[0])/4,(a[1]+2*p[1]+b[1])/4]})
   const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
   pts=pts.map(p=>[p[0]-(x0+x1)/2,p[1]-(y0+y1)/2])
   // Slower through corners, flat out on the straights
   const turn=pts.map((p,i)=>{const a=pts[(i+N-7)%N],b=pts[(i+7)%N],u=Math.atan2(p[1]-a[1],p[0]-a[0]),v=Math.atan2(b[1]-p[1],b[0]-p[0]);return Math.abs(Math.atan2(Math.sin(v-u),Math.cos(v-u)))})
   let cost=turn.map(t=>1+1.5*Math.min(1,t/.8))
   for(let k=0;k<20;k++)cost=cost.map((c,i)=>(cost[(i+N-1)%N]+c*2+cost[(i+1)%N])/4)
   const clock=[0];for(const c of cost)clock.push(clock.at(-1)+c)
   const item={pts,clock,total:clock.at(-1),bw:x1-x0,bh:y1-y0,N}
   cache.set(name,item);return item
  }
  let now=0
  return {
   resize(){},
   frame(t){now=t},
   paint(s,mx,my){
    const c=s.ctx,W=s.layer.width,H=s.layer.height,[name,k,cx,cy]=plan[s.i%plan.length],T=load(name)
    const wide=T.bw>T.bh,flip=(W>H)!==wide,bw=flip?T.bh:T.bw,bh=flip?T.bw:T.bh
    // Between "fit" and "fill", so the lap runs right to the edges of the screen
    const z=k*Math.sqrt(Math.min(W/bw,H/bh)*Math.max(W/bw,H/bh)*.8)
    const at=i=>{const p=T.pts[(i%T.N+T.N)%T.N];return flip?[W*cx-p[1]*z+mx*40*ratio,H*cy+p[0]*z+my*40*ratio]:[W*cx+p[0]*z+mx*40*ratio,H*cy+p[1]*z+my*40*ratio]}
    const road=(w<700?13:24)*ratio
    c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);c.lineJoin='round';c.lineCap='round'
    const route=new Path2D()
    for(let i=0;i<T.N;i++)route.lineTo(...at(i));route.closePath()
    const dark=s.dark??(s.dark=!!s.el.closest('.dark,.bands,footer')||s.el.matches('#story')),fades=s.el.matches('.window') // turns from dark to light while you scroll
    c.strokeStyle=fades?'rgba(135,139,146,.42)':dark?'rgba(255,255,255,.19)':'rgba(20,24,30,.27)';c.lineWidth=road;c.stroke(route)
    c.globalCompositeOperation='destination-out';c.strokeStyle='#000';c.lineWidth=road-2.2*ratio;c.stroke(route)
    c.globalCompositeOperation='source-over'
    c.strokeStyle=fades?'rgba(135,139,146,.07)':dark?'rgba(255,255,255,.03)':'rgba(20,24,30,.035)';c.lineWidth=road;c.stroke(route)
    // Start line
    const a=at(0),b=at(3),q=Math.atan2(b[1]-a[1],b[0]-a[0]),n=4,cell=road/n
    c.save();c.translate(...a);c.rotate(q);c.fillStyle=dark?'rgba(255,255,255,.3)':'rgba(20,24,30,.32)'
    for(let i=0;i<n;i++)for(let j=0;j<2;j++)if((i+j)%2)c.fillRect(j*cell,-road/2+i*cell,cell,cell)
    c.restore()
    // The light: a long tail that fades behind it
    const lap=((now/15500+s.i*.31)%1)*T.total
    let lo=0,hi=T.N;while(hi-lo>1){const m=(lo+hi)>>1;T.clock[m]<=lap?lo=m:hi=m}
    const f=(lap-T.clock[lo])/(T.clock[lo+1]-T.clock[lo]),p=at(lo),r=at(lo+1),head=[p[0]+(r[0]-p[0])*f,p[1]+(r[1]-p[1])*f]
    const tail=96;let last=head;c.lineCap='butt'
    for(let j=0;j<tail;j+=2){const e=at(lo-j),v=1-j/tail;c.strokeStyle=`rgba(255,98,26,${(.85*v*v).toFixed(3)})`;c.lineWidth=(1.2+3*v)*ratio;c.beginPath();c.moveTo(...last);c.lineTo(...e);c.stroke();last=e}
    const g=c.createRadialGradient(...head,0,...head,26*ratio);g.addColorStop(0,'rgba(255,98,26,.5)');g.addColorStop(1,'rgba(255,98,26,0)')
    c.fillStyle=g;c.beginPath();c.arc(...head,26*ratio,0,7);c.fill()
    c.fillStyle='#ff621a';c.beginPath();c.arc(...head,4*ratio,0,7);c.fill()
   }
  }
 }

 // ---- MV logo lines and orange smoke
 function shaders(kind){
  const source=document.createElement('canvas'),gl=source.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'})
  if(!gl)return
  const shader=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);return s}
  const program=gl.createProgram(),smoke=kind==='smoke'
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
 void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`))
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform vec2 size,shift;uniform float t,px;out vec4 colour;
 float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
 // Distance measured square to each edge, which keeps every corner sharp on the way out
 float side(vec2 p,vec2 a,vec2 b){vec2 e=normalize(b-a);return dot(p-a,vec2(e.y,-e.x));}
 float mark(vec2 p){
  p.x=abs(p.x);
  float v=max(side(p,vec2(337,0),vec2(0,336)),max(side(p,vec2(124,33),vec2(337,0)),side(p,vec2(0,157),vec2(124,33))));
  float w=max(max(side(p,vec2(112,269),vec2(337,269)),side(p,vec2(337,269),vec2(225,157))),side(p,vec2(225,157),vec2(112,269)));
  return min(v,w);
 }
 void main(){
  vec2 q=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
  ${smoke?`
  vec2 p=q/size.y*1.15+shift*.5;p.y+=t*.035;
  vec2 a=vec2(fbm(p+vec2(t*.09,-t*.05)),fbm(p+vec2(5.2,1.3)-t*.06));
  vec2 b=vec2(fbm(p+1.5*a+vec2(1.7,9.2)+t*.05),fbm(p+1.5*a+vec2(8.3,2.8)-t*.04));
  float f=fbm(p+1.7*b+vec2(-t*.05,t*.09));
  float d=smoothstep(.34,.8,f+.3*(q.y/size.y-.5)+.12*(abs(q.x/size.x-.5)*2.-.5));
  float lit=smoothstep(.3,.75,a.x+.3*b.y);
  vec3 c=mix(vec3(.93,.25,.02),vec3(1.,.5,.13),lit);
  colour=vec4(c,1.)*d*.66;`:`
  float unit=min(size.x,size.y*1.25)/1150.;
  vec2 p=(q-size*vec2(.5,.47))/unit+vec2(0,168)-shift*70.;
  float d=mark(p),gap=46.,f=d/gap-t*.35,aa=1./(gap*unit);
  float e=abs(fract(f-.5)-.5)/aa;
  float line=1.-smoothstep(px*.6-.5,px*.6+.6,e);
  float pulse=exp(-pow(mod(d-t*150.,1500.)/90.-1.5,2.));
  float fade=smoothstep(-40.,10.,d);
  vec3 c=mix(vec3(.5,.51,.53),vec3(1.,.385,.1),clamp(pulse*1.4,0.,1.));
  float o=line*fade*mix(.27,.95,pulse);
  colour=vec4(c*o,o);`}
 }`))
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){console.error(gl.getProgramInfoLog(program));return}
  gl.useProgram(program)
  const at=name=>gl.getUniformLocation(program,name),uSize=at('size'),uShift=at('shift'),uTime=at('t'),uPx=at('px')
  return {
   resize(w,h,r){
    if(smoke)r*=.4 // soft enough to draw small and stretch
    source.width=Math.round(w*r);source.height=Math.round(h*r)
    gl.viewport(0,0,source.width,source.height);gl.uniform2f(uSize,source.width,source.height);gl.uniform1f(uPx,r)
   },
   frame(now,x,y){gl.uniform2f(uShift,x,y);gl.uniform1f(uTime,now*.001);gl.drawArrays(gl.TRIANGLES,0,3)},
   paint(s){s.ctx.globalCompositeOperation='copy';s.ctx.drawImage(source,0,0,s.layer.width,s.layer.height)}
  }
 }

 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   const sheet=sheets.find(s=>s.el===target)
   if(isIntersecting)active.add(sheet);else active.delete(sheet)
  }
  schedule()
 })
 sheets.forEach(({el})=>observer.observe(el))
 if(!reduced)addEventListener('pointermove',e=>{px=.62*(.5-e.clientX/w);py=.56*(.5-e.clientY/h)},{passive:true})
 addEventListener('resize',resize)
 resize()
}
