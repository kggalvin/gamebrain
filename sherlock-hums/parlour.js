import {Procession,nest} from './nest.js?v=e1652c58446c'
import {dress,undress,scenery,photo} from './atelier.js?v=cr2'
import {sets,stories,common,rooms,roomIndex} from './scenes.mjs?v=cr2'
import {backdrop,table} from './salon.js?v=307e5605548a'
const ink='#181815',paper='#fffef6'
const svg=(view,body)=>'<svg viewBox="'+view+'" aria-hidden="true" fill="'+paper+'" stroke="'+ink+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>'
const props={
 microphone:{name:'Broadcast microphone',width:.109,art:svg('0 0 100 164',
  '<path fill="#212a29" d="M43 100H57V142Q80 144 88 155V161H12V155Q21 144 43 142Z"/>'+
  '<path d="M47 115V143M23 153Q46 144 72 152" fill="none" stroke="#cfb794"/>'+
  '<path fill="#bca785" d="M5 55H14V87C14 120 86 120 86 87V55H95V87C95 131 5 131 5 87Z"/>'+
  '<rect x="17" y="3" width="66" height="100" rx="30" fill="#e4d5af"/><rect x="23" y="9" width="54" height="88" rx="24" fill="#182622"/>'+
  '<path d="M28 25H72M24 32H76M24 39H76M24 46H76M24 53H76M24 60H76M24 67H76M24 74H76M27 81H73" stroke="#e4d5af" stroke-width="3"/>'+
  '<path d="M47 7H53V96H47Z" fill="#cab894"/><rect x="12" y="40" width="76" height="27" fill="#a42f18"/>'+
  '<text x="50" y="60" text-anchor="middle" stroke="none" font-family="Georgia,serif" font-weight="bold" font-size="19" letter-spacing="3">AM</text><circle cx="9" cy="75" r="6"/><circle cx="91" cy="75" r="6"/>')},
 baseball:{name:'Baseball',width:.091,art:svg('0 0 100 100',
  '<circle cx="50" cy="50" r="47" fill="#f8efd2"/><path d="M94 34A46 46 0 0 1 13 76Q75 106 94 34" fill="#d1b98e" stroke="none"/>'+
  '<g transform="rotate(-34 50 50)" stroke="#a62e18" fill="none"><path d="M27 10Q54 50 27 90M73 10Q46 50 73 90"/>'+
  Array.from({length:11},(_,i)=>{
    const t=i/10,x=27+54*t*(1-t),y=11+78*t,d=3.5-7*t
    return `<path d="M${x-4} ${y+d}l8 ${-2*d}m${92-2*x} 0l8 ${2*d}"/>`
  }).join('')+'</g>')},
 gavel:{name:'Council gavel',width:.153,art:svg('0 0 158 128',
  '<g transform="rotate(31 57 46)"><path d="M47 41H92L100 37H157Q165 46 157 55H100L92 51H47Z" fill="#562e20"/><path d="M107 41H156" stroke="#cca671"/>'+
  '<path fill="#4b2d25" d="M28 5H86V19H82V73H86V87H28V73H32V19H28Z"/><path d="M27 16H87V22H27ZM27 70H87V76H27Z" fill="#886753"/>'+
  '<path d="M32 32H82V60H32Z" fill="#daa759"/><path stroke="#f2cd90" d="M40 7V14M40 24V68M40 78V85M46 35V57" stroke-width="3"/></g>')},
 bag:{name:'Black leather handbag',width:.138,art:svg('0 0 160 123',
 '<path d="M51 46C43 -7 117 -7 109 46" fill="none" stroke-width="9"/><path d="M51 45C45 -6 116 -5 109 45" fill="none" stroke="white"/>'+
 '<path d="M26 37H134L155 91L146 115H14L5 91Z" fill="#222"/><path d="M9 91Q80 126 151 91M21 67H139L86 84H74Z" fill="none" stroke="white" stroke-width="1.3"/>'+
 '<rect x="22" y="37" width="116" height="7" rx="3"/><rect x="70" y="73" width="20" height="13" rx="3"/><circle cx="74" cy="32" r="5"/><circle cx="86" cy="32" r="5"/><circle cx="80" cy="79" r="2" fill="#111"/>')},
 rose:{name:'Rose',width:.116,art:svg('0 0 110 80',
 '<path d="M7 74Q50 48 76 32" fill="none" stroke-width="4"/><path d="M22 65Q22 32 43 32Q46 49 22 65ZM42 54Q59 39 84 60Q64 68 42 54Z" fill="#74736c"/><path d="M56 19Q52 4 72 6Q84 -2 91 9Q111 11 102 28Q100 48 85 41Q70 56 63 38Q42 35 56 19Z" fill="#35342e"/><path stroke="#eee" fill="none" d="M60 15Q69 8 87 24Q77 39 70 26Q65 14 91 11M59 19Q54 38 88 38Q102 27 95 18M29 54L39 38M52 55L75 60"/>')},
 watch:{name:'Pocket watch',width:.086,art:svg('0 0 80 85',
 '<circle cx="40" cy="10" r="8"/><path d="M33 13H47V23H33Z" fill="#292820"/><circle cx="40" cy="49" r="34" fill="#55544e"/><circle cx="40" cy="49" r="29"/><circle cx="40" cy="49" r="24" fill="none" stroke-width="4" stroke-dasharray="1.3 11.26"/><path d="M40 29V49L55 54" stroke-width="3"/><circle cx="40" cy="49" r="3" fill="#12120f"/>')},
 comb:{name:'Tortoiseshell comb',width:.122,art:svg('0 0 112 65',
 '<path d="M5 12Q55 -5 107 12V25H5Z" fill="#33322e"/>'+Array.from({length:20},(_,i)=>'<path d="M'+(6+i*5)+' 24l2 36 2-36Z" fill="#464640"/>').join('')+'<path d="M12 16Q55 1 97 16" stroke="#fff" fill="none"/>')},
 ticket:{name:'Rail ticket',width:.129,art:svg('0 0 128 76',
 '<path d="M4 4H124V26Q106 38 124 48V72H4V48Q22 36 4 26Z" fill="#e7e2d5"/><path d="M21 12H109V64H21Z" fill="none"/><path d="M24 20H86M24 55H86M95 12V64" stroke-dasharray="3 3"/><text x="27" y="44" font-family="serif" font-size="18" fill="#25231e" stroke="none">ONE WAY</text><circle cx="100" cy="43" r="5" fill="#171714"/>')},
 pencil:{name:'Pencil',width:.142,art:svg('0 0 155 44',
 '<path d="M3 39L23 26 145 4 150 18 26 39Z" fill="#94948f"/><path d="M3 39L23 26 26 39Z"/><path d="M3 39L13 34 14 39Z" fill="#171714"/><path d="M26 32L132 12M130 7L135 20M135 6L140 19" fill="none"/>')},
 glass:{name:'Spyglass',width:.148,art:svg('0 0 150 70',
 '<path d="M8 9L135 26V43L8 62Z" fill="#33312c"/><path d="M22 21L128 31" stroke="#fff" stroke-width="3"/><path d="M6 5H18V65H6ZM51 13H60V58H51ZM93 19H100V51H93ZM132 20H145V49H132Z" fill="#aba99f"/><ellipse cx="7" cy="35" rx="6" ry="30" fill="#5e605c"/>')},
 apple:{name:'Apple',width:.086,art:svg('0 0 90 99',
 '<path d="M44 34Q51 9 36 4M46 21Q55 2 79 9Q61 30 46 21" fill="#67675f" stroke-width="4"/><path d="M45 29Q5 12 5 49Q8 91 29 95L45 91 59 95Q80 98 85 53Q87 14 45 29Z" fill="#3a3832"/><path d="M17 57Q12 35 29 35M32 84Q58 88 73 64" fill="none" stroke="#f5f4e9" stroke-width="3"/>')},
 cup:{name:'Cracked teacup',width:.117,art:svg('0 0 110 80',
 '<path d="M70 24C112 4 119 56 74 54L77 46C106 47 104 17 75 31Z"/><ellipse cx="48" cy="68" rx="44" ry="8" fill="#999993"/><path d="M9 18Q11 66 40 66H57Q82 64 86 18Z"/><ellipse cx="47" cy="18" rx="39" ry="10" fill="#aba9a0"/><ellipse cx="47" cy="20" rx="31" ry="6" fill="#26251e"/><path d="M61 29L51 39 58 41 48 57M18 46Q43 57 78 45" fill="none"/>')},
 fan:{name:'Folding fan',width:.128,art:svg('0 0 130 90',
 '<path d="M65 84L3 35Q65 -23 127 35Z" fill="#d8d5c7"/>'+Array.from({length:12},(_,i)=>'<path transform="rotate('+(i*9-49.5)+' 65 84)" d="M65 84L62 7H68Z" fill="#252522"/>').join('')+'<circle cx="65" cy="84" r="4"/>')},
 letter:{name:'Confession',width:.105,art:svg('0 0 115 93',
 '<path d="M9 4H103L107 86 54 83 48 89 6 87Z"/><path d="M21 17H65M21 25H91M21 33H84M21 41H94M21 49H64M21 57H89M21 65H53" stroke-width="1.4"/><circle cx="86" cy="70" r="14" fill="#22211e"/><circle cx="86" cy="70" r="10" stroke="#fff" fill="none"/>')},

 hat:{name:'Top hat',x:.085,y:.192,width:.145,art:svg('0 0 140 99',
  '<path fill="#181815" d="M6 68Q70 84 134 64Q140 83 79 91Q13 92 6 68Z"/><path fill="#292925" d="M30 13Q67 22 111 10L104 76Q68 89 37 78Z"/><ellipse cx="70" cy="12" rx="41" ry="7" fill="#46463f"/><path fill="#aaa99f" d="M36 60Q71 68 106 57L105 70Q69 79 37 72Z"/><path d="M42 23 47 57M50 26 52 57M12 72Q73 92 130 68" stroke="#f1f0e8" fill="none" stroke-width="1.3"/><path d="M93 61 102 58 102 67 94 69Z"/>')},
 pipe:{name:'Pipe',x:.231,y:.869,width:.135,art:svg('0 0 130 74',
  '<path d="M9 20Q39 34 55 20Q49 49 56 51Q68 51 77 34Q90 12 122 13L122 20Q94 20 88 40Q69 73 34 68Q10 65 9 20Z" fill="#272724"/><ellipse cx="32" cy="20" rx="24" ry="8" fill="#bbb9ac"/><ellipse cx="32" cy="20" rx="18" ry="4" fill="#181815"/><path d="M17 33Q17 55 29 57M44 61Q62 63 73 48M91 27Q103 16 117 16" fill="none" stroke="#faf9ee"/><path d="M69 45 80 52 85 45 75 39Z"/>')},
 lens:{name:'Magnifier',x:.663,y:.868,width:.103,art:svg('0 0 100 110',
  '<path d="M57 58 69 51 94 100Q91 108 82 105Z" fill="#252522"/><path d="M56 63 70 54 75 64 61 73Z"/><circle cx="38" cy="36" r="32" fill="#fff" fill-opacity=".38" stroke-width="7"/><circle cx="38" cy="36" r="32" fill="none" stroke-width="2" stroke="#eee"/><path d="M18 35Q23 13 43 15" fill="none" stroke="white" stroke-width="4"/>')},
 knife:{name:'Stage knife',x:.844,y:.87,width:.176,art:svg('0 0 170 48',
  '<path d="M4 33 105 12 109 36Q33 52 4 33Z"/><path d="M4 33Q43 43 108 30L109 36Q34 52 4 33Z" fill="#9c9b94"/><path d="M104 14 151 5Q168 3 165 17L161 23 111 31Z" fill="#292925"/><path d="M100 7 105 6 113 39 107 40Z"/><circle cx="121" cy="20" r="3"/><circle cx="149" cy="14" r="3"/>')}
}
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
   const label=p.name+(owner?' · Return':' · Wear or drag')
   el.title=label;el.setAttribute('aria-label',label)
   if(!owner)return place(el,item.x??this.layout[key][0],item.y??this.layout[key][1],p.width)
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
   const places=Object.fromEntries(common.map(key=>[key,[props[key].x,props[key].y]]))
   const [a,b]=rooms[scene].slice(2)
   if(set)return this.display(s,{[a]:set==='news'?[.075,.68]:[.1,.9],[b]:set==='news'?[.92,.65]:[.91,.9]})
   places[a]=[.092,.866];places[b]=[.356,.878]
   this.display(s,places)
 }
 close(){
   this.procession?.close()
   delete this.grid.dataset.set;this.grid.style.removeProperty('--photo')
   this.grid.classList.remove('parlour')
   this.clear()
   for(const el of [this.wall,this.front,this.note])el.remove()
   for(const a of this.screens.values()){
     undress(a)
     a.el.classList.remove('rear')
     for(const prop of ['left','top','width'])a.el.style.removeProperty(prop)
   }
 }
}
