// Speak the current live line or the selected Cold Read text on this device.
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
function animate(el,rate){
 el?.classList.add('is-speaking')
 const lip=el?.querySelector('[data-mouth]')
 if(!lip?.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const kind=lip.dataset.mouth
 const levels=[.15,.92,.53,.07,.76,.55,1,.28,.09,.61,.85,.22,.15]
 const frames=levels.map(q=>{
   let y=.35+q*1.09,down=0
   if(kind==='jaw'||kind==='aria'){y=.52+q*.62;down=1.8*q}
   if(kind==='moustache'){y=.8+.48*q;down=-4*q}
   if(kind==='lips'||kind==='microphone')y=.43+q*1.32
   if(kind==='smirk')y=.68+q*.55
   return {transform:'translateY('+down+'px) scale('+(1.04-.11*q)+','+y+')'}
 })
 lip.style.transformBox='fill-box';lip.style.transformOrigin='50% 25%'
 return lip.animate(frames,{duration:820/rate,iterations:Infinity})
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
 enable(on){
   this.enabled=!!on
   if(!on){this.stop();return false}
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
   this.synthesize(job)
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
     this.caption(job)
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
}
