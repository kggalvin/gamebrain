import {captureInput,inputError} from '../graphogram/inputs.js'

const release=stream=>stream?.getTracks().forEach(track=>track.stop())
const lost='Camera disconnected. Select it again to reconnect.'

export class MouthInput {
  constructor({size=160,error=()=>{}}={}){
    this.error=error
    this.size=size
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    this.ctx=canvas.getContext('2d',{willReadFrequently:true})
    this.job=null
  }

  async start(){
    this.stop()
    const video=document.createElement('video')
    video.playsInline=video.muted=video.defaultMuted=true
    video.volume=0
    const job=this.job={video,ready:false}
    const cancelled=new Promise(resolve=>{job.cancel=()=>resolve(false)})
    // Permission prompts can outlive the session. Release any later
    // grant in open(), but let the superseded start() settle immediately.
    return Promise.race([this.open(job),cancelled])
  }

  fail(job,message){
    if(this.job!==job)return
    this.stop()
    this.error(message)
  }

  async open(job){
    const {video}=job
    try{
      const stream=await captureInput('video',{facingMode:'user',width:{ideal:640},height:{ideal:480}})
      if(this.job!==job){release(stream);return false}
      job.stream=stream
      const track=stream.getVideoTracks()[0]
      if(!track||track.readyState==='ended')throw Error()
      track.onended=()=>this.fail(job,lost)
      video.srcObject=stream
      video.onerror=()=>this.fail(job,lost)
      if(video.requestVideoFrameCallback){
        const frame=(time,metadata)=>{
          if(this.job!==job)return
          job.frame=metadata.presentedFrames
          job.callback=video.requestVideoFrameCallback(frame)
        }
        job.callback=video.requestVideoFrameCallback(frame)
      }
      await video.play()
      if(this.job!==job)return false
      if(!video.videoWidth||!video.videoHeight)throw Error()
      job.ready=true
      return true
    }catch(err){
      this.fail(job,inputError('Camera',err))
      return false
    }
  }

  read(force=false){
    const job=this.job
    if(!job?.ready)return null
    const {video}=job
    const w=video.videoWidth,h=video.videoHeight,d=Math.min(w,h)
    if(video.readyState<2||!d)return null
    // play() can resolve just before the first presented-frame callback.
    const frame=video.requestVideoFrameCallback?job.frame??1:
      video.getVideoPlaybackQuality?.().totalVideoFrames||video.currentTime
    if(!force&&frame===job.last)return null
    const {ctx,size}=this
    try{
      ctx.setTransform(-1,0,0,1,size,0)
      ctx.clearRect(0,0,size,size)
      ctx.drawImage(video,(w-d)/2,(h-d)/2,d,d,0,0,size,size)
      job.last=frame
      return ctx.getImageData(0,0,size,size).data
    }catch{
      this.fail(job,lost)
      return null
    }
  }

  stop(){
    const job=this.job
    if(!job)return
    this.job=null
    job.cancel()
    const {video,stream}=job
    video.onerror=null
    if(job.callback!=null)video.cancelVideoFrameCallback(job.callback)
    video.pause()
    if(stream){
      for(const track of stream.getVideoTracks())track.onended=null
      release(stream)
      video.srcObject=null
    }
    this.ctx.clearRect(0,0,this.size,this.size)
  }
}
