import {encounters,makeTrail,random} from './ant-trail.mjs?v=307e5605548a'
import {antBody} from './ant-body.js?v=307e5605548a'

export function nest(){
 return '<canvas class="soil" width="1800" height="1152" aria-hidden="true"></canvas>'
}

// A cut through the soil. Scratch the two banks along the actual route,
// so nowhere on the map suggests a turn an ant can't take.
function excavate(canvas,route,seed){
 const g=canvas.getContext('2d'),rand=random(seed)
 g.setTransform(canvas.width/1000,0,0,canvas.height/640,0,0)
 g.fillStyle='#352d24';g.fillRect(0,0,1000,640)
 const n=Math.ceil(route.length/1.25)
 const banks=new Path2D(),edges=[]
 for(const side of [-1,1]){
   const points=[]
   for(let i=0;i<n;i++){
     const {x,y,dx,dy}=route.at(i/n),u=(side+2)+i/n*2*Math.PI
     const w=53+4*Math.sin(9*u)+2*Math.sin(27*u)+Math.cos(42*u)+rand()*2
     const nx=-dy*side,ny=dx*side
     points.push({x:x+nx*w,y:y+ny*w,nx,ny})
   }
   banks.moveTo(points[0].x,points[0].y)
   for(const p of points)banks.lineTo(p.x,p.y)
   banks.closePath()
   edges.push(points)
 }
 const grade=g.createLinearGradient(0,0,400,700)
 grade.addColorStop(0,'#f2e6cb');grade.addColorStop(1,'#d2bb95')
 g.fillStyle=grade;g.fill(banks,'evenodd')
 g.lineWidth=.9;g.strokeStyle='#241b14';g.stroke(banks)
 g.lineWidth=.44
 for(const bank of edges){
   for(const shift of [-3,3,6,10]){
     g.beginPath()
     for(const [i,p] of bank.entries()){
       const d=shift+(rand()-.5)*1.42,x=p.x+p.nx*d,y=p.y+p.ny*d
       if(i&&rand()>.11)g.lineTo(x,y)
       else g.moveTo(x,y)
     }
     g.strokeStyle=shift>0?'#e4c89999':'#523e2a80';g.stroke()
   }
   g.beginPath()
   for(const {x,y,nx,ny} of bank){
     const d=rand()**2*14
     g.moveTo(x,y);g.lineTo(x-nx*d-ny*d*.38,y-ny*d+nx*d*.38)
   }
   g.strokeStyle='#53371c66';g.stroke()
 }
 // Fine, irregular grain unifies the bank and the floor of the gallery.
 for(let i=0;i<42000;i++){
   g.fillStyle=i%3?'#180d0430':'#ffe7be50'
   g.fillRect(rand()*1000,rand()*640,.25+rand()*1.1,.4+rand()*.6)
 }
}

export class Procession{
 constructor(grid,screens,command,stage){
   this.screens=screens
   this.art=new Map()
   this.soil=grid.querySelector('.soil')
   this.witness=grid.querySelector('.letter')
   this.motion=matchMedia('(prefers-reduced-motion: reduce)')
   if(stage)return
   const form=this.form=document.createElement('form')
   form.className='trailPost'
   form.innerHTML='<span class="earshot"></span><div><b>Next crossing</b><button type="button">Turn around ↶</button></div><div><input required maxlength="96" aria-label="Note to next ant" placeholder="Note to next ant…"><button>Carry</button></div><small></small><details><summary>Received</summary><p></p></details>'
   grid.parentElement.after(form)
   const field=form.querySelector('input')
   form.querySelector('button').onclick=()=>command('ant',{action:'turn'})
   form.onsubmit=async e=>{
     e.preventDefault()
     const line=field.value
     if(await command('ant',{action:'carry',line})&&field.value===line)field.value=''
   }
 }
 set(s){
   const since=performance.now()
   const seed=s.show?.trail?.[0]?.seed??(s.round||0)
   if(this.seed!==seed){
     this.seed=seed
     this.route=makeTrail(seed)
     excavate(this.soil,this.route,seed)
     this.witness.style.left=this.route.letter.x/10+'%'
     this.witness.style.top=this.route.letter.y/6.4+'%'
   }
   const box=s.show?.mine?.box
   if(this.form){
     this.form.hidden=!box
     if(box){
       const f=this.form,letters=box.mail.map(q=>q.from+' — '+q.line)
       f.querySelector('small').textContent=box.next?'Carrying “'+box.next+'”':box.sent?'Delivered to '+box.sent:s.show.ants?'':'Your ant swaps hints automatically.'
       f.querySelector('details').hidden=s.show.ants&&!letters.length
       f.querySelector('summary').textContent=letters[0]||'Waiting for another ant…'
       f.querySelector('p').textContent=letters.slice(1).join('\n')||'No earlier notes.'
       for(const el of f.querySelectorAll('button,input'))el.disabled=s.paused||s.show.finished
     }
   }
   cancelAnimationFrame(this.frame)
   const width=s.players.length>5?.113:.127
   const ants=s.show?.trail||s.players.map((_,i)=>({x:i/s.players.length,v:0,facing:i%2?-1:1}))
   for(const id of this.art.keys())if(!this.screens.has(id))this.art.delete(id)
   for(const [i,{id}] of s.players.entries()){
     const a=this.screens.get(id)
     if(!a)continue
     if(this.art.get(id)?.canvas.parentElement!==a.el){
       const item=antBody(i%8)
       this.art.set(id,item);a.el.prepend(item.canvas)
     }
     a.el.style.width=width*100+'%'
     a.el.classList.remove('rear')
     a.el.classList.toggle('carrying',s.me===id&&!!box?.next)
   }
   const moving=ants.some(a=>a.v)
   let drawn=-Infinity
   const move=now=>{
     if(moving&&!this.motion.matches)this.frame=requestAnimationFrame(move)
     if(now-drawn<22)return
     drawn=now
     const dt=now-since
     const walkers=encounters(this.route,ants,dt)
     walkers.forEach((w,i)=>{
       const id=s.players[i]?.id,a=this.screens.get(id)
       if(!a)return
       a.el.style.left=w.x/10+'%'
       a.el.style.top=w.y/6.4+'%'
       const crowded=walkers.some(b=>b.y>w.y&&b.y-w.y<122&&Math.abs(b.x-w.x)<83)
       a.el.classList.toggle('label-above',w.y>562||crowded&&w.y>88)
       a.el.classList.toggle('contact',s.now+dt-ants[i].last<1100)
       a.seat={x:w.x/1000,y:w.y/640+width*.8,w:width}
       this.art.get(id).draw(w)
     })
   }
   move(since)
 }
 close(){
   cancelAnimationFrame(this.frame);this.form?.remove()
   this.witness.style.removeProperty('left');this.witness.style.removeProperty('top')
   for(const item of this.art.values())item.canvas.remove()
   this.art.clear()
   for(const a of this.screens.values())a.el.classList.remove('contact','carrying','label-above')
 }
}

// Unmounted specimens above the title use the same anatomy as the moving ants.
if(document.documentElement.hasAttribute('data-ants')){
 const plate=document.createElement('div')
 plate.className='specimens'
 plate.setAttribute('aria-hidden','true')
 for(const [i,angle] of [[0,-.16],[3,.2],[5,-.26]]){
   const specimen=antBody(i)
   specimen.draw({angle,neck:angle,back:angle+.055,stride:i+.35,attention:0})
   plate.append(specimen.canvas)
 }
 document.getElementById('showname').before(plate)
}
