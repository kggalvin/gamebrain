import {Mesh} from '../mesh.js?v=f5655ce48ba6'
const iceServers=[{urls:'stun:stun.l.google.com:19302'}]
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(3)),i=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[i%24]).join('')
const validId=id=>typeof id==='string'&&/^\d{1,10}-\d{1,10}$/.test(id)
const send=(c,msg)=>{
 if(!c?.open||((msg.type==='input'||msg.type==='frame'&&!msg.reliable)&&c.dataChannel?.bufferedAmount>30000))return
 try{c.send(JSON.stringify(msg))}catch{c.close()}
}
export class Room{
 constructor(ui,label='little-anatomy-v1',{capacity=5,receiveLimit=170}={}){
   this.label=label
   this.ui=ui
   this.capacity=capacity
   this.receiveLimit=receiveLimit
   this.id=crypto.getRandomValues(new Uint32Array(2)).join('-')
   this.ids=[this.id];this.host=true;this.links=new Map()
   this.mesh=new Mesh({selfId:this.id,iceServers,onLocal:ui.media,onStream:ui.stream,
     send:(to,data)=>this.emit('signal',data,to)})
 }
 emit(type,data,to,reliable=false){
   const msg={type,data,to,from:this.id}
   if(reliable)msg.reliable=true
   if(!this.host)send(this.link,msg)
   else if(type==='frame'&&to!==undefined)send(this.links.get(to),msg)
   else this.distribute(msg)
 }
 distribute(msg){
   if(msg.type==='signal'){
     if(msg.to===this.id)this.mesh.signal(msg.from,msg.data)
     else send(this.links.get(msg.to),msg)
   }else{
     for(const [id,c] of this.links)if(id!==msg.from)send(c,msg)
   }
 }
 roster(){
   this.ids=[this.id,...this.links.keys()]
   this.emit('roster',this.ids)
   this.arrange()
 }
 arrange(){
   this.mesh.sync(this.ids.filter(i=>i!==this.id))
   this.ui.roster(this.ids)
 }
 async open(code){
   if(this.peer||this.opening)return
   this.opening=true;this.code=code||makeCode()
   this.host=!code
   this.ui.status(code?'Calling…':'Opening…')
   this.timer=setTimeout(()=>this.close('Could not reach room.'),30000)
   try{
     const {Peer}=await import('../peer.js?v=995bac9b348a')
     if(this.closed)return
     const label=this.label
     const target=label+'-'+this.code,options={secure:true,debug:0,config:{iceServers}}
     const peer=this.peer=code?new Peer(options):new Peer(target,options)
     peer.on('call',call=>call.close())
     peer.on('error',e=>{
       if(this.closed)return
       if(this.ids.length<2)this.close(e.type==='unavailable-id'?'Code taken. Try again.':'Room unavailable.')
       else this.ui.status('Invitation service interrupted.')
     })
     peer.on('open',()=>{
       if(this.closed)return
       if(code)this.listen(this.link=peer.connect(target,{label,reliable:true,serialization:'binary'}))
       else {clearTimeout(this.timer);this.ui.ready(this.code)}
     })
     peer.on('connection',c=>{
       if(!this.host||c.label!==label||this.closed||this.ids.length>=this.capacity){c.close();return}
       this.listen(c)
     })
   }catch{this.close('Invite unavailable. Solo still works.')}
 }
 listen(c){
   let member,rate=0,start=Date.now()
   const timeout=setTimeout(()=>{if(!member)c.close()},28000)
   c.on('open',()=>{
     if(!this.host){
       this.ui.status('Waiting for admission…')
       send(c,{type:'join',data:this.id})
     }
   })
   c.on('data',raw=>{
     if(this.closed||!c.open)return
     if(Date.now()-start>1000){start=Date.now();rate=0}
     if(typeof raw!=='string'||raw.length>50000||++rate>(this.host?170:this.receiveLimit))return
     let m
     try{m=JSON.parse(raw)}catch{return}
     if(!m||typeof m!=='object')return
     if(!this.host&&m.type==='roster'){
       if(!Array.isArray(m.data)||m.data.length>this.capacity||!m.data.includes(this.id)||
          m.data[0]===this.id||new Set(m.data).size!==m.data.length||!m.data.every(validId))return
       clearTimeout(timeout);clearTimeout(this.timer)
       this.ids=m.data;member=this.ids[0]
       this.ui.ready(this.code);this.arrange()
       return
     }
     if(!member){
       if(!this.host||m.type!=='join'||!validId(m.data)||this.ids.includes(m.data)||this.ids.length>=this.capacity)return c.close()
       if(!this.ui.admit()||!c.open)return c.close()
       member=m.data;clearTimeout(timeout)
       this.links.set(member,c);this.roster()
       return
     }
     if(this.host){
       if(!['input','action','signal'].includes(m.type))return
       if(m.type==='input'&&this.ui.allowInput&&!this.ui.allowInput(m.data,member))return
       m={type:m.type,from:member,to:m.type==='signal'?m.to:undefined,data:m.data}
       if(m.type!=='action')this.distribute(m)
     }else if(!this.ids.includes(m.from))return
     if(m.type==='signal'){
       if(!this.host&&m.to===this.id)this.mesh.signal(m.from,m.data)
     }else if(m.type==='input'||(this.host?m.type==='action':m.type==='frame'&&m.from===member))this.ui.receive(m.type,m.data,m.from)
   })
   const lost=()=>{
     clearTimeout(timeout)
     if(this.closed)return
     if(!this.host)this.close('Room closed.')
     else if(member&&this.links.delete(member))this.roster()
   }
   c.on('error',lost);c.on('close',lost)
 }
 close(reason){
   if(this.closed)return
   this.closed=true;clearTimeout(this.timer)
   this.mesh.close();this.peer?.destroy()
   if(reason)this.ui.end(reason)
 }
}
