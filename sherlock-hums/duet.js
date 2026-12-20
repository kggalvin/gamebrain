// The same peer broker as Sherlock. A distinct namespace keeps the two
// room types separate. No video or gesture data until the host admits a guest.
import {Mesh} from './mesh.js?v=a917fab9926d'
import {validHands,validRule} from './routes.mjs?v=307e5605548a'
import {valid} from './strings.mjs?v=307e5605548a'
const iceServers=[{urls:'stun:stun.l.google.com:19302'}]
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(3)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[n%24]).join('')
export class Duet{
 constructor(ui){
   this.ui=ui
   this.mesh=new Mesh({selfId:'left',maskCamera:ui.maskCamera,iceServers,send:(_,data)=>this.send({signal:data}),
    onStream:ui.stream,onLocal:ui.media,onStatus:(_,status)=>ui.mediaStatus(status)})
   this.side='left'
 }
 send(message){
   const c=this.connection
   if(c?.open&&this.paired){
     if(message.hands&&c.dataChannel?.bufferedAmount>16384)return
     try{c.send(JSON.stringify(message))}catch{this.end('Connection lost.')}
   }
 }
 async open(join=''){
   const label=this.ui.label||'sticky-fingers-1'
   this.host=!join
   this.room=join||code()
   this.side=this.host?'left':'right'
   this.mesh.selfId=this.side
   this.other=this.host?'right':'left'
   this.ui.waiting(this.room,this.host)
   this.timeout=setTimeout(()=>this.end('Could not connect. Try again.'),16000)
   try{
     const {Peer}=await import('./peer.js?v=995bac9b348a')
     if(this.closed)return
     const id=label+'-'+this.room,settings={secure:true,debug:0,config:{iceServers}}
     const peer=this.peer=this.host?new Peer(id,settings):new Peer(settings)
     peer.on('call',call=>call.close())
     peer.on('error',e=>{
       if(this.paired)return
       this.end(e.type==='unavailable-id'?'Code taken. Invite again.':'Room unavailable. Check the code.')
     })
     peer.on('open',()=>{
       if(this.closed)return
       if(this.host){
         clearTimeout(this.timeout)
         this.ui.ready(this.room)
       }else this.listen(peer.connect(id,{label,reliable:true,serialization:'binary'}))
     })
     peer.on('connection',c=>{
       if(this.closed||!this.host||c.label!==label||this.connection){c.close();return}
       this.listen(c)
     })
   }catch{this.end('Invitations unavailable. Solo still works.')}
 }
 listen(c){
   this.connection=c
   const current=()=>!this.closed&&c===this.connection
   const pair=()=>{
     if(!current()||this.paired||!c.open)return
     this.paired=true
     clearTimeout(this.timeout)
     if(this.host)this.send({admit:true})
     this.ui.live(this.side)
     this.mesh.sync([this.other])
   }
   c.on('open',()=>{
     if(!current())return
     clearTimeout(this.timeout)
     this.timeout=setTimeout(()=>this.end('Invitation expired.'),45000)
     if(this.host)this.ui.ask(pair,()=>{
       clearTimeout(this.timeout);this.connection=null;c.close();this.ui.ready(this.room)
     })
     else this.ui.pending()
   })
   let count=0,epoch=Date.now()
   c.on('data',raw=>{
     if(!current())return
     if(Date.now()-epoch>1000){count=0;epoch=Date.now()}
     if(typeof raw!=='string'||raw.length>40000||++count>160)return
     let data
     try{data=JSON.parse(raw)}catch{return}
     if(!this.paired){
       if(data?.admit===true&&!this.host)pair()
       return
     }
     if(data?.signal)this.mesh.signal(this.other,data.signal)
     if(validHands(data?.hands))this.ui.fingers(data.hands,data.drawing===true,data.cast)
     else if(data?.tips===null||valid(data?.tips))this.ui.fingers([data.tips,null],data.drawing===true)
     if(validRule(data?.rule))this.ui.route?.({mode:data.rule.mode,swap:data.rule.swap,picks:data.rule.picks})
     if(Number.isInteger(data?.pluck)&&data.pluck>=0&&data.pluck<5)this.ui.note?.(data.pluck)
   })
   const lost=()=>{if(current())this.end('Partner left. Camera and mic off.')}
   c.on('error',lost);c.on('close',lost)
 }
 end(reason=''){
   if(this.closed)return
   this.closed=true;clearTimeout(this.timeout)
   this.paired=false
   this.mesh.close()
   this.peer?.destroy()
   this.ui.end(reason)
 }
}
