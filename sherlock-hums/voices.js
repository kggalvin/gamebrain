import {players as inkCast,recording} from './cast-names.js?v=96dde2dd0d50'
import * as index from './voice-index.js?v=995bac9b348a'
// Speech is controlled per device. Only local English synthesis and bundled clips are used.
const lines={
  Midge:'I clap for a living.',
  Hector:'I distrust the butter.',
  Pixel:'I can hear a crooked note.',
  Lulu:'Even my silence has vibrato.',
  Dizzy:'I object to the next question.',
  Moss:'If I whisper, the walls lean in.',
  Moth:'Welcome. I have a role for you.',
  Coil:'The plot just thickened.',
  Velvet:'Let me hear your smallest hum.'
}
export const greetings=Object.freeze({...lines,...Object.fromEntries(inkCast.map(n=>[n,lines[recording(n)]]))})

// Load one cast recording at a time, only on devices that play speech.
// The file version belongs to the byte ranges, even after a Pages update.
const banks=new Map()
function bank(file='voices.mp3'){
 if(!banks.has(file)){
   const url=new URL(file,import.meta.url)
   if(index.bankID)url.searchParams.set('v',index.bankID)
   banks.set(file,fetch(url).then(r=>{
     if(!r.ok)throw Error('Voice clips unavailable')
     return r.arrayBuffer()
   }).catch(err=>{banks.delete(file);throw err}))
 }
 return banks.get(file)
}
function clipFor(name,text){
 const key=recording(name)+'\n'+text
 const {clips}=index
 if(Object.hasOwn(clips,key))return clips[key]
 if(Object.hasOwn(clips,text))return clips[text]
}
function quality(v){
 const name=v.name
 const rank=/natural|neural|premium/i.test(name)?3:/enhanced/i.test(name)?2:
   /espeak|compact|novelty|whisper|zarvox|trinoids|bad news|good news|bubbles|boing|hysterical/i.test(name)?0:1
 return 2*rank+Number(!!v.default)
}
function native(){
 try{
   if(typeof SpeechSynthesisUtterance!=='function')return []
   return window.speechSynthesis.getVoices()
     .filter(v=>v.localService===true&&/^en(?:[-_]|$)/i.test(v.lang))
     .sort((a,b)=>quality(b)-quality(a))
 }catch{return []}
}
// Mouth opening follows the real envelope of the clip wherever available.
function envelope(buffer){
 const data=buffer.getChannelData(0), step=Math.floor(buffer.sampleRate/25), levels=[]
 for(let i=0;i<data.length;i+=step){
  let sum=0
  for(let j=i;j<Math.min(i+step,data.length);j++)sum+=data[j]*data[j]
  levels.push(Math.min(1,Math.sqrt(sum/step)*9))
 }
 return levels
}
function animate(el,rate,buffer){
 el?.classList.add('is-speaking')
 const lip=el?.querySelector('[data-mouth]')
 if(!lip?.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const kind=lip.dataset.mouth
 const levels=buffer?envelope(buffer):[.15,.92,.53,.07,.76,.55,1,.28,.09,.61,.85,.22,.15]
 const frames=levels.map(q=>{
   let y=.35+q*1.09,down=0
   if(kind==='jaw'||kind==='aria'){y=.52+q*.62;down=1.8*q}
   if(kind==='moustache'){y=.8+.48*q;down=-4*q}
   if(kind==='lips'||kind==='microphone')y=.43+q*1.32
   if(kind==='smirk')y=.68+q*.55
   return {transform:'translateY('+down+'px) scale('+(1.04-.11*q)+','+y+')'}
 })
 lip.style.transformBox='fill-box';lip.style.transformOrigin='50% 25%'
 return lip.animate(frames,{duration:(buffer?buffer.duration*1000:820)/rate,iterations:buffer?1:Infinity})
}

export class Voices {
 constructor(onAir=()=>{}){
   this.onAir=onAir
   this.choice=''
   this.enabled=false
   this.current=null
   this.queue=[]
   this.seen=new Set()
   native() // Prompt browsers that populate the device voice list asynchronously.
 }
 get available(){return native().length>0}
 get choices(){return native().map(v=>({id:v.voiceURI||v.name,label:v.name+' · '+v.lang}))}
 canRead(name,text){return !!clipFor(name,text)||this.available}
 enable(on){
   this.enabled=!!on
   if(!on){this.stop();return false}
   // Prime on a deliberate user gesture. No microphone access or uploads.
   try{
     const Audio=window.AudioContext||window.webkitAudioContext
     if(Audio)this.context??=new Audio()
     if(this.context?.state==='suspended')this.ready=this.context.resume().catch(()=>{})
   }catch{}
   return this.available
 }
 speak({id,name,text,el,avatar}){
   if(!this.enabled||typeof text!=='string'||!text.trim())return false
   text=text.trim().slice(0,400)
   const key=JSON.stringify([id,name,text])
   if(this.seen.has(key))return false
   this.seen.add(key)
   if(this.seen.size>64)this.seen.delete(this.seen.values().next().value)
   if(this.queue.length>=6)this.queue.shift()
   this.queue.push({name,text,el,avatar,queuedAt:Date.now()})
   this.next()
   return true
 }
 stop(){
   clearTimeout(this.gap)
   this.gap=null
   this.queue.length=0
   this.seen.clear()
   if(this.current)this.finish(this.current,true)
 }
 finish(job,cancel=false){
   if(this.current!==job)return
   this.current=null
   if(job.started)this.onAir(false)
   clearTimeout(job.timer)
   job.el?.classList.remove('is-speaking')
   job.anim?.cancel()
   if(job.u){
     job.u.onstart=job.u.onend=job.u.onerror=job.u.onboundary=null
     if(cancel)window.speechSynthesis?.cancel()
   }
   if(job.node){
     job.node.onended=null
     if(cancel)try{job.node.stop()}catch{}
     job.node.disconnect()
   }
   if(this.queue.length)this.gap=setTimeout(()=>{this.gap=null;this.next()},150)
 }
 next(){
   if(this.current||this.gap||!this.enabled)return
   let job
   do{job=this.queue.shift()}while(job&&(Date.now()-job.queuedAt>11000||job.el?.isConnected===false))
   if(!job)return
   this.current=job
   const options=native()
   const selected=options.find(v=>(v.voiceURI||v.name)===this.choice)
   job.voice=selected||options[0]
   job.clip=clipFor(job.name,job.text)
   // Keep the studio cast at its original pitch and speed. An explicit
   // local voice overrides the cast and also reads unscripted lines.
   if(selected)this.synthesize(job)
   else this.recorded(job)
 }
 caption(job){
   job.anim=animate(job.el,1)
   job.timer=setTimeout(()=>this.finish(job),Math.min(3500,750+job.text.length*35))
 }
 synthesize(job){
   if(!job.voice)return this.caption(job)
   const fallback=()=>{
     if(this.current!==job||!job.voice)return
     job.voice=null
     clearTimeout(job.timer)
     if(job.u){
       job.u.onstart=job.u.onend=job.u.onerror=job.u.onboundary=null
       job.u=null
       window.speechSynthesis?.cancel()
     }
     this.recorded(job)
   }
   try{
     const u=job.u=new SpeechSynthesisUtterance(job.text)
     u.voice=job.voice;u.lang=u.voice.lang
     u.pitch=1;u.rate=.94;u.volume=1
     u.onstart=()=>{
       if(this.current!==job||!job.voice||job.started)return
       job.started=true
       this.onAir(true)
       clearTimeout(job.timer)
       job.anim=animate(job.el,u.rate)
       job.timer=setTimeout(()=>this.finish(job,true),Math.min(30000,3500+job.text.length*130))
     }
     u.onboundary=()=>{
       if(job.anim&&job.anim.currentTime%500>170)job.anim.currentTime=0
     }
     u.onend=()=>this.finish(job)
     u.onerror=()=>job.started?this.finish(job):fallback()
     job.timer=setTimeout(fallback,2400)
     window.speechSynthesis.speak(u)
   }catch{fallback()}
 }
 async recorded(job){
   if(!job.clip)return this.synthesize(job)
   const fallback=()=>{
     if(this.current!==job||!job.clip||job.started)return
     clearTimeout(job.timer)
     job.clip=null
     this.synthesize(job)
   }
   job.timer=setTimeout(fallback,6500)
   const ctx=this.context
   try{
     if(ctx?.state==='suspended'&&this.ready)await this.ready
     if(this.current!==job||!job.clip)return
     if(!ctx||ctx.state!=='running')return fallback()
     const [start,end,,file]=job.clip
     const bytes=await bank(file)
     if(this.current!==job||!job.clip)return
     const buffer=await ctx.decodeAudioData(bytes.slice(start,end))
     if(this.current!==job||!job.clip)return
     const node=job.node=ctx.createBufferSource()
     node.buffer=buffer
     node.connect(ctx.destination)
     node.onended=()=>this.finish(job)
     node.start()
     job.started=true
     this.onAir(true)
     clearTimeout(job.timer)
     job.timer=setTimeout(()=>this.finish(job,true),1000+1000*buffer.duration)
     job.anim=animate(job.el,1,buffer)
   }catch{fallback()}
 }
}
