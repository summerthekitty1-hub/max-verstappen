const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const menu=$('#overlay'), burger=$('#menuBtn'), panel=$('#panel')
const ext=(url,text,cls='')=>`<a class="${cls}" href="${url}" target="_blank" rel="noopener">${text}</a>`
const official='https://www.formula1.com'
const news='https://news.verstappen.com/en/article/'
const links=[['Instagram','https://www.instagram.com/maxverstappen1/'],['YouTube','https://www.youtube.com/@MaxVerstappen1'],['Facebook','https://www.facebook.com/MaxVerstappen'],['X','https://x.com/Max33Verstappen']]
$$('.socials').forEach(el=>el.innerHTML=links.map(([label,url])=>ext(url,label)).join(''))

const today=new Date().toISOString().slice(0,10)
const upcoming=agenda.find(r=>r.end>=today)
const race=upcoming||races.at(-1)
if(!upcoming)$('#nextLabel').textContent='Last race'
$('#gp').textContent=race.series?race.city+' 24h':race.city+' GP'
$('.badge').setAttribute('aria-label','Next race: '+race.name+' in '+race.city+'. Dates and tickets')
if(race.series)$('.badge span:last-child').innerHTML='Verstappen Racing<br>No. 03'
$('#route').innerHTML='<path d="'+race.d+'"/>'
function schedule(){
 return '<div class="rounds">'+races.map((r,i)=>ext(official+r.url,
 `<small>R${String(i+1).padStart(2,'0')}</small><svg viewBox="0 0 144 84"><path d="${r.d}"/></svg><div><b>${r.name}</b><span>${r.city}${r===upcoming?' · Next race':''}</span></div><time datetime="${r.end}">${r.date}</time>`,r===upcoming?'upcoming':'')).join('')+'</div>'
}
function openMenu(on){
 document.body.classList.toggle('menu',on)
 burger.setAttribute('aria-expanded',on)
 burger.setAttribute('aria-label',on?'Close menu':'Open navigation menu')
 menu.hidden=!on
 $('main').inert=$('footer').inert=on
 if(on)menu.querySelector('a').focus({preventScroll:true})
}
burger.onclick=()=>openMenu(menu.hidden)
document.addEventListener('keydown',e=>{
 if(!menu.hidden && e.key==='Escape'){openMenu(false);burger.focus()}
})
// The big car photo is dark too, once it has grown to fill the screen
function onPhoto(){const r=$('.road')?.getBoundingClientRect();return !!r&&r.top<-innerHeight*.12&&r.bottom>44}
function theme(){
 const dark=document.body.classList.contains("night")||$$('.dark').some(el=>{const rect=el.getBoundingClientRect();return rect.top<44&&rect.bottom>44})||onPhoto()
 document.body.classList.toggle('inverse',dark)
 $('.menuLinks nav a').classList.toggle('current',scrollY<innerHeight*.6)
}
addEventListener('scroll',theme,{passive:true})
theme()
const stories={
 'on-track':[
  ['victory','Abu Dhabi · 2026','Under the lights','Max closed the season with a win at Yas Marina. It was also his last Grand Prix with Gianpiero Lambiase on the radio.',news+'6390/','Race report'],
  ['japan','Formula 1','Career results','From his first start with Toro Rosso to four straight world championships, follow Max’s career season by season.',official+'/en/drivers/max-verstappen','Driver profile'],
  ['gt','Endurance','Beyond F1','A different car, longer stints and a crew of drivers sharing one seat. Follow Verstappen Racing in GT competition.','https://racing.verstappen.com/','Verstappen Racing']
 ],
 'off-track':[
  ['conversation','Behind the scenes','Max and GP','Max and his race engineer look back at their years together, from a first win in Spain to four world titles.',news+'6396/','Read the interview'],
  ['track','Sim racing','Team Redline','When the Grand Prix weekend is over, Max often heads back to the simulator to race with Team Redline.','https://racing.verstappen.com/team-redline/','Meet the team'],
  ['delft','Design','Delft blue','The special Dutch Grand Prix helmet brought traditional blue and white Dutch pottery to the grid at Zandvoort.',news+'6397/','See the exhibition'],
  ['fans','At the circuit','Orange Army','Max’s supporters turn whole grandstands orange. Find the stands where they gather on race weekends.','https://www.verstappen.com/tickets','Grandstands']
 ]
}
function articles(key){
 return '<div class="articles">'+stories[key].map(([image,category,title,text,href,cta])=>
 `<article><img src="assets/${image}.webp" alt="${title}"><div><small>${category}</small><h3>${title}</h3><p>${text}</p>${ext(href,cta,'btn')}</div></article>`).join('')+'</div>'
}
const credits=`<div class="credits">
<p>This independent fan project is unaffiliated with Max Verstappen, his team and Formula 1. The design is inspired by ${ext('https://landonorris.com/','Lando Norris’s website by OFF+BRAND')}.</p>
<p>Portrait, calendar and race photography from ${ext(official+'/en/drivers/max-verstappen','Formula 1')}, ${ext('https://www.redbullracing.com/','Red Bull Racing')} and ${ext('https://www.verstappen.com/','Verstappen.com')}. Opening portrait found through ${ext('https://wallpapercg.com/max-verstappen-wallpapers','WallpaperCG')}. Side profiles on the On and Off Track section: Las Vegas 2024 by Red Bull Content Pool / Getty Images, found through ${ext('https://www.f1maximaal.nl/','F1Maximaal')}, and Suzuka 2022, found through ${ext('https://f1i.com/news/456814-max-verstappens-coronation-day-at-suzuka-in-pictures.html','F1i')}. Helmet and apparel imagery from Fanatics, Red Bull Shop, F1-Gate and the respective product photographers. The 2026 helmet view uses product photography from Fanatics. The Hall of Fame helmets are product photos from ${ext('https://www.redbullshop.com/','Red Bull Shop')}. Photos of Max wearing the helmets: Dutch GP 2026 and Japan 2025 by David Klopman, Las Vegas 2026 by Ruben Starman, Orange Lion 2026 and Brazil 2026 by Activepictures.cz, Miami 2023 by Peter van Egmond, the others by Red Bull Content Pool, all from ${ext('https://news.verstappen.com/en/gallery','Verstappen.com')}, and Las Vegas 2023 from ${ext('https://www.formula1.com/','Formula 1')}. Smooth scrolling uses ${ext('assets/lenis.txt','Lenis')}. All marks and imagery belong to their owners.</p>
<p>Verstappen Racing at the Nürburgring 2026, found through GPblog. Career timeline photography: karting 2013 from Vroomkart, Formula 3 2014 by Pro Shots / Arjan Broekmans, Melbourne 2015 from Formula 1, Barcelona 2016 from Motor Sport Magazine, Abu Dhabi 2021 from PlanetF1, Suzuka 2022 from Motorsport.com, Qatar 2023 from Formula 1, Las Vegas 2024 from Red Bull Content Pool, and Abu Dhabi 2026 from Getty Images / Formula 1.</p>
<p>The last lap is built with three.js; its radio lines are shortened from transcripts by RaceFans, Crash.net and Formula Dream. Circuit outlines adapted from ${ext('https://github.com/bacinger/f1-circuits','F1 Circuits by Tomislav Bacinger')}. Typefaces are ${ext('assets/monasans.txt','Mona Sans')} and ${ext('assets/bodonimoda.txt','Bodoni Moda')}. ${ext('assets/circuits.txt','Circuit license')}.</p></div>`
const sections={
 'on-track':['On','track','Red Bull Racing · Since 2016',()=>articles('on-track')],
 'off-track':['Off','track','Away from the paddock',()=>articles('off-track')],
 calendar:['Race','calendar','Formula 1 · 2027 season',schedule],
 credits:['Site','credits','Fan edition',()=>credits]
}
let returnHash=Object.hasOwn(sections,location.hash.slice(1))?'#home':location.hash
function route(){
 const key=location.hash.slice(1)
 if(!Object.hasOwn(sections,key)){
  if(panel.open)panel.close()
  returnHash=location.hash
  return
 }
 const [one,two,sub,content]=sections[key]
 $('#detail').innerHTML=`<div class="paper top"><small>${sub}</small><h2 id="detailTitle"><em>${one}</em> ${two}</h2></div>`+content()
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
function closePanel(){
 panel.close()
 history.replaceState(null,'',returnHash && !Object.hasOwn(sections,returnHash.slice(1))?returnHash:location.pathname+location.search)
}
$('#close').onclick=closePanel
panel.oncancel=e=>{e.preventDefault();closePanel()}
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href^="#"]')
 if(!link)return
 if(!menu.hidden)openMenu(false)
 if(link.hash===location.hash && Object.hasOwn(sections,link.hash.slice(1)))route()
})
addEventListener('hashchange',route)
route()
// In the order Max first raced them
const helmets=[
 ['miami','Miami · 2023','Turquoise and pink surround the lion in a design made for Miami.'],
 ['vegas','Las Vegas · 2023','A mirrored visor and yellow accents pick up the lights of the Las Vegas Strip.'],
 ['gold','World champion · 2024','Gold trim and four stars celebrate four consecutive drivers’ titles.'],
 ['white','Season · 2025','The red, white and blue of the Dutch flag frame the lion on the crown.'],
 ['japan25','Japan · 2025','White with fine red lines, and Japanese flowers around the back.'],
 ['race26','Season · 2026','A white shell and a dark visor frame the racing stripes and the Dutch lion.'],
 ['miami26','Miami · 2026','Pink and purple from chin to crown for the weekend in Florida.'],
 ['orange26','Orange Lion · 2026','A thank-you to the Orange Army, worn in Austria, Belgium and Hungary.'],
 ['dutch','Dutch GP · 2026','Delft blue details wrap around the white shell for Max’s home race at Zandvoort.'],
 ['austin26','Austin · 2026','The lion puts on a cowboy hat for the race in Texas.'],
 ['brazil26','Brazil · 2026','Green, yellow and blue from the Brazilian flag, with the lion roaring on top.'],
 ['vegas26','Las Vegas · 2026','Deep blue under a coat of glitter, with the lion drawn in silver.']
]
$('.collection').innerHTML=helmets.map(([src,title],i)=>`<button class="sample" aria-label="View ${title}"><img loading="lazy" alt="" src="assets/wall-${src}.webp"><span>${title}</span></button>`).join('')
let index=0
$('.dots').innerHTML=helmets.map((h,i)=>`<button aria-label="Show ${h[1]}" data-index="${i}"></button>`).join('')
function showHelmet(n){
 index=(n+helmets.length)%helmets.length
 const [src,title,desc]=helmets[index]
 $$('.sample').forEach((el,i)=>el.setAttribute("aria-pressed",i===index))
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches && $('#helmet').complete) $('#helmet').animate([{opacity:0,transform:'scale(.82) rotate(-7deg)'},{opacity:1,transform:'scale(1) rotate(0deg)'}],{duration:490,easing:'cubic-bezier(.17,.73,.22,1)'})
 $('#helmet').src='assets/wall-'+src+'.webp'
 $('#helmet').alt=title+' helmet'
 $('#hName').textContent=title
 $('#hInfo').textContent=desc
 $$('.dots button').forEach((dot,i)=>dot.setAttribute('aria-current',i===index))
}
$$('.dots button').forEach((dot,i)=>dot.onclick=()=>showHelmet(i))
$('#next').onclick=()=>showHelmet(index+1)
$('#prev').onclick=()=>showHelmet(index-1)
$('#helmets').onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key))showHelmet(index+(e.key==='ArrowRight'?1:-1))
}
const drag=$('.helmetPhoto')
let start
drag.onpointerdown=e=>{drag.setPointerCapture(e.pointerId);start=e.clientX}
drag.onpointerup=e=>{if(Math.abs(e.clientX-start)>25)showHelmet(index+(start>e.clientX?1:-1))}
showHelmet(0)
$$('.sample').forEach((el,i)=>el.onclick=()=>{
 showHelmet(i)
 const box=$('.carousel').getBoundingClientRect()
 const top=scrollY+box.top+box.height/2-innerHeight*.44
 if(window.smoothSite) smoothSite.scrollTo(top)
 else window.scrollTo({top})
})
startMotion()
