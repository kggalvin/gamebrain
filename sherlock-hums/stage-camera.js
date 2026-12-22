// Reuse the local Graphogram segmenter. Only its portrait + matte track
// goes to WebRTC. Keep the video element playing for voice and jam audio.
import {Portraits,portraitFeed} from '../graphogram/portrait-feed.js?v=995bac9b348a'
import {frameAtTable,tableStyle} from './table-framing.mjs'
export {portraitFeed}
export class StageCameras extends Portraits {
 constructor(){
   super()
   this.links=new Map()
 }
 sync(seat){
   const track=seat.stream?.getVideoTracks()[0]
   if(seat.track===track)return
   this.remove(seat.id)
   if(!track)return
   const canvas=seat.canvas??=document.createElement('canvas')
   canvas.className='cutout'
   canvas.hidden=true
   seat.film.after(canvas)
   seat.track=track
   this.bind(seat.id,seat.film,canvas)
   this.links.set(seat.id,seat)
 }
 draw(job){
   const state=super.draw(job)
   const seat=this.links.get(job.video.parentElement?.dataset.player)
   if(!seat)return state
   seat.lastFrame=performance.now()
   seat.matte=state
   seat.canvas.hidden=state==='loading'
   seat.mask.hidden=!seat.canvas.hidden
   seat.onMatte?.(state==='active'?job.output:null)
   if(seat.el.classList.contains('self')){
     const badge=seat.el.querySelector('.matteStatus')
     if(badge)badge.textContent=state==='fallback'?'Fixed crop':state==='loading'?'Masking…':''
   }
   if(state==='active'&&seat.el.closest('#studio[data-format=murder] .parlour:not([data-set])')){
     if(seat.fitTime)this.clearFit(seat)
     if(!seat.sampleAt||seat.lastFrame-seat.sampleAt>120){
       seat.sampleAt=seat.lastFrame
       const crop=frameAtTable(job.output,seat.tableCrop)
       if(crop&&crop!==seat.tableCrop){
         seat.tableCrop=crop
         Object.assign(seat.canvas.style,tableStyle(crop,seat.el.classList.contains('self')))
         seat.head=crop.head
         seat.adjust?.()
       }
     }
     return state
   }
   if(seat.tableCrop)this.clearFit(seat)
   // A plain news desk needs no face fitting until someone chooses a wig.
   if(seat.el.closest('.movie[data-set=news]')&&!seat.el.dataset.hair){
     if(seat.fitTime)this.clearFit(seat)
     return state
   }
   // Fall back to the outline while the local face fit warms up.
   if(seat.el.closest('.movie,.parlour[data-set]')&&state!=='loading'){
     this.measure(seat)
     if(seat.fitTime&&seat.lastFrame-seat.fitTime<640)return state
   }
   if(seat.fitTime)this.clearFit(seat)
   if(state==='active'&&(!seat.sampleAt||seat.lastFrame-seat.sampleAt>120)){
     seat.sampleAt=seat.lastFrame
     const {width:w,data}=job.output
     let top=null
     for(let y=3;y<w*.63;y+=3){
       let left=w,right=0
       for(let x=1;x<w;x+=3)if(data[4*(y*w+x)+3]>144){left=Math.min(left,x);right=x}
       if(right-left<.085*w)continue
       top??=y
       if(y-top<w*.15)continue
       const width=Math.max(.2,Math.min(.61,(right-left)/w))
       const x=(right+left)/2/w
       const old=seat.head||{x,y:top/w,width}
       seat.head={x:.65*old.x+.35*x,y:.6*old.y+.4*top/w,width:.6*old.width+.4*width}
       seat.adjust?.()
       break
     }
   }else if(state!=='active'&&seat.head){seat.head=null;seat.adjust?.()}
   return state
 }
 clearFit(seat){
   seat.fitTime=0;seat.head=null;seat.tableCrop=null;seat.sampleAt=0
   for(const k of ['clip-path','transform','transform-origin'])seat.canvas.style.removeProperty(k)
   seat.adjust?.()
 }
 measure(seat){
   const now=performance.now()
   if(this.noFit||this.measuring||now<this.nextFit||now-seat.lastMeasure<145)return
   const candidates=[...this.links.values()].filter(s=>s.lastFrame>now-570&&s.canvas&&!s.canvas.hidden)
   if(candidates.some(s=>(s.lastMeasure||0)<(seat.lastMeasure||0)))return
   try{
     if(!this.fitter){
       this.fitter=new Worker(new URL('./costume-worker.js?v=cr2',import.meta.url))
       this.fitter.onerror=()=>this.stopFit(true)
       this.fitter.onmessage=({data})=>{
         const job=this.measuring
         this.measuring=null
         if(!data||!job||this.links.get(job.id)!==job||job.track!==this.measureTrack)return
         if(data.failed)return this.stopFit(true)
         if(job.tableCrop)return
         const t=performance.now(),old=t-job.fitTime<700?job.head:null
         if(old?.mid)for(const k of ['x','y','width','mid','roll'])data[k]=old[k]*.38+data[k]*.62
         job.fitTime=t;job.head=data
         if(job.el.closest('[data-set=nest]')){
           const style=job.canvas.style,w=data.width,factor=.429/w
           const point=(data.x*100)+'% '+(data.mid*100)+'%'
           style.clipPath='ellipse('+(w*51)+'% '+(w*62)+'% at '+point+')'
           style.transformOrigin='0 0'
           style.transform='translate(50%,37%) scale('+(job.el.classList.contains('self')?-factor:factor)+','+factor+') translate('+(-100*data.x)+'%,'+(-100*data.mid)+'%)'
         }else{
           for(const k of ['clip-path','transform','transform-origin'])job.canvas.style.removeProperty(k)
         }
         job.adjust?.()
       }
     }
     this.measuring=seat;this.measureTrack=seat.track;seat.lastMeasure=now;this.nextFit=now+90
     const worker=this.fitter
     createImageBitmap(seat.canvas).then(frame=>{
       if(this.fitter!==worker)return frame.close()
       worker.postMessage(frame,[frame])
     }).catch(()=>{if(this.fitter===worker)this.stopFit(true)})
   }catch{this.stopFit(true)}
 }
 stopFit(failed=false){
   this.measuring=null;this.fitter?.terminate();this.fitter=null;this.noFit=failed
 }
 remove(id){
   super.remove(id)
   const seat=this.links.get(id)
   if(!seat)return
   this.links.delete(id)
   if(!this.links.size)this.stopFit()
   this.clearFit(seat)
   seat.track=seat.matte=seat.lastFrame=seat.head=undefined
   seat.canvas.hidden=true
   seat.mask.hidden=false
   const badge=seat.el.querySelector('.matteStatus')
   if(badge)badge.textContent=''
 }
}
