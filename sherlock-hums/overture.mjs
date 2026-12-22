// One clock and one prop inventory live in the host tab. No roles exist
// until after the reveal. Clients only receive public timing and set data.
export const skins=[
 ['hat','rose','pipe','watch','pencil','lens','letter','knife'],
 ['hat','comb','apple','ticket','glass','bag','knife','watch'],
 ['hat','fan','cup','letter','rose','ticket','lens','bag']
]
export const exhibits={
 hat:['top hat','silk','felt'],rose:['rose','white','red'],pipe:['pipe','clay','briar'],
 watch:['watch','gold','silver'],pencil:['pencil','blunt','sharp'],lens:['magnifier','brass','silver'],
 letter:['letter','sealed','opened'],knife:['knife','bone-handled','wooden-handled'],
 comb:['comb','tortoiseshell','ivory'],apple:['apple','green','red'],ticket:['ticket','one-way','return'],
 glass:['spyglass','brass','silver'],bag:['handbag','leather','velvet'],fan:['fan','silk','paper'],
 cup:['teacup','chipped','painted']
}
export const beats={melody:2400,request:7200,wait:13000,cry:3800,reveal:5900,case:8100}
export const chosen=(room,id)=>skins[room.intro.skin].find(key=>room.props[key].wearer===id)
export const choosing=r=>r.intro&&!r.take&&r.intro.scare===null
export const clearItem=item=>Object.assign(item,{wearer:null,x:null,y:null,rev:item.rev+1})
const occupied=r=>r.players.filter(p=>!p.gone)
const roll=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n

export function dressSet(r,setting=-1){
 const last=r.intro?.skin
 delete r.intro
 if(!r.overture||r.format!=='murder')return
 if(setting<0)setting=last==null?roll(3):(last+1+roll(2))%3
 r.setting=setting
 for(const item of Object.values(r.props))clearItem(item)
 if(skins[setting])r.intro={skin:setting,start:null,scare:null}
}
export function startIntro(r,now){
 r.phase='welcome'
 r.current='welcome-'+now
 r.since=now
 r.intro.start=now+650
 r.hum=null
}
export function giveFreeObject(r,p){
 if(chosen(r,p.id))return
 const free=skins[r.intro.skin].filter(key=>!r.props[key].wearer)
 const item=r.props[free[roll(free.length)]]
 item.wearer=p.id
 item.rev++
}
export function advanceIntro(r,now,deal){
 const o=r.intro
 if(!o||r.take||o.start===null||r.paused||r.closed)return false
 if(o.scare!==null){
   if(now<o.scare+beats.case)return false
   deal(r,now)
   // Remove public wearers after the blackout. The deal holds the evidence.
   for(const item of Object.values(r.props))clearItem(item)
   return true
 }
 const age=now-o.start
 const guests=occupied(r)
 let dirty=false
 guests.filter(p=>p.bot).forEach((p,i)=>{
   if(age>=beats.request+450+i*550&&!chosen(r,p.id)){
     giveFreeObject(r,p)
     dirty=true
   }
 })
 if(age<beats.wait)return dirty
 if(guests.every(p=>chosen(r,p.id))){
   o.scare=now+420
   r.phase='scream'
 }else if(r.phase==='welcome')r.phase='objects'
 else return dirty
 r.since=now
 r.current=r.phase+'-'+now
 return true
}
