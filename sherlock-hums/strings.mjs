export const fingers=['Thumb','Index','Middle','Ring','Pinky']
export const inks=['#ec402e','#e79200','#009874','#2868eb','#9c42d9']
export const tips=[4,8,12,16,20]
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const valid=hand=>Array.isArray(hand)&&hand.length===5&&hand.every(p=>
 Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1))
export const flip=hand=>hand.map(([x,y])=>[1-x,y])
export function fingertips(landmarks){
 return tips.map(i=>[clamp(1-landmarks[i].x),clamp(landmarks[i].y)])
}
export function nearest(list,previous){
 if(!list.length)return null
 const choices=list.map(fingertips).filter(valid)
 if(!previous||choices.length<2)return choices[0]||null
 const distance=h=>h.reduce((d,[x,y],i)=>d+(x-previous[i][0])**2+(y-previous[i][1])**2,0)
 return choices.sort((a,b)=>distance(a)-distance(b))[0]
}
export function tension(left,right,i,offset=1.2){
 const dx=offset+right[0]-left[0],dy=right[1]-left[1]
 const length=Math.hypot(dx,dy)
 // The five open strings form a pentatonic chord. Separation bends each
 // pitch, and the average height of the two fingertips opens its filter.
 const pitch=146.83*2**(([0,7,12,16,21][i]+8*(length-.9))/12)
 return {length,pitch,light:1-(left[1]+right[1])/2}
}
export class Instrument{
 constructor(){this.notes=[]}
 async enable(){
   if(!this.ctx){
     const ctx=this.ctx=new (window.AudioContext||window.webkitAudioContext)()
     const master=this.master=ctx.createGain()
     master.gain.value=0
     const limiter=ctx.createDynamicsCompressor()
     master.connect(limiter).connect(ctx.destination)
     this.addBank()
   }
   await this.ctx.resume()
   this.enabled=true
   this.master.gain.setTargetAtTime(.62,this.ctx.currentTime,.025)
 }
 addBank(){
   const ctx=this.ctx
   for(let i=0;i<5;i++){
     const o=ctx.createOscillator(),filter=ctx.createBiquadFilter(),v=ctx.createGain(),pan=ctx.createStereoPanner()
     v.gain.value=0
     filter.type='lowpass';filter.Q.value=.4;pan.pan.value=(i-2)*.23
     o.connect(filter).connect(v).connect(pan).connect(this.master)
     o.start()
     this.notes.push({o,filter,v})
   }
 }
 mute(){
   this.enabled=false
   for(const {v} of this.notes)v.gain.setTargetAtTime(0,this.ctx.currentTime,.01)
   if(this.master)this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.01)
 }
 play(i,info,energy,voice){
   if(!this.enabled)return
   if(!this.notes[i]){
     if(!info)return
     while(!this.notes[i])this.addBank()
   }
   const {o,v,filter}=this.notes[i],time=this.ctx.currentTime
   const kind={glass:'sine',reed:'sawtooth',wire:'triangle'}[voice]
   if(o.type!==kind)o.type=kind
   if(info){
     o.frequency.setTargetAtTime(info.pitch,time,.035)
     filter.frequency.setTargetAtTime(info.pitch*(1.35+info.light*4+energy*3),time,.04)
   }
   v.gain.setTargetAtTime(info ? .018+energy*.21:0,time,energy>.42 ? .009:.055)
 }
 close(){this.mute();this.ctx?.close().catch(()=>{})}
}
