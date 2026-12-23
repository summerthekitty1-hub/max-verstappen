// Moving contour lines behind the page. The graphics card draws them once per frame
// and the result is copied to whichever sections are on screen.
function startContours(reduced){
 const sheets=[...document.querySelectorAll('#cover,.bands,#story,.window,#explore,.partners,.lines,footer')].map(el=>{
  const layer=document.createElement('canvas')
  layer.className='terrain'
  layer.setAttribute('aria-hidden','true')
  el.prepend(layer)
  return {el,layer,ctx:layer.getContext('2d'),visible:false}
 })
 const active=new Set()
 const source=document.createElement('canvas')
 const gl=source.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'})
 if(!gl)return
 const shader=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);return s}
 const program=gl.createProgram()
 gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
 void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`))
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform vec2 size,shift;uniform float t,thick;out vec4 colour;
 void main(){
  vec2 q=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size;
  float u=q.x*7.1*max(.7,size.x/size.y)+shift.x,v=q.y*7.1+shift.y;
  float a=u+.94*sin(v*.92+t*.62)+.55*cos(v*1.51-.74*t+.48*u),b=v+.7*sin(.96*u-t*.68);
  float f=(1.15*cos(a*1.21+.48*t)+.98*sin(1.41*b-.53*t)+.47*sin(a*.94+b*1.31+t*.46)+.29*cos(b*1.84-a*1.72-t*.74))/.87;
  float d=abs(fract(f-.5)-.5)/max(length(vec2(dFdx(f),dFdy(f))),1e-4);
  float line=1.-smoothstep(thick-.5,thick+.6,d);
  colour=vec4(.526,.534,.538,1.)*line;
 }`))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return
 gl.useProgram(program)
 const at=name=>gl.getUniformLocation(program,name)
 const uSize=at('size'),uShift=at('shift'),uTime=at('t'),uThick=at('thick')
 let w=0,h=0,frame=0,prev=0,px=0,py=0,x=0,y=0
 function resize(){
  w=innerWidth;h=innerHeight
  const ratio=Math.min(devicePixelRatio,1.5,2560/Math.max(w,h))
  source.width=Math.round(w*ratio);source.height=Math.round(h*ratio)
  gl.viewport(0,0,source.width,source.height)
  gl.uniform2f(uSize,source.width,source.height)
  gl.uniform1f(uThick,.5*ratio)
  for(const {layer,ctx} of sheets){
   layer.width=source.width;layer.height=source.height
   ctx.globalCompositeOperation='copy'
  }
  schedule()
 }
 function schedule(){if(!frame&&active.size)frame=requestAnimationFrame(draw)}
 function draw(now){
  frame=0
  if(!active.size)return
  // The drift is slow, so about 120 draws a second looks the same as 240 and costs half
  if(!reduced&&now-prev<7){schedule();return}
  const ease=1-Math.exp(-Math.min(60,now-prev)/140)
  prev=now
  x+=ease*(px-x);y+=ease*(py-y)
  gl.uniform2f(uShift,x,y)
  gl.uniform1f(uTime,reduced?0:now*.00063)
  gl.drawArrays(gl.TRIANGLES,0,3)
  const night=document.body.classList.contains('night')
  for(const item of active){
   if(night&&item.el.id==='cover')continue
   item.ctx.drawImage(source,0,0)
  }
  if(!reduced)schedule()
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
