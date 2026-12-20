// Only a square snapshot of our own input enters this worker.
let model
const cap=x=>Math.min(1,Math.max(0,x))
async function open(kind){
 const lib=await import('../hand-vision/vision_bundle.mjs')
 const base=new URL('../hand-vision/',self.location.href).href
 const files=await lib.FilesetResolver.forVisionTasks(base.slice(0,-1))
 const path='https://storage.googleapis.com/mediapipe-models/'
 const names={
  face:['FaceLandmarker',new URL('../../playtest/green-wear-face.task',self.location.href).href],
  pose:['PoseLandmarker',path+'pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'],
  hand:['HandLandmarker',base+'hand_landmarker.task']
 }
 const [name,modelAssetPath]=names[kind]
 return lib[name].createFromOptions(files,{
  baseOptions:{modelAssetPath,delegate:'CPU'},runningMode:'VIDEO',
  ...(kind==='face'?{numFaces:1,outputFaceBlendshapes:true}:{})
 })
}
const point=(p,i)=>[cap(1-p[i].x),cap(p[i].y)]
function decode(r,k){
 const p=(r.faceLandmarks||r.landmarks)?.[0]
 if(!p)return null
 if(k==='pose')return {pose:[0,15,16,13,14,25,26,27,28].map(i=>p[i].visibility<.42?null:[.2+.6*cap(1-p[i].x),cap(p[i].y)])}
 if(k==='hand')return {p:point(p,8),pinch:Math.hypot(p[4].x-p[8].x,p[4].y-p[8].y)<.08}
 const b=Object.fromEntries(r.faceBlendshapes[0].categories.map(c=>[c.categoryName,c.score]))
 const eye=[point(p,33),point(p,263)].sort((a,b)=>a[0]-b[0])
 const width=cap(Math.abs(p[234].x-p[454].x))
 const face=[point(p,9),...eye.map(([x,y],i)=>[cap(x+(i?-1:1)*width*.105),y]),point(p,4),point(p,13),point(p,168),width]
 return {face,p:face[3],jaw:b.jawOpen>.17,blink:Math.max(b.eyeBlinkLeft,b.eyeBlinkRight)>.43,
   brow:Math.max(b.browInnerUp,b.browOuterUpLeft,b.browOuterUpRight)>.35,smile:Math.max(b.mouthSmileLeft,b.mouthSmileRight)>.42}
}
self.onmessage=async ({data:{kind,frame}})=>{
 try{
   model??=await open(kind)
   postMessage({value:decode(model.detectForVideo(frame,performance.now()),kind)})
 }catch(e){postMessage({error:String(e.message).slice(0,110)})}
 finally{frame.close()}
}
