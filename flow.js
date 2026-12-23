// A single moving height field shared by the visible paper and dark sections.
function startContours(reduced){
 const sheets=[...document.querySelectorAll('#cover,.bands,#story,.window,#explore,.partners,.lines,footer')].map(el=>{
  const layer=document.createElement('canvas')
  layer.className='terrain'
  layer.setAttribute('aria-hidden','true')
  el.prepend(layer)
  return {el,layer,ctx:layer.getContext('2d'),visible:false}
 })
 const active=new Set()
 let w=0,h=0,cols,rows,field,frame=0,prev=-100,px=0,py=0,x=0,y=0
 const sin=Math.sin,cos=Math.cos
 function resize(){
  w=innerWidth;h=innerHeight
  cols=Math.min(144,Math.max(55,Math.ceil(100*w/h)))
  rows=100
  field=new Float32Array((cols+1)*(rows+1))
  const ratio=Math.min(devicePixelRatio,1.5,2200/Math.max(w,h))
  for(const {layer,ctx} of sheets){
   layer.width=Math.round(w*ratio);layer.height=Math.round(h*ratio)
   ctx.setTransform(layer.width/cols,0,0,layer.height/rows,0,0)
   ctx.lineWidth=1.05*rows/h
   ctx.strokeStyle='#868889'
   ctx.lineCap='round'
  }
  schedule()
 }
 function schedule(){if(!frame&&active.size)frame=requestAnimationFrame(draw)}
 function draw(now){
  frame=0
  if(!active.size)return
  if(!reduced&&now-prev<12){schedule();return}
  prev=now
  x+=.085*(px-x);y+=.085*(py-y)
  const t=reduced?0:now*.00063,S=cols+1
  const dx=7.1*Math.max(.7,w/h)/cols
  for(let j=0;j<=rows;j++){
   const v=j*.071+y,drift=.94*sin(v*.92+t*.62)
   for(let i=0;i<=cols;i++){
    const u=i*dx+x, a=u+drift+.55*cos(v*1.51-.74*t+.48*u), b=v+.7*sin(.96*u-t*.68)
    field[j*S+i]=1.15*cos(a*1.21+.48*t)+.98*sin(1.41*b-.53*t)+.47*sin(a*.94+b*1.31+t*.46)+.29*cos(b*1.84-a*1.72-t*.74)
   }
  }
  // Interpolate the crossings on cell edges so that thin lines move continuously.
  const path=new Path2D()
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const k=j*S+i,a=field[k],b=field[k+1],c=field[k+S+1],d=field[k+S]
   const high=Math.max(a,b,c,d)
   for(let level=Math.ceil(Math.min(a,b,c,d)/.87)*.87;level<high;level+=.87){
    let pair=false
    function edge(u,v){
     if(pair)path.lineTo(u,v);else path.moveTo(u,v)
     pair=!pair
    }
    if((a>level)!==(b>level))edge(i+(level-a)/(b-a),j)
    if((b>level)!==(c>level))edge(i+1,j+(level-b)/(c-b))
    if((c>level)!==(d>level))edge(i+(level-d)/(c-d),j+1)
    if((d>level)!==(a>level))edge(i,j+(level-a)/(d-a))
   }
  }
  for(const item of active){
   if(item.el.id==='cover'&&document.body.classList.contains('night'))continue
   const g=item.ctx
   g.clearRect(0,0,cols,rows);g.stroke(path)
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

