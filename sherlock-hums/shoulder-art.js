import {machine,discharge} from './mechanical.js?v=f5655ce48ba6'
import {follow,perch} from './shoulder-fit.mjs?v=3575b7ef4bb2'
import {Cutouts} from '../graphogram/cutout.js?v=995bac9b348a'
const etched=typeof document!=='undefined'&&document.documentElement.hasAttribute('data-wire')
// Six paper familiars. All coordinates are relative to the stage, including
// the flight between the video crop and the tiny meeting in the middle.
const ink='#171223',cream='#fff4cf',fire='#ff6349',mint='#71efda',gold='#ffd059',iris='#cca9ff'
const colors=[gold,mint,iris,fire,'#ffeb92','#ff99ce']
const path=(d,f=ink,s=ink,w=3)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const line=(d,c=ink,w=2.5)=>path(d,'none',c,w)
const dot=(x,y,r,f,s=ink,w=2.5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const twin=s=>s+`<g transform="translate(120 0) scale(-1 1)">${s}</g>`
const diamond=(x,y,size,c)=>`<g transform="translate(${x} ${y}) scale(${size/10})">${path('M0 -11Q2 -1 10 0Q2 2 0 11Q-2 1 -10 0Q-2 -1 0 -11Z',c,c,1)}</g>`
const eye=(x,y,r,shift=-1)=>dot(x,y,r,cream)+dot(x+shift,y+1,r*.58,ink,ink,.2)+dot(x+shift-r*.2,y-r*.28,r*.18,cream,cream,.4)

export function partnerPortrait(avatar){
 if(etched)return machine(avatar)
 const i=colors[avatar]?Number(avatar):0,body=colors[i]
 const wing=path('M34 48C19 46 9 30 4 34C0 40 9 51 16 55Q-4 54 14 66Q6 76 34 70Z',cream)
    +line('M11 43L29 57M18 59L26 64',ink,2)
 const legs=twin(path('M44 69L54 72Q55 85 49 90Q32 94 34 87L43 84Z',gold)+line('M38 87L44 87',ink,1.5))
 const bodies=[
    // Pip, a hot little sun in a pointed party hat.
    path('M48 25L52 7L63 17L81 9L75 28Z',fire)+dot(80,9,5,cream)
    +path('M60 17L75 28L95 23L91 43L102 56L90 67L87 83L68 79L55 88L41 78L22 80L28 64L16 49L31 41L28 22L47 27Z',body)
    +twin(line('M32 35L46 30'))+twin(dot(35,60,5,fire,fire,0)),
    // Echo, a drop of sound between two tuning coils.
    twin(line('M33 26Q17 20 23 9Q31 2 35 12Q35 19 28 15',mint,3))
    +path('M68 6C57 29 28 17 24 52C20 95 96 94 95 50Q94 36 74 25Q66 19 68 6Z',body)
    +twin(path('M31 36Q12 34 15 50Q15 67 31 62Z',gold))
    +twin(line('M21 44V55',ink,3))+line('M45 30Q62 17 76 30',ink,3),
    // Fig wears the stem of the fruit as a tied ribbon.
    path('M59 25Q37 17 33 4Q56 1 60 18Q64 3 88 7Q85 22 59 25Z',mint)
    +path('M60 14C45 15 46 26 32 34C2 54 30 85 60 84C100 85 113 49 87 34C80 30 74 16 60 14Z',body)
    +twin(line('M36 49L27 43M40 40L35 34',ink,3))+twin(dot(34,63,4,cream,cream,0)),
    // Dot, the red radio receiver.
    line('M41 27L33 8M77 29L84 8',cream,3)+dot(33,9,6,gold)+dot(84,9,6,gold)
    +path('M25 33Q26 21 41 20L81 20Q96 22 96 36L96 64Q95 81 82 81H40Q24 80 24 65Z',body)
    +twin(path('M25 44L17 48V61L25 66Z',mint))+twin(dot(32,69,3,gold,gold,0)),
    // Lux, a cut glass moth.
    twin(path('M46 39Q10 11 29 8Q41 8 53 23Z',mint))
    +path('M60 4L96 29L100 54L81 75L61 86L33 74L19 45L27 28Z',body)
    +twin(path('M28 28L40 34L60 5Z',fire))+path('M60 12L70 29L60 36L50 29Z',iris)
    +twin(path('M23 47L36 58L38 74Z',gold)),
    // Plum, a many-eyed courtier.
    path('M49 27Q36 18 37 7L50 14L58 4L70 15L82 8L77 27Z',gold)
    +path('M26 49Q16 25 35 21Q51 13 60 28Q74 12 90 22Q106 31 93 47Q109 70 82 76Q65 94 54 79Q32 89 27 70Q12 59 26 49Z',body)
    +path('M42 29Q60 7 78 29Q62 45 42 29Z',cream)+dot(60,28,5,ink)+diamond(60,26,2,cream)
 ]
 const eyes=[
    eye(60,47,18,-3)+line('M49 31L45 27 M60 28V23 M72 32L76 27'),
    eye(47,46,14,-3)+eye(76,47,11,-2),
    eye(48,50,12,2)+line('M66 51Q77 37 87 51',ink,4),
    path('M30 34Q56 28 90 35L89 55Q56 64 31 55Z',ink)+eye(46,45,12,2)+eye(74,45,12,2),
    eye(44,47,13,-2)+eye(76,47,13,-2)+twin(line('M28 34L45 40',ink,4)),
    eye(45,49,12,-1)+eye(76,49,12,-1)+twin(line('M34 42L29 37M39 38L36 34'))
 ]
 const mouth=path('M48 66Q58 63 71 66Q69 78 59 76Q51 76 48 66Z',ink,ink,2)
    +path('M52 72Q60 67 68 72Q62 78 52 72Z',fire,fire,.5)+line('M53 66L62 66',cream,2)
 return `<svg class="shoulderArt" aria-hidden="true" viewBox="0 0 120 96" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
  <g class="flit">${wing}</g><g transform="translate(120 0) scale(-1 1)"><g class="flit">${wing}</g></g>
  ${legs}${bodies[i]}<g class="glance">${eyes[i]}</g>
  <g data-mouth="smirk">${mouth}</g>
 </svg>`
}

const el=(tag,cls,parent)=>{
 const node=document.createElement(tag)
 node.className=cls;parent.append(node)
 return node
}
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches
// Only the last public reveal can call this. The artwork in the Agent
// close-up and the voice captions never contains a live effect.
function surprise(member,delay){
 const art=member.head.querySelector('.automaton .skull')
 if(!art?.animate)return
 art.insertAdjacentHTML('beforeend',discharge(member.avatar))
 const layer=art.lastElementChild
 const beam=art.querySelector('.discharge')
 const still=reduced()
 const effect=member.effect=beam.animate(still?[{opacity:1},{opacity:1}]:[
   {opacity:0,transform:'scale(.06,.42)'},
   {opacity:1,transform:'scale(1.18,1.04)',offset:.13},
   {opacity:1,transform:'scale(.97,.74)',offset:.45},
   {opacity:1,transform:'scale(1.09,1)',offset:.69},
   {opacity:0,transform:'scale(.12,.28)'}
 ],{delay:still?0:delay,duration:still?900:1240,easing:'ease-out'})
 effect.oncancel=effect.onfinish=()=>{
   layer.remove()
   if(member.effect===effect)member.effect=null
 }
}
const px=x=>x.toFixed(2)+'px'
function place(node,x,y,d){
 node.style.width=px(d)
 node.style.left=px(x-d/2)
 node.style.top=px(y-d/2)
}

// A parcel changes hands under an eye. The symbols are public decoration and
// deliberately never reflect a private offer, a claimed gift or a secret vote.
function huddleArt(){
 if(etched)return '<svg viewBox="0 0 120 120" aria-hidden="true" stroke="#181815" stroke-width="1.1" fill="none">'+
   '<circle cx="60" cy="60" r="51"/><circle cx="60" cy="60" r="48" stroke-dasharray="1 3"/>'+
   '<path d="M17 60Q59 16 103 60Q59 104 17 60ZM17 60Q59 24 103 60"/>'+
   '<circle cx="60" cy="60" r="17"/><circle cx="60" cy="60" r="13" stroke-width="4" stroke-dasharray=".7 1.3"/>'+
   '<circle cx="60" cy="60" r="7" fill="#181815"/><path d="M60 3V31M60 89V117M3 60H17M103 60H117"/></svg>'
 const rays=Array.from({length:32},(_,i)=>`<g transform="rotate(${i*11.25} 60 60)">${line('M60 6V'+(i%2?10:16),i%2?mint:gold,1.5)}</g>`).join('')
 return `<svg viewBox="0 0 120 120" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
  <g class="shRays">${rays}</g>
  ${path('M19 53Q62 2 101 53Q60 104 19 53Z',cream,ink,4)}
  <g class="shPeep">${dot(60,53,19,iris)+dot(60,53,12,ink)+diamond(56,49,6,cream)}</g>
  ${twin(diamond(15,28,5,cream))}
  <g class="parcel">${path('M42 74H78V101H42Z',fire)+path('M39 71H81V82H39Z',gold)+line('M60 72V101',cream,5)+path('M60 72Q34 65 43 59Q51 52 60 72Q68 52 78 59Q85 68 60 72Z',gold)}</g>
 </svg>`
}

export class ShoulderCast{
 members=new Map()
 constructor(choose){this.choose=choose}
 head(id){return this.members.get(id)?.head||null}
 add(p,screen,self){
   const tile=screen.el
   const spot=el('div','shoulderSpot',tile)
   const head=el(self?'button':'div','shoulderPartner',spot)
   const label=el('b','partnerName',head)
   label.textContent=p.name
   const image=el('span','shPortrait',head)
   image.innerHTML=partnerPortrait(p.avatar)
   head.dataset.name=p.name
   head.style.setProperty('--shColor',colors[p.avatar]||gold)
   head.style.setProperty('--shLag',(-p.avatar*.77)+'s')
   tile.classList.add('has-partner')
   const entry={head,tile,spot,self,screen,mirrorLeft:!!p.mirrorLeft,name:p.name,avatar:p.avatar}
   screen.onMatte=frame=>{
     const pose=follow(entry.pose,frame,performance.now())
     if(!pose&&!entry.pose)return
     entry.pose=pose
     if(entry.box)this.position(entry)
   }
   this.members.set(p.id,entry)
   if(self){
     head.type='button'
     head.title='Switch shoulders · Enter or left and right arrow keys'
     head.setAttribute('aria-label','Move '+p.name+' to the other shoulder')
     const switchSide=left=>{
       if(this.away)return
       entry.mirrorLeft=left
       this.layout()
       // Only the requested side goes through the host. Each viewer follows
       // the silhouette in their own video, without waiting for a room poll.
       const change=entry.pending=this.choose?.(left)
       change?.finally(()=>{if(entry.pending===change)entry.pending=null})
       if(!etched&&!reduced())image.animate([{rotate:'-12deg'},{rotate:'8deg'},{rotate:'0deg'}],{duration:480})
     }
     head.addEventListener('click',()=>switchSide(!entry.mirrorLeft))
     head.addEventListener('keydown',e=>{
       if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();switchSide(e.key==='ArrowLeft')}
     })
   }
   return entry
 }
 camera(screen){
   const m=this.members.get(screen.id)
   const track=screen.stream?.getVideoTracks()[0]
   if(!m||m.track===track)return
   m.track=track
   m.pose=null
   if(m.box)this.position(m)
   if(this.matted)return
   // Original, unmasked rooms only. Sample the already playing videos with
   // one shared segmenter, without changing what the call sends or displays.
   this.raw?.remove(screen.id)
   if(!track)return
   this.raw??=new Cutouts(null,(canvas,state)=>{
     const seat=this.members.get(canvas.dataset.id)?.screen
     seat?.onMatte?.(state==='active'?canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height):null)
   })
   const canvas=document.createElement('canvas')
   canvas.dataset.id=screen.id
   canvas.getContext('2d',{willReadFrequently:true})
   this.raw.bind(screen.id,screen.film,canvas)
 }
 remove(id){
   const entry=this.members.get(id)
   if(entry)entry.screen.onMatte=null
   this.raw?.remove(id)
   entry?.effect?.cancel()
   entry?.flight?.cancel()
   entry?.spot.remove();entry?.head.remove()
   entry?.tile.classList.remove('has-partner','shoulder-left')
   this.members.delete(id)
 }
 set(s,screens,grid){
   const cast=s.show?.shoulder&&s.show.partners
   if(!cast?.length){this.close();return}
   if(!this.grid){
     this.matted=!!s.props
     this.grid=grid
     this.stage=el('div','shoulderHuddle',grid)
     this.stage.innerHTML='<div class="huddleDisc"></div><div class="huddleEye">'+huddleArt()+'<b>AI HUDDLE</b></div>'
     this.stage.hidden=true
     this.disc=this.stage.firstChild;this.eye=this.stage.lastChild
     this.observer=new ResizeObserver(()=>this.layout())
     this.observer.observe(grid)
   }
   for(const [id,entry] of this.members)
     if(entry.name!==cast.find(p=>p.id===id)?.name||screens.get(id)?.el!==entry.tile)this.remove(id)
   for(const p of cast){
     const screen=screens.get(p.id)
     if(!screen)continue
     const entry=this.members.get(p.id)??this.add(p,screen,p.id===s.me)
     if(!entry.pending)entry.mirrorLeft=!!p.mirrorLeft
     this.camera(screen)
   }
   this.grid.classList.toggle('shPaused',!!s.paused)
   const away=!!s.show.away
   const moving=away!==this.away&&this.away!==undefined
   this.away=away
   this.layout(moving)
   if(!etched)return
   // Track the shared turn so polling, resizing and pausing cannot replay it.
   const last=s.show.bar===s.show.limit
   for(const m of this.members.values()){
     if(!m.effect)continue
     if(!last||!['unmask','finale'].includes(s.phase))m.effect.cancel()
     else if(m.effect.playState==='running'&&s.paused)m.effect.pause()
     else if(m.effect.playState==='paused'&&!s.paused)m.effect.play()
   }
   if(!s.paused&&last&&s.phase==='unmask'&&this.reveal!==s.turn){
     this.reveal=s.turn
     let index=0
     for(const m of this.members.values())surprise(m,320+index++*65)
   }
 }
 layout(moving=false){
   if(!this.grid||!this.members.size)return
   const grid=this.grid.getBoundingClientRect(),{width:w,height:h}=grid
   if(!w||!h)return
   const n=this.members.size
   const size=Math.min(144,w*.195,h*(n<=2?.65:n===3?.345:.318))*(etched?.86:1)
   const rx=Math.min(w*.311,Math.max(size*1.55,h*(n<=2?.36:.55)))
   const ry=n<=2?0:Math.min(h*.297,size*1.48)
   const eye=Math.min(n>=3?ry*1.13:size*1.04,rx*1.08,118)
   const stage=this.stage
   if(this.away||moving){
     stage.hidden=false
     stage.classList.toggle('is-away',this.away)
     place(this.eye,w/2,h/2,eye)
     this.disc.style.width=px(Math.min(w-3,rx*2+size*1.15))
     this.disc.style.height=px(Math.min(h-3,Math.max(ry*2+size*1.05,eye*1.45)))
     clearTimeout(this.retire)
     if(!this.away){
       this.retire=setTimeout(()=>{if(!this.away)stage.hidden=true},reduced()?0:1050)
     }
   }
   let i=0
   for(const m of this.members.values()){
     const {tile,head,spot}=m
     const rect=tile.getBoundingClientRect()
     m.box={w:tile.clientWidth,h:tile.clientHeight,dx:rect.left-grid.left+tile.clientLeft,dy:rect.top-grid.top+tile.clientTop}
     const [x,y,d]=this.position(m)
     spot.classList.toggle('vacant',this.away)
     head.classList.toggle('travelling',this.away)
     if(m.self)head.disabled=this.away
     const a=n===2?Math.PI*(1-i):2*Math.PI*i/n-Math.PI/2+(n%2===0?Math.PI/n:0)
     if(etched)head.classList.toggle('face-in',this.away?Math.cos(a)<0:m.left)
     const goal=this.away?[w/2+rx*Math.cos(a),h/2+ry*Math.sin(a),size]:
       [m.box.dx+x,m.box.dy+y,d]
     if(moving&&!reduced()&&head.animate)this.fly(m,goal,grid,i)
     else if(this.away){if(head.parentNode!==stage)stage.append(head);place(head,...goal)}
     else if(!m.flight)this.seat(m)
     i++
   }
 }
 position(m){
   const {w,h,dx,dy}=m.box
   const video=!!m.track
   // The player sees a mirror. Guests see the opposite side of the same body.
   const left=video&&!m.self ? !m.mirrorLeft : m.mirrorLeft
   if(left!==m.left){m.left=left;m.tile.classList.toggle('shoulder-left',left)}
   let d=etched?Math.min(117,w*.332,h*.375):Math.min(145,w*.405,h*.57)
   const offset=etched?Math.max(d*.495,video?w*.225:w*.57-h*.245):Math.max(d*.54,w*(video?.19:.20))
   let x=left?offset:w-offset
   let y=etched?h*(video?.81:.78)-d*.40:Math.min(h-d*.53,h*(video?.688:.635))
   if(m.pose){
     const v=m.screen.film,aspect=this.matted?1:(v.videoWidth/v.videoHeight||1)
     ;[x,y,d]=perch(m.pose,left,m.self,w,h,d,etched,aspect)
   }
   place(m.spot,x,y,d)
   if(m.flight&&!this.away)place(m.head,dx+x,dy+y,d)
   return [x,y,d]
 }
 seat(m){
   if(m.head.parentNode!==m.spot)m.spot.append(m.head)
   m.head.style.removeProperty('width')
   m.head.style.removeProperty('left')
   m.head.style.removeProperty('top')
 }
 fly(m,goal,grid,i){
   const {head}=m
   const from=head.getBoundingClientRect()
   const dx=from.left-grid.left+from.width/2-goal[0],dy=from.top-grid.top+from.height/2-goal[1]
   const scale=from.width/goal[2]||1
   m.flight?.cancel()
   this.stage.append(head)
   place(head,...goal)
   const frames=[{transform:`translate(${dx}px,${dy}px) scale(${scale})`}]
   if(!etched){
     const arc=Math.min(grid.height*.18,58)
     frames.push(
       {transform:`translate(${dx*.50}px,${dy*.50-arc}px) rotate(${dx<0?16:-16}deg) scale(1.1)`,offset:.43},
       {transform:'translate(0,2px) rotate(-5deg) scale(.95)',offset:.89})
   }
   frames.push({transform:'translate(0,0) rotate(0deg) scale(1)'})
   // A substitution splice. The prop vanishes before the new exposure.
   const flight=etched?head.animate([
     {...frames[0],opacity:1},{...frames[0],opacity:0,offset:.36},
     {transform:'translateY(-3px)',opacity:0,offset:.64},{transform:'translateY(0)',opacity:1}
   ],{duration:580,delay:i*48,easing:'steps(8,end)',fill:'backwards'}):head.animate(frames,{duration:720,delay:i*27,easing:'cubic-bezier(.35,0,.19,1)',fill:'backwards'})
   m.flight=flight
   flight.onfinish=()=>{
      if(m.flight!==flight)return
      m.flight=null
      if(!this.away)this.seat(m)
   }
 }
 close(){
   if(!this.grid)return
   this.observer.disconnect()
   this.raw?.close();this.raw=null
   this.grid.classList.remove('shPaused')
   clearTimeout(this.retire)
   for(const id of this.members.keys())this.remove(id)
   this.stage.remove()
   this.stage=this.grid=this.eye=this.disc=this.observer=null
   this.reveal=this.away=undefined
 }
}
