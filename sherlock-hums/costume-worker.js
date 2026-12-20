// One low-rate worker shared by every cut-out on this stage. IMAGE mode
// keeps face positions from one performer out of the next performer's fit.
let fit
async function load(){
 const {FilesetResolver,FaceLandmarker}=await import('./hand-vision/vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks(new URL('./hand-vision',self.location.href).href)
 return FaceLandmarker.createFromOptions(files,{
   baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate:'CPU'},
   runningMode:'IMAGE',minFaceDetectionConfidence:.46,minFacePresenceConfidence:.46
 })
}
self.onmessage=async ({data:frame})=>{
 try{
   fit??=await load()
   const p=fit.detect(frame).faceLandmarks[0]
   if(!p)return postMessage(null)
   const forehead=p[10],chin=p[152],left=p[234],right=p[454]
   const height=Math.hypot(forehead.x-chin.x,forehead.y-chin.y)
   const width=Math.max(height*.71,Math.hypot(left.x-right.x,left.y-right.y))
   if(width<.1||width>.95)return postMessage(null)
   const x=(left.x+right.x)/2,mid=(forehead.y+chin.y)/2
   const roll=Math.atan2(p[263].y-p[33].y,p[263].x-p[33].x)
   postMessage({x,y:mid-.66*width,mid,width,roll:Math.min(.6,Math.max(-.6,roll))})
 }catch{postMessage({failed:true})}
 finally{frame.close()}
}
