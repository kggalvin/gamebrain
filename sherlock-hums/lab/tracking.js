export class Tracker{
 constructor(track,kind,callback){
   this.kind=kind
   this.worker=new Worker(new URL('./vision.js',import.meta.url))
   // Track the owner's original square, including fingertips outside the
   // person mask. This private preview never leaves the device.
   const video=this.video=document.createElement('video')
   video.muted=video.playsInline=true
   video.srcObject=new MediaStream([track])
   this.active=true
   const failed=()=>{
     if(!this.active)return
     this.close();callback(null,'Tracking unavailable · use manual controls')
   }
   video.play().catch(failed)
   this.worker.onerror=failed
   this.worker.onmessage=e=>{
     if(!this.active)return
     if(e.data.error)return failed()
     const v=e.data.value
     callback(v,v?kind+' tracked':'Center your '+(kind==='pose'?'body':kind))
     this.timer=setTimeout(run,42)
   }
   const run=async()=>{
     if(!this.active)return
     const w=video.videoWidth,h=video.videoHeight,n=Math.min(w,h)
     if(!n||video.readyState<2||document.hidden){this.timer=setTimeout(run,130);return}
     try{
       const frame=await createImageBitmap(video,(w-n)/2,(h-n)*.35,n,n,{resizeWidth:384,resizeHeight:384})
       if(!this.active)return frame.close()
       this.worker.postMessage({frame,kind},[frame])
     }catch{failed()}
   }
   callback(null,'Loading '+kind+' tracker…');run()
 }
 close(){this.active=false;clearTimeout(this.timer);this.worker.terminate();this.video.srcObject=null}
}
const point=p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1)
export function safe(v){
 if(!v||!point(v.p))return null
 const a={p:v.p}
 for(const k of ['jaw','blink','smile','brow','pinch','manual','seen'])a[k]=v[k]===true
 if(Array.isArray(v.pose)&&v.pose.length===9&&v.pose.every(p=>!p||point(p)))a.pose=v.pose
 if(Array.isArray(v.face)&&v.face.length===7&&v.face.slice(0,6).every(point)&&Number.isFinite(v.face[6])&&v.face[6]>.05&&v.face[6]<=1)a.face=v.face
 return a
}
