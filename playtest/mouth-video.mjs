import {MouthInput} from './mouth-input.mjs'
import {Printer,open} from './mouth-print.mjs'
import {createSegmenter} from '../graphogram/cutout.js'
import {keyGreen,readMask} from './device-lab-mask.mjs'

// The study packs 80 pre-segmented impressions in a lossless 10 x 8 sheet.
// Decode once on request. No camera permission or vision runtime for a demo.
async function study(size){
  const image=new Image()
  image.src=new URL('./five-mouths-study.png',import.meta.url)
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=image.width
  canvas.height=image.height
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0)
  return Array.from({length:80},(_,i)=>{
    const {data}=ctx.getImageData(i%10*size,Math.floor(i/10)*size,size,size)
    const levels=new Uint8Array(size*size)
    for(let k=0;k<levels.length;k++)levels[k]=Math.round(data[k*4]/50)
    return levels
  })
}

export class VideoSource{
  constructor(kind,size,onError,notice){
    this.kind=kind
    this.size=size
    this.onError=onError
    this.notice=notice
    this.input=new MouthInput({size,error:onError})
    this.printer=new Printer(size)
    this.key=kind==='camera'?readMask():null
    this.time=0
    this.masked=kind==='camera'
  }
  async start(file){
    if(this.kind==='demo'){
      try{this.frames=await study(this.size)}
      catch{if(!this.stopped)this.onError('Demo unavailable. You can still open a clip or use your camera.');return false}
      this.frame=this.frames[0]
    }else if(!await this.input.start(file||'camera'))return false
    if(this.stopped)return false
    this.ready=true
    this.notice('')
    await this.update()
    return true
  }
  pause(){
    this.lastTime=null
    this.input.pause()
  }
  resume(){this.input.resume()}
  stop(){
    this.stopped=true
    this.input.stop()
    if(!this.busy)this.release()
  }
  release(){
    this.model?.close()?.catch(()=>{})
    this.model=null
  }
  setMask(enabled){
    this.masked=enabled
    this.failed=false
    this.frame=null
    this.printer=new Printer(this.size)
    this.notice('')
    // Mask changes also apply to a paused local clip.
    return this.update(true)
  }
  async update(force=false){
    if(!this.ready||this.stopped||this.busy||this.failed)return
    if(this.frames){
      const now=performance.now()
      this.time+=now-(this.lastTime??now)
      this.lastTime=now
      const end=this.frames.length-1,i=Math.floor(this.time/100)%(end*2)
      this.frame=this.frames[i<=end?i:end*2-i]
      return
    }
    const pixels=this.input.read(force)
    if(!pixels)return
    if(!this.masked||this.key?.mode==='green'){
      this.frame=this.printer.read(this.masked?keyGreen(pixels,this.key):pixels)
      return
    }
    // One inference at a time. Discard results if the player switched
    // sources or changed masking while the model was running.
    this.busy=true
    const {printer,size}=this
    try{
      if(!this.model){
        this.notice('Loading person mask…')
        const canvas=document.createElement('canvas')
        canvas.width=canvas.height=size
        this.mask=canvas.getContext('2d',{willReadFrequently:true})
        this.model=await createSegmenter(({segmentationMask})=>{
          this.mask.clearRect(0,0,size,size)
          this.mask.drawImage(segmentationMask,0,0,size,size)
        })
      }
      if(this.stopped||printer!==this.printer)return
      await this.model.send({image:this.input.ctx.canvas})
      if(this.stopped||printer!==this.printer)return
      this.frame=printer.read(pixels,this.mask.getImageData(0,0,size,size).data)
      this.notice(this.frame.every(v=>v===open)?'Step into view or turn off Mask.':'')
    }catch{
      this.release()
      if(!this.stopped&&printer===this.printer){
        this.failed=true
        this.notice('Person mask unavailable. Turn off Mask to use the full frame.')
      }
    }finally{
      this.busy=false
      if(this.stopped)this.release()
    }
  }
}
