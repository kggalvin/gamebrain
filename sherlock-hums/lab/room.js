import {Mesh} from '../mesh.js?v=inputs1'
const iceServers=[{urls:'stun:stun.l.google.com:19302'}]
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(3)),i=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[i%24]).join('')
const validId=id=>typeof id==='string'&&/^\d{1,10}-\d{1,10}$/.test(id)
const send=(c,msg)=>{
 if(!c?.open||((msg.type==='input'||msg.type==='frame'&&!msg.reliable)&&c.dataChannel?.bufferedAmount>30000))return
 try{c.send(JSON.stringify(msg))}catch{c.close()}
}
export class Room{
 constructor(ui,label='little-anatomy-v1',{capacity=5,receiveLimit=170,icePerPeer=0}={}){
   this.label=label
   this.ui=ui
   this.capacity=capacity
   this.receiveLimit=receiveLimit
   this.icePerPeer=icePerPeer
   this.id=crypto.getRandomValues(new Uint32Array(2)).join('-')
   this.ids=[this.id];this.host=true;this.links=new Map()
   this.pending=new Map()
   this.mesh=this.createMesh()
 }
 createMesh(){
   return new Mesh({selfId:this.id,iceServers,onLocal:this.ui.media,onStream:this.ui.stream,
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
   let member,request,rate=0,packets=0,start=Date.now()
   const candidates=new Map()
   const clearRequest=()=>{
     clearTimeout(timeout)
     if(!request)return
     const id=request
     request=undefined
     this.pending.delete(id)
     this.ui.dismiss?.(id)
   }
   const cancel=()=>{clearRequest();c.close()}
   const timeout=setTimeout(cancel,28000)
   // Existing rooms confirm synchronously. A host with an in-page dialog
   // can keep playing while it waits for a decision. A pending connection
   // has no roster, relay rights or media, even if it sends more packets.
   const decide=approved=>{
     if(!request)return
     const id=request
     this.pending.delete(id)
     request=undefined
     clearTimeout(timeout)
     if(approved!==true||this.closed||!c.open||this.ids.includes(id)||this.ids.length>=this.capacity)return c.close()
     member=id
     this.links.set(member,c);this.roster()
     if(this.ids.length>=this.capacity)for(const reject of this.pending.values())reject()
   }
   c.on('open',()=>{
     if(!this.host){
       this.ui.status('Waiting for admission…')
       send(c,{type:'join',data:this.id})
     }
   })
   c.on('data',raw=>{
     if(this.closed||!c.open)return
     if(Date.now()-start>1000){start=Date.now();rate=packets=0;candidates.clear()}
     const limit=this.host?170:this.receiveLimit
     if(typeof raw!=='string'||raw.length>50000||++packets>limit+this.icePerPeer*(this.capacity-1))return
     let m
     try{m=JSON.parse(raw)}catch{return}
     if(!m||typeof m!=='object')return
     // A new camera can negotiate seven links in one second. Don't let
     // candidates use up the budget for SDP, camera state or hand updates.
     if(member&&this.icePerPeer&&m.type==='signal'&&m.data?.kind==='ice'){
       const other=this.host?m.to:m.from
       if(raw.length>4096||!this.ids.includes(other)||other===(this.host?member:this.id))return
       const count=candidates.get(other)||0
       if(count>=this.icePerPeer)return
       candidates.set(other,count+1)
     }else if(++rate>limit)return
     if(!this.host&&m.type==='roster'){
       if(!Array.isArray(m.data)||m.data.length>this.capacity||!m.data.includes(this.id)||
          m.data[0]===this.id||new Set(m.data).size!==m.data.length||!m.data.every(validId))return
       clearTimeout(timeout);clearTimeout(this.timer)
       this.ids=m.data;member=this.ids[0]
       this.ui.ready(this.code);this.arrange()
       return
     }
     if(!member){
       if(!this.host||request||m.type!=='join'||!validId(m.data)||this.ids.includes(m.data)||
          this.pending.has(m.data)||this.ids.length>=this.capacity)return cancel()
       request=m.data
       this.pending.set(request,cancel)
       let answer
       try{answer=this.ui.admit(request)}catch{return cancel()}
       if(typeof answer==='boolean')decide(answer)
       else Promise.resolve(answer).then(decide,()=>decide(false))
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
     clearRequest()
     if(this.closed)return
     if(!this.host)this.close('Room closed.')
     else if(member&&this.links.get(member)===c){this.links.delete(member);this.roster()}
   }
   c.on('error',lost);c.on('close',lost)
 }
 close(reason){
   if(this.closed)return
   this.closed=true;clearTimeout(this.timer)
   for(const cancel of this.pending.values())cancel()
   this.mesh.close();this.peer?.destroy()
   if(reason)this.ui.end(reason)
 }
}
