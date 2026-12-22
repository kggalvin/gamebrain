const seconds=16
const empty=()=>({phase:'empty',layers:[],length:0,cursor:0,at:0})

// The host owns the context, microphone and live monitor. Only completed
// layers reach output, so recording cannot double the live effects signal.
export class Looper {
  constructor(context,{onChange=()=>{},onError=()=>{}}={}){
    this.context=context
    this.onChange=onChange
    this.onError=onError
    this.input=context.createGain()
    this.output=context.createGain()
    this.snapshot=empty()
    this.ready=this.open()
  }

  async open(){
    try{
      await this.context.audioWorklet.addModule(new URL('./loop-capture.js',import.meta.url))
      if(this.closed)return false
      const node=this.node=new AudioWorkletNode(this.context,'loop-capture',{
        channelCount:2,channelCountMode:'explicit',outputChannelCount:[2],
        processorOptions:{seconds}
      })
      node.port.onmessage=({data})=>{
        this.snapshot=data
        this.onChange(this.state)
        if(data.error)this.onError(data.error)
      }
      node.onprocessorerror=()=>{
        this.dispose()
        this.onChange(this.state)
        this.onError('Loop audio stopped. Restart audio to record again.')
      }
      this.input.connect(node)
      node.connect(this.output)
      return true
    }catch{
      if(!this.closed)this.onError('Loop recording needs AudioWorklet. Open the game over HTTPS or localhost.')
      return false
    }
  }

  get state(){
    // Interpolate on the audio clock instead of sending a message per frame.
    let {phase,layers,length,cursor,at}=this.snapshot
    const {sampleRate,currentTime}=this.context
    const elapsed=Math.max(0,Math.round(currentTime*sampleRate)-at)
    if(phase==='recording')length=cursor=Math.min(seconds*sampleRate,elapsed)
    else if(length&&phase!=='paused')cursor=(cursor+elapsed)%length
    return {phase,layers:layers.map(({muted})=>({muted})),duration:length/sampleRate,position:cursor/sampleRate}
  }

  async send(type,index){
    if(await this.ready&&!this.closed)this.node.port.postMessage({type,index})
  }
  record(){return this.send('record')}
  toggle(){return this.send('toggle')}
  undo(){return this.send('undo')}
  clear(){return this.send('clear')}
  mute(index){return this.send('mute',index)}

  dispose(){
    if(this.closed)return
    this.closed=true
    this.input.disconnect()
    this.output.disconnect()
    if(this.node){
      this.node.port.onmessage=null
      this.node.port.postMessage({type:'dispose'})
      this.node.onprocessorerror=null
      this.node.disconnect()
      this.node=null
    }
    this.snapshot=empty()
  }
}
