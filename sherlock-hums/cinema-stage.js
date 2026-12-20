import {PropShelf} from './parlour.js?v=cr2'
import {dress,undress,photo,scenery} from './atelier.js?v=cr3'
import {filmProps,sets} from './scenes.mjs?v=cr2'
import {comedySets} from './comedy-sets.js?v=cr2'
const newsLens=[[28,48,87,0],[72,48,87,0]]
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
     if(t.set==='news'){
       this.grid.style.removeProperty('--photo')
       this.frame.innerHTML='<div class="broadcastBug"><b></b><time></time></div><div class="broadcastLine"><strong></strong><span></span></div>'
     }else{
       this.grid.style.setProperty('--photo',photo(t.set))
       this.frame.innerHTML=comedySets[t.set]?.()||scenery(t.set)
     }
   }
   if(t.set==='news'){
     const bug=this.frame.querySelector('.broadcastBug')
     const strap=this.frame.querySelector('.broadcastLine')
     const lead=t.roles.find(q=>q.id===t.actor)
     bug.querySelector('b').textContent=t.finished?'OFF AIR':t.index<0||!t.edition?'REHEARSAL':'ON AIR'
     bug.querySelector('time').textContent=new Date().toISOString().slice(11,16)+' UTC'
     const weather=lead===t.roles[1]&&t.index===2, desk=lead===t.roles[0]||lead===t.roles[1]
     strap.querySelector('strong').textContent=weather?'WEATHER':lead&&!desk?'REPORT':'NEWS'
     strap.querySelector('span').textContent=t.finished?'End of bulletin':weather?(t.edition?.weather?.line||'The local forecast'):
       (desk&&t.index===1?t.edition?.custom||t.edition?.headline?.title:null)||t.title
   }
   const setup=sets[t.set]
   const lens=t.set==='news'?newsLens:setup.lens
   const leads=t.leads||2
   this.grid.dataset.leads=leads
   this.card.textContent=t.finished?'End':t.title+'   /   '+(t.index<0?'Cast':(t.index+1)+' of '+t.count)
   const active=t.roles.findIndex(q=>q.id===t.actor)
   // Default to the desk. A third reader gets a cutaway on their own line.
   const pin=t.roles.findIndex(q=>q.id===t.window)
   const inset=t.set!=='news'?-1:pin>=0?pin:active>=leads?active:-1
   for(const [i,role] of t.roles.entries()){
     const a=this.screens.get(role.id)
     const slot=inset<0&&active>=leads?(i===active?0:i===0?active:i):i
     const principal=slot<leads
     const back=comedySets[t.set]?[11,25]:[14,31]
     const window=i===inset
     a.el.classList.toggle('inset',window)
     const [x,w,y,roll]=window?[81,29,69,0]:
       inset>=0&&principal?(inset<leads?[33,48,87,0]:[19+i*32,38,87,0]):
       principal?lens[slot]:[8+84*(slot-leads+.5)/(t.roles.length-leads),...back,0]
     a.el.style.setProperty('--place',x+'%')
     a.seat={x:x/100,w:w/100,y:y/100}
     a.el.style.width=w+'%';a.el.style.bottom=(100-y)+'%'
     a.el.style.zIndex=window?'8':principal?String(3+Number(i===active)):'7'
     a.el.dataset.slot=slot
     const style=t.set==='mirror'&&principal?['sun','plumage','navy','thorns','bob','plume'][(Math.max(0,t.index)+slot)%6]:setup.costumes[slot]
     const hair=t.hair?.[role.id]
     if(t.set==='news'&&!hair)undress(a)
     else dress(a,t.set==='news'?'news':style||'witness',()=>{
       for(const k in this.props.items)if(s.props?.[k]?.wearer===role.id)this.props.position(k)
     },hair)
     a.el.style.setProperty('--roll',roll+'deg')
     a.el.querySelector('.caption').textContent=role.name
     a.el.classList.toggle('onCue',i===active)

   }
   if(!s.props||!filmProps[t.set].length)this.props.display(s,{})
   else{
     const [a,b]=filmProps[t.set]
     const [left,right]=setup.marks||[[.095,.9],[.905,.9]]
     this.props.display(s,{[a]:left,[b]:right})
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
     el.classList.remove('onCue','inset')
   }
 }
}
export function foley(choir,kind){
 if(!kind)return
 const group=choir._group('film',2.6,.23)
 if(!group)return
 const c=choir.ctx
 function strike(hz,delay,duration,volume,end=hz,hold=0){
   const osc=c.createOscillator(),gain=c.createGain(),start=group.t+delay
   osc.frequency.setValueAtTime(hz,start)
   osc.frequency.exponentialRampToValueAtTime(end,start+duration)
   gain.gain.setValueAtTime(.0001,start)
   gain.gain.linearRampToValueAtTime(volume,start+.008)
   if(hold)gain.gain.setValueAtTime(volume,start+hold)
   gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
   osc.connect(gain).connect(group.input);group.play(osc,delay,duration)
 }
 if(kind==='crack'){
   // Dry contact, hollow wood, then three organ drawbars on a major sixth chord.
   strike(3800,0,.041,.18,1570);strike(1630,.002,.087,.17,591);strike(495,.004,.19,.23,301)
   for(const f of [196,294,392,494,659]){
     strike(f,.24,.49,.048,f,.4)
     strike(2*f,.24,.47,.025,2*f,.39)
     strike(3*f,.24,.44,.012,3*f,.36)
   }
 }
 if(kind==='piano'){
   // A descending sweep across the keys, ending on three neighboring bass strings.
   for(const [i,f] of [988,784,659,523,392,330,262,196,147,110,116.5,123.5].entries()){
     const delay=Math.min(i*.053,.48),low=i>=9
     strike(f,delay,low?1.36:.43,low?.105:.091)
     strike(f*2.006,delay,low?.59:.21,.042)
     strike(f*4.047,delay,.11,.032)
   }
 }
 if(kind==='gavel'){
   strike(2680,0,.038,.19,1790);strike(867,.001,.12,.19,739)
   strike(288,.003,.25,.26,207);strike(114,.005,.32,.16,95)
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
