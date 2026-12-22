// Recording and playback share one sample cursor. A downbeat can fall
// anywhere inside a render block, including the middle of an overdub.
class LoopCapture extends AudioWorkletProcessor {
  constructor({processorOptions}){
    super()
    this.limit=Math.round(processorOptions.seconds*sampleRate)
    this.clear()
    this.port.onmessage=({data})=>this.command(data)
  }

  clear(){
    this.layers=[]
    this.take=null
    this.length=0
    this.cursor=0
    this.phase='empty'
  }

  notify(frame=currentFrame,error){
    this.port.postMessage({
      phase:this.phase,layers:this.layers.map(({muted})=>({muted})),
      length:this.length,cursor:this.cursor,at:frame,error
    })
  }

  finish(){
    this.length=this.cursor
    // Soften discontinuities at the seam without changing the loop length.
    const ramp=Math.round(sampleRate*.001)
    for(const channel of this.take.channels)for(let i=0;i<ramp;i++){
      channel[i]*=i/ramp
      channel[this.length-1-i]*=i/ramp
    }
    this.layers.push(this.take)
    this.take=null
    this.cursor=0
    this.phase='playing'
  }

  command({type,index}){
    const phase=this.phase
    if(type==='dispose'){
      this.clear()
      this.closed=true
      this.port.close()
      return
    }
    if(type==='clear'||type==='undo'&&phase==='recording'){
      if(phase==='empty')return
      this.clear()
    }else if(type==='mute'){
      const layer=this.layers[index]
      if(!Number.isInteger(index)||!layer)return
      layer.muted=!layer.muted
    }else if((type==='record'||type==='toggle')&&phase==='recording'){
      if(this.cursor<.35*sampleRate){
        this.clear()
        return this.notify(currentFrame,'Record at least 0.35 seconds to make a loop.')
      }
      this.finish()
      if(type==='toggle')this.phase='paused'
    }else if(type==='toggle'){
      if(phase==='empty')return
      this.take=null
      this.phase=phase==='paused'?'playing':'paused'
    }else if((type==='record'||type==='undo')&&this.take){
      this.take=null
      this.phase='playing'
    }else if(type==='undo'){
      if(!this.layers.length)return
      this.layers.pop()
      if(!this.layers.length)this.clear()
    }else if(type==='record'){
      const frames=this.length||this.limit
      this.take={channels:[new Float32Array(frames),new Float32Array(frames)],muted:false}
      this.phase=this.length?'queued':'recording'
    }else return
    this.notify()
  }

  process([input],[[left,right]]){
    if(this.closed)return false
    if(this.phase==='empty'||this.phase==='paused')return true
    const a=input[0],b=input[1]??a
    let start=0
    while(start<left.length){
      const length=this.length||this.limit
      const count=Math.min(left.length-start,length-this.cursor)
      if(this.take&&this.phase!=='queued'){
        const [l,r]=this.take.channels
        for(let i=0;i<count;i++){
          l[this.cursor+i]=a?.[start+i]??0
          r[this.cursor+i]=b?.[start+i]??0
        }
      }
      for(const {channels,muted} of this.layers){
        if(muted)continue
        for(let i=0;i<count;i++){
          left[start+i]+=channels[0][this.cursor+i]
          right[start+i]+=channels[1][this.cursor+i]
        }
      }
      start+=count
      this.cursor+=count
      if(this.cursor===length){
        if(this.phase==='queued'){
          this.cursor=0
          this.phase='overdub'
        }else if(this.take)this.finish()
        else {this.cursor=0;continue}
        this.notify(currentFrame+start)
      }
    }
    return true
  }
}
registerProcessor('loop-capture',LoopCapture)
