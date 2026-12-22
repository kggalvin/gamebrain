import {Procession,nest} from './nest.js?v=e1652c58446c'
import {dress,undress,scenery,photo} from './atelier.js?v=cr2'
import {sets,stories,common,rooms,roomIndex} from './scenes.mjs?v=cr2'
import {backdrop,table} from './salon.js?v=307e5605548a'
import {props,svg} from './room-objects.js'
import {skins,beats} from './overture.mjs'
import {OvertureScene} from './overture-scene.js?v=1'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function layer(grid,name,tag='div'){
 const el=document.createElement(tag)
 el.className=name;grid.append(el)
 return el
}
function place(el,x,y,w){
 el.style.left=(100*x)+'%';el.style.top=(100*y)+'%';el.style.width=(100*w)+'%'
}
function seats(n){
 const rows=n<=4?[n]:[Math.floor(n/2),Math.ceil(n/2)]
 return rows.flatMap((count,row)=>Array.from({length:count},(_,i)=>{
   const back=rows.length===2&&row===0
   const w=back?.215:rows.length===2?.235:[0,.394,.37,.3,.241][count]
   const gap=back?.207:rows.length===2?.225:Math.min(.39,.855/count)
   const x=.544+(i-(count-1)/2)*gap-(back?.055:0)
   const y=back?.46:.751+.29*(x-.5)**2
   return {x,y,w,back}
 }))
}
export class PropShelf{
 constructor(grid,screens,command,stage){
   Object.assign(this,{grid,screens,command,stage})
   this.items={}
 }
 display(s,layout){
   this.state=s;this.layout=layout
   for(const [key,el] of Object.entries(this.items)){
     if(!layout[key]){
       if(this.drag?.el===el)this.drag=null
       el.remove();delete this.items[key]
     }
   }
   for(const key in layout){
     if(!this.items[key]){
       const el=this.items[key]=layer(this.grid,'object','button')
       el.innerHTML=props[key].art;el.dataset.item=key;el.disabled=!!this.stage
       if(!this.stage)this.bind(key,el)
     }
     if(!s.props[key].wearer)this.items[key].style.removeProperty('z-index')
     this.position(key)
   }
 }
 clear(){
   for(const el of Object.values(this.items))el.remove()
   this.items={};this.drag=null
 }
 bind(key,el){
   const post=(action,data={},rev=this.state.props[key].rev)=>this.command('prop',{item:key,action,rev,...data})
   const toggle=()=>{
     const item=this.state.props[key]
     post(item.wearer?'return':'wear',{wearer:this.state.me})
   }
   el.onclick=e=>{if(e.detail===0)toggle()}
   el.onpointerdown=e=>{
     if(this.drag||!e.isPrimary||e.button!==0)return
     e.preventDefault()
     el.setPointerCapture(e.pointerId)
     this.drag={el,x:e.clientX,y:e.clientY,rev:this.state.props[key].rev,id:e.pointerId}
   }
   const pos=e=>{
     const box=this.grid.getBoundingClientRect()
     return {x:clamp((e.clientX-box.left)/box.width,.082,.918),y:clamp((e.clientY-box.top)/box.height,.084,.915)}
   }
   el.onpointermove=e=>{
     const d=this.drag
     if(!d||d.el!==el||d.id!==e.pointerId)return
     if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return
     d.moved=true
     const {x,y}=pos(e)
     el.classList.add('carried');place(el,x,y,props[key].width)
   }
   el.onpointerup=e=>{
     const d=this.drag
     if(!d||d.el!==el||d.id!==e.pointerId)return
     this.drag=null
     el.classList.remove('carried')
     if(d.rev!==this.state.props[key].rev)return this.position(key)
     if(!d.moved)return toggle()
     const {x,y}=pos(e)
     const q=this.state.players.find(q=>{
       if(q.id!==this.state.me&&!q.bot)return false
       const a=this.screens.get(q.id).seat
       return Math.abs(a.x-x)<a.w*.28&&Math.abs(a.y-a.w*.8-y)<a.w*.49
     })
     post(q?'wear':'drop',q?{wearer:q.id}:{x,y},d.rev).then(()=>this.position(key))
   }
   el.onlostpointercapture=el.onpointercancel=()=>{
     if(this.drag?.el===el){this.drag=null;el.classList.remove('carried');this.position(key)}
   }
   el.onkeydown=e=>{
     if(e.key==='Escape'){e.preventDefault();post('return');return}
     if(!e.key.startsWith('Arrow'))return
     e.preventDefault()
     const item=this.state.props[key]
     const x=(item.x??this.layout[key][0])+.03*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))
     const y=(item.y??this.layout[key][1])+.03*((e.key==='ArrowDown')-(e.key==='ArrowUp'))
     post('drop',{x:clamp(x,.082,.918),y:clamp(y,.085,.91)})
   }
 }
 position(key){
   const p=props[key],item=this.state.props[key],el=this.items[key]
   if(this.drag?.el===el)return
   const owner=this.screens.get(item.wearer)
   el.classList.toggle('worn',!!owner)
   const opening=this.state.intro
   const other=owner&&item.wearer!==this.state.me&&!this.state.players.find(p=>p.id===item.wearer)?.bot
   if(opening){
     el.disabled=!!(this.stage||other||this.state.paused||opening.scare!==null)
     el.setAttribute('aria-pressed',String(item.wearer===this.state.me))
   }else{
     el.disabled=!!this.stage
     el.removeAttribute('aria-pressed')
   }
   const label=p.name+(other?' · In use':owner?' · Return':opening?' · Take or drag':' · Wear or drag')
   el.title=label;el.setAttribute('aria-label',label)
   if(!owner){
     const width=opening&&key!=='hat'?Math.min(.123,p.width):p.width
     return place(el,item.x??this.layout[key][0],item.y??this.layout[key][1],width)
   }
   const {x,y,w,back}=owner.seat
   const left=owner.el.classList.contains('shoulder-left')
   const head=owner.head
   const dx=head?(owner.el.classList.contains('self')?1-head.x:head.x)-.5:
     owner.track?0:owner.el.classList.contains('has-partner')?(left?.07:-.07):0
   const cx=x+dx*w,cy=y+((head?.y??(owner.track?.02:.085))-1)*w*1.5625
   const size=w*(head?.width??(owner.track?.49:.37))
   const sign=left?-1:1
   el.classList.toggle('reverse',left)
   if(key==='hat')place(el,cx,Math.max(size*.31,cy+.025*size),size*1.47)
   if(key==='pipe')place(el,cx-sign*.34*size,cy+size*2.06,size*.93)
   if(key==='lens')place(el,cx+sign*.27*size,cy+size*1.48,size*.78)
   if(key==='glass')place(el,cx-sign*.49*size,cy+size*1.39,size*1.23)
   if(key==='comb')place(el,cx+.03*w,Math.max(.065,cy+size*.22),.83*size)
   if(key==='watch')place(el,cx,y-.47*w,w*.28)
   if(['microphone','baseball','gavel'].includes(key)){
     const width=w*(key==='gavel'?.46:key==='baseball'?.31:.29)
     const px=clamp(cx+(cx<.5?1:-1)*w*.28,width*.55,1-width*.55)
     place(el,px,y-.53*w,width)
   }
   if(key==='rose')place(el,cx+sign*w*.25,y-.44*w,w*.4)
   if(['letter','pencil','ticket','cup','apple','fan','bag'].includes(key)){
     const width=w*(key==='apple'?.37:key==='cup'?.46:.52)
     const px=clamp(cx-sign*w*.26,width*.51,1-width*.51)
     place(el,px,y-.48*w,width)
   }
   if(key==='knife')place(el,x-sign*w*.32,y-.22*w,w*.6)
   el.style.zIndex=back?'4':'8'
 }
}
function blocking(set,n){
 const marks={
  salon:[[74,73,25,0],[24,99,43,0],[43,59,19,-9],[75,103,18,4]],
  ship:[[30,53,27,-12],[73,94,39,-12],[16,96,24,-12],[85,48,20,-12]],
  lighthouse:[[22,104,45,14],[82,80,32,12],[48,66,23,-15],[54,105,21,-12]],
  customs:[[84,69,25,0],[44,97,40,0],[15,83,26,0],[60,50,18,0]],
  heath:[[20,83,32,26],[78,84,33,-25],[50,97,33,0],[50,32,18,180]],
  observatory:[[30,80,35,-17],[78,58,24,17],[68,100,26,12],[56,38,18,12]],
  news:[[19,90,32,0],[77,77,24,0],[43,84,28,0],[87,46,18,-5]]
 }
 const group=n>4?Array.from({length:n},(_,i)=>[12+25*(i%4),i<4?48-6*(i%2):96-5*(i%2),i<4?21:24,marks[set][i%4][3]%35]):marks[set]
 return group.slice(0,n).map(([x,y,w,roll])=>({x:x/100,y:y/100,w:w/100,roll,back:y<60}))
}
export class Parlour extends PropShelf{
 constructor(grid,screens,command,stage,inspect){
   super(grid,screens,command,stage)
   grid.classList.add('parlour')
   this.wall=layer(grid,'scenery')
   this.opening=new OvertureScene(grid)
   this.front=layer(grid,'oak')
   this.front.innerHTML=table()
   this.note=layer(grid,'letter','button')
   this.note.hidden=true
   this.note.disabled=!!stage
   this.note.title='Inspect the witness letter'
   this.note.setAttribute('aria-label',this.note.title)
   this.note.innerHTML=svg('0 0 144 76','<path d="M5 6H139V70H5Z"/><path d="M6 69 61 24H83L139 69M5 6 71 48 139 6Z"/><circle cx="72" cy="43" r="12" fill="#232320"/><text x="72" y="49" text-anchor="middle" font-family="Georgia" font-size="18" stroke="none">?</text>')
   this.note.onclick=inspect
 }
 update(s){
   this.state=s
   const scene=roomIndex(s)
   const set=stories[scene]?.set
   if(this.scene!==scene){
     this.procession?.close();this.procession=null
     for(const a of this.screens.values())undress(a)
     this.scene=scene
     this.wall.innerHTML=!set?backdrop(scene):set==='nest'?nest():''
     this.front.innerHTML=!set?table():scenery(set)
     if(set){
       this.grid.dataset.set=set
       this.grid.style.setProperty('--photo',photo(set))
     }else{delete this.grid.dataset.set;this.grid.style.removeProperty('--photo')}
   }
   this.grid.classList.toggle('overture',!!s.intro)
   this.opening.update(s)
   this.note.hidden=!s.show?.murder||!s.show.clue
   if(set==='nest'){
     this.procession??=new Procession(this.grid,this.screens,this.command,this.stage)
     this.procession.set(s)
     this.display(s,{})
     return
   }
   const layout=set?blocking(set,s.players.length):seats(s.players.length)
   for(const [i,q] of s.players.entries()){
     const a=this.screens.get(q.id)
     const {x,y,w,back}=a.seat=layout[i]
     place(a.el,x,y,w)
     a.el.classList.toggle('rear',back)
     const shift=()=>{for(const key in this.items)if(this.state.props[key].wearer===q.id)this.position(key)}
     if(set){
       const arr=sets[set].costumes
       dress(a,arr[i%arr.length],shift)
       a.el.style.setProperty("--roll",layout[i].roll+"deg")
     }else a.adjust=shift
   }
   if(s.intro){
     const {skin,scare}=s.intro
     if(scare!==null&&s.now-scare>=beats.cry)return this.display(s,{})
     const tray=skins[skin].map((key,i)=>[key,i===0?[.085,.192]:[.077+.141*(i-1),.875]])
     return this.display(s,Object.fromEntries(tray))
   }
   const places=Object.fromEntries(common.map(key=>[key,[props[key].x,props[key].y]]))
   const [a,b]=rooms[scene].slice(2)
   if(set)return this.display(s,{[a]:set==='news'?[.075,.68]:[.1,.9],[b]:set==='news'?[.92,.65]:[.91,.9]})
   places[a]=[.092,.866];places[b]=[.356,.878]
   this.display(s,places)
 }
 close(){
   this.procession?.close()
   delete this.grid.dataset.set;this.grid.style.removeProperty('--photo')
   this.opening.close()
   this.grid.classList.remove('parlour','overture')
   this.clear()
   for(const el of [this.wall,this.front,this.note])el.remove()
   for(const a of this.screens.values()){
     undress(a)
     a.el.classList.remove('rear')
     for(const prop of ['left','top','width'])a.el.style.removeProperty(prop)
   }
 }
}
