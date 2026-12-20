import {PropShelf} from './parlour.js?v=307e5605548a'
import {dress,undress,photo,scenery} from './atelier.js?v=307e5605548a'
import {filmProps,sets} from './scenes.mjs?v=307e5605548a'
// Static photographic cut-outs and hard cuts. No transitions between cues.
export class FilmStage{
 constructor(grid,screens,command,stage){
   this.props=new PropShelf(grid,screens,command,stage)
   this.grid=grid;this.screens=screens
   grid.classList.add('movie')
   this.frame=document.createElement('div')
   this.frame.className='surround';grid.append(this.frame)
   this.card=document.createElement('div')
   this.card.className='slate';grid.append(this.card)
 }
 update(s){
   const t=s.show||{title:'Cold Read',index:-1,set:'train',roles:s.players.map(q=>({id:q.id,name:q.name}))}
   if(this.grid.dataset.set!==t.set){
     this.grid.dataset.set=t.set
     this.grid.style.setProperty('--photo',photo(t.set))
     this.frame.innerHTML=scenery(t.set)
   }
   const setup=sets[t.set]
   const leads=t.leads||2
   this.grid.dataset.leads=leads
   this.card.textContent=t.finished?'End':t.title+'   /   '+(t.index<0?'Cast':(t.index+1)+' of '+t.count)
   const active=t.roles.findIndex(q=>q.id===t.actor)
   for(const [i,role] of t.roles.entries()){
     const a=this.screens.get(role.id)
     const slot=active>=leads?(i===active?0:i===0?active:i):i
     const principal=slot<leads
     const [x,w,y,roll]=principal?setup.lens[slot]:[8+84*(slot-leads+.5)/(t.roles.length-leads),14,31,0]
     a.el.style.setProperty('--place',x+'%')
     a.seat={x:x/100,w:w/100,y:y/100}
     a.el.style.width=w+'%';a.el.style.bottom=(100-y)+'%';a.el.style.setProperty('--roll',roll+'deg')
     a.el.style.zIndex=principal?String(3+Number(i===active)):'7'
     a.el.dataset.slot=slot
     const style=t.set==='mirror'&&principal?['sun','plumage','navy','thorns','bob','plume'][(Math.max(0,t.index)+slot)%6]:setup.costumes[slot]
     dress(a,style||'witness',()=>{for(const k in this.props.items)if(s.props?.[k]?.wearer===role.id)this.props.position(k)})
     a.el.querySelector('.caption').textContent=role.name
     a.el.classList.toggle('onCue',i===active)

   }
   if(s.props){
     const [a,b]=filmProps[t.set]
     this.props.display(s,{[a]:[.095,t.set==='news'?.71:.9],[b]:[.905,t.set==='news'?.71:.9]})
   }
 }
 close(){
   this.props.clear()
   this.frame.remove();this.grid.style.removeProperty('--photo')
   this.card.remove();this.grid.classList.remove('movie')
   delete this.grid.dataset.set;delete this.grid.dataset.leads
   for(const a of this.screens.values()){
     const {el}=a;undress(a)
     for(const k of ["width","bottom","z-index"])el.style.removeProperty(k)
     el.style.removeProperty('--place');delete el.dataset.slot;delete el.dataset.costume
     el.querySelector('.wardrobe')?.remove()
     el.classList.remove('onCue')
   }
 }
}
export function foley(choir,kind){
 if(!kind)return
 const group=choir._group('film',2.6,.23)
 if(!group)return
 const c=choir.ctx
 function strike(hz,delay,duration,volume,end=hz){
   const osc=c.createOscillator(),gain=c.createGain(),start=group.t+delay
   osc.frequency.setValueAtTime(hz,start)
   osc.frequency.exponentialRampToValueAtTime(end,start+duration)
   gain.gain.setValueAtTime(.0001,start)
   gain.gain.linearRampToValueAtTime(volume,start+.008)
   gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
   osc.connect(gain).connect(group.input);group.play(osc,delay,duration)
 }
 if(kind==='thunder')for(let i=0;i<16;i++)strike(74+i*7,i*.053,1.63,.055,27+i)
 if(kind==='tick')for(let i=0;i<5;i++)strike(i%2?1660:1250,i*.46,.06,.14,430)
 if(kind==='fog')for(const f of [83,123,166,207])strike(f,.18,2.35,.069,f*.98)
 if(kind==='dial')for(let i=0;i<5;i++)strike(1120-i*44,i*.155,.081,.064,570)
 if(kind==='bell')for(const ratio of [1,2.01,2.74,4.13])strike(339*ratio,0,2.5,.13/ratio)
 if(kind==='knock')for(const time of [0,.24,.65]){strike(155,time,.16,.21,60);strike(752,time,.07,.08,119)}
 if(kind==='rails'){
   for(let i=0;i<10;i++)strike(i%2?127:87,.18*i+(i%2?.05:0),.16,.15,48)
   for(const f of [293,349,392])strike(f,.55,1.8,.048,f*.91)
 }
}
