// x is a continuous lap coordinate, v is laps per millisecond. Sound
// follows the gallery around bends and across the seam, never through soil.
const close=.045, silent=.11
export function proximity(a,b,ms=0){
 if(!a||!b)return 0
 const d=a.x-b.x+(a.v-b.v)*ms
 const gap=Math.abs(d-Math.round(d))
 if(gap<=close)return 1
 if(!(gap<silent))return 0
 const x=(silent-gap)/(silent-close)
 return x*x*(3-2*x)
}

// Schedule on the audio clock so speech continues to fade between room
// snapshots even on slow devices or with reduced motion. Expire an old
// prediction rather than broadcasting from a stale position.
const horizon=2400,step=40
function schedule(gain,time,level){
 if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(time)
 else{
   const value=gain.value
   gain.cancelScheduledValues(time)
   gain.setValueAtTime(value,time)
 }
 for(let ms=step;ms<=horizon;ms+=step){
   gain.linearRampToValueAtTime(level(ms),time+ms/1000)
 }
 gain.linearRampToValueAtTime(0,time+(horizon+step)/1000)
}

// A separate outgoing track per listener. No gain node connects to local
// speakers. Keep the capture and senders stable throughout each crossing.
export class AntVoices{
 constructor(){
   this.listeners=new Map()
   this.routes=new Map()
   this.outputs=new Map()
 }
 level(id,now=performance.now()){
   const dt=now-this.since
   return dt>horizon?0:proximity(this.mine,this.listeners.get(id),Math.max(0,dt))
 }
 update(s,ctx,mic,now=performance.now()){
   if(s!==this.snapshot){
     this.snapshot=s
     this.since=now
     this.listeners.clear()
     const trail=s.show?.trail
     this.mine=trail?.[s.players.findIndex(p=>p.id===s.me)]
     s.players.forEach(({id,bot,online},i)=>{
       if(id!==s.me&&!bot&&online)this.listeners.set(id,trail?.[i])
     })
   }
   const ready=!!(mic&&ctx&&ctx.state==='running'&&this.mine)
   if(!ready||this.mic!==mic||this.ctx!==ctx)this.close()
   this.unavailable=!!(mic&&this.mine&&!ready)
   if(!ready)return this.outputs
   try{
     if(!this.source){
       this.source=ctx.createMediaStreamSource(new MediaStream([mic]))
       this.ctx=ctx;this.mic=mic
     }
     for(const id of this.routes.keys())if(!this.listeners.has(id))this.remove(id)
     for(const id of this.listeners.keys()){
       if(!this.routes.has(id)){
         const node=ctx.createGain()
         node.gain.value=0
         const destination=ctx.createMediaStreamDestination()
         const [track]=destination.stream.getAudioTracks()
         this.source.connect(node)
         node.connect(destination)
         this.routes.set(id,{node,track})
         this.outputs=new Map(this.outputs).set(id,track)
       }
       const {node}=this.routes.get(id)
       schedule(node.gain,ctx.currentTime,ms=>this.level(id,now+ms))
     }
   }catch{
     // Never fall back to the unfiltered mic inside the colony.
     this.close()
     this.unavailable=true
   }
   return this.outputs
 }
 remove(id){
   const {node,track}=this.routes.get(id)
   this.source.disconnect(node);node.disconnect();track.stop()
   this.routes.delete(id)
   this.outputs=new Map(this.outputs);this.outputs.delete(id)
 }
 close(){
   for(const id of this.routes.keys())this.remove(id)
   this.source?.disconnect()
   this.source=this.ctx=this.mic=null
 }
}
