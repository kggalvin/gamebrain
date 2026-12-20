import {trackHands,traceHands} from './hands.js?v=307e5605548a'
import {createSegmenter} from '../graphogram/cutout.js?v=307e5605548a'

// Track the same square that is composited. The raw camera stays on this
// device. Both the preview and the outgoing video use the opaque white canvas.
const size=384
function surface(n=size,read=false){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 return canvas.getContext('2d',{willReadFrequently:read})
}
function white(g){
 g.fillStyle='#fff'
 g.fillRect(0,0,size,size)
}
// Tighten low-confidence edges while retaining a narrow, soft boundary.
export function refine(rgba){
 let coverage=0
 for(let i=3;i<rgba.length;i+=4){
   rgba[i]=(rgba[i]-105)*2.6
   coverage+=rgba[i]
 }
 const area=coverage/(255*rgba.length/4)
 return area>.023&&area<.973
}
export function stringCamera(source,mode,onHands,onError){
 const v=document.createElement('video')
 v.muted=v.playsInline=true
 v.srcObject=new MediaStream([source])
 const frame=surface(),mask=surface(),output=surface()
 const half=size/2,probe=surface(half,true)
 white(output)
 const [track]=output.canvas.captureStream(20).getVideoTracks()
 let closed=false,model,loading,pending,portrait=false,revision=0,submitted
 function failed(){
   if(closed)return
   track.dispatchEvent(new Event('ended'))
   onError('Hand tracker unavailable. Camera off.')
 }
 function silhouette({segmentationMask}){
   if(closed||mode!=='person'||submitted!==revision||!segmentationMask)return
   // Reject empty or full-frame masks. A failed detection leaves only the
   // hand cutouts visible, never a rectangle of unmasked video.
   probe.clearRect(0,0,half,half)
   probe.drawImage(segmentationMask,0,0,half,half)
   const matte=probe.getImageData(0,0,half,half)
   if(!refine(matte.data))return
   probe.putImageData(matte,0,0)
   mask.drawImage(probe.canvas,0,0,size,size)
   portrait=true
 }
 function handsOnly(){
   if(closed)return
   loading=null
   if(model){model.close()?.catch(()=>{});model=null}
   if(mode!=='person')return
   setMode('hands')
   onError('Person mask unavailable. Using hands only.','hands')
 }
 function setMode(next){
   mode=next
   revision++;portrait=false
   white(output)
   if(mode==='person'&&!loading){
     loading=createSegmenter(silhouette).then(m=>{
       if(closed)m.close()?.catch(()=>{})
       else model=m
     }).catch(handsOnly)
   }
 }
 function prepare(bitmap){
   frame.drawImage(bitmap,0,0,size,size)
   mask.clearRect(0,0,size,size)
   portrait=false
   submitted=revision
   // The worker handles fingers while the person mask runs on the same frame.
   pending=mode==='person'&&model?model.send({image:frame.canvas}).catch(handsOnly):null
 }
 async function paint(hands,labels){
   await pending
   if(closed)return
   if(!portrait||mode!=='person')mask.clearRect(0,0,size,size)
   // The body segmenter often omits detached fingers. Include the palm and
   // each tracked finger, keeping the real camera texture inside the outline.
   const visible=onHands(hands,labels)
   traceHands(mask,visible??hands,false)
   mask.globalCompositeOperation='source-in'
   mask.drawImage(frame.canvas,0,0)
   mask.globalCompositeOperation='source-over'
   white(output)
   output.drawImage(mask.canvas,0,0)
 }
 const stop=trackHands(v,paint,failed,prepare)
 setMode(mode)
 v.play().catch(failed)
 return {track,setMode,close(){
   closed=true
   stop();track.stop();v.srcObject=null
   if(model)Promise.resolve(pending).then(()=>model.close()).catch(()=>{})
 }}
}
