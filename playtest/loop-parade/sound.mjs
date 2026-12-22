import {Rack} from './effects.mjs'
import {Looper} from './looper.mjs'

export const pads=['Laugh','Horn','Whistle','Nooo','Kick','Clap','Bass','Chime']
export const maxImports=8
// The original horn has half a second of lead-in. Start on the first
// attack in Free jam and take the recognizable part for short game cues.
const attacks=[.04,.5,.14,.11],accents=[.38,.54,.18,.72]
const gain=(ctx,value)=>{
  const g=ctx.createGain()
  g.gain.value=value
  return g
}
const setGain=(node,value)=>node.gain.setTargetAtTime(value,node.context.currentTime,.01)
function limiter(ctx){
  const node=ctx.createDynamicsCompressor()
  Object.assign(node.threshold,{value:-5})
  node.ratio.value=18
  node.knee.value=4
  node.attack.value=.002
  node.release.value=.14
  return node
}

// Generate four playable drums and notes once, in the same format as the
// sampled pads. Both kinds can be pitched, looped and sent down the room line.
export function instrument(ctx,id){
  const length=[.46,.27,.73,1.22][id-4]
  const clip=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate)
  const out=clip.getChannelData(0)
  let last=0
  for(let i=0;i<out.length;i++){
    const t=i/ctx.sampleRate,phase=2*Math.PI*t
    if(id===4)out[i]=.94*Math.sin(phase*49+29*(1-Math.exp(-t*35)))*Math.exp(-10*t)
    if(id===5){
      const noise=Math.random()*2-1
      const burst=t<.047?Math.exp(-210*(t%.015)):.75*Math.exp(-22*(t-.047))
      out[i]=.75*(noise-last)*burst
      last=noise
    }
    if(id===6){
      const x=phase*98
      out[i]=Math.tanh(Math.sin(x)*1.6+.37*Math.sin(2*x)+.17*Math.sin(3*x))*Math.exp(-4*t)
    }
    if(id===7){
      const x=phase*587.33
      out[i]=(.55*Math.sin(x)+.28*Math.sin(1.5*x)+.16*Math.sin(3*x))*Math.exp(-4*t)
    }
    out[i]*=Math.min(1,t*650,(length-t)*60)
  }
  return clip
}

export class Studio{
  constructor({onError,onStatus,onChange}){
    const ctx=this.ctx=new AudioContext({latencyHint:'interactive'})
    this.onError=onError
    this.line=ctx.createMediaStreamDestination()
    this.local=gain(ctx,1)
    this.analyser=ctx.createAnalyser()
    this.analyser.fftSize=256
    this.samples=gain(ctx,.25)
    this.loops=gain(ctx,1)
    this.monitor=gain(ctx,0)
    this.cue=gain(ctx,.48)
    this.cue.connect(this.local)
    this.sources=new Set()
    this.previews=new Set()
    this.clips=new Map()
    this.cache=new Map()
    this.sequence=8
    this.micRack=new Rack(ctx,{onError})
    this.padRack=new Rack(ctx,{onError,onStatus})
    this.looper=new Looper(ctx,{onChange,onError})
    this.samples.connect(this.padRack.input)
    // The recorder and peers hear the player's contribution only. Never
    // return remote tracks to the room or feed loop playback into overdubs.
    const out=limiter(ctx)
    for(const rack of [this.micRack,this.padRack]){
      rack.output.connect(this.looper.input)
      rack.output.connect(out)
    }
    this.micRack.output.connect(this.monitor).connect(this.local)
    this.padRack.output.connect(this.local)
    this.looper.output.connect(this.loops)
    this.loops.connect(this.local)
    this.loops.connect(out)
    out.connect(this.analyser).connect(this.line)
    this.local.connect(limiter(ctx)).connect(ctx.destination)
    for(let i=4;i<8;i++)this.clips.set(i,instrument(ctx,i))
  }
  async wake(){
    if(this.ctx.state!=='running')await this.ctx.resume()
  }
  set(id,field,value){
    return Promise.all([this.padRack,this.micRack].map(r=>r.set(id,field,value)))
  }
  setLevel(id,n){setGain(this[id],n)}
  mic(stream){
    if(this.source){
      this.source.disconnect()
      this.source=null
      // Discard buffered speech even if a new mic is connected immediately.
      this.micRack.clearTails()
    }
    if(stream){
      this.source=this.ctx.createMediaStreamSource(stream)
      this.source.connect(this.micRack.input)
    }else this.setLevel('monitor',0)
  }
  async get(id){
    if(this.clips.has(id))return this.clips.get(id)
    if(id<0||id>3)throw Error('Pad not found.')
    if(!this.cache.has(id)){
      const url=new URL('./audio/'+pads[id].toLowerCase()+'.wav',import.meta.url)
      this.cache.set(id,fetch(url).then(res=>{
        if(!res.ok)throw Error()
        return res.arrayBuffer()
      }).then(bytes=>this.ctx.decodeAudioData(bytes)).then(clip=>{
        this.clips.set(id,clip)
        return clip
      }).catch(()=>{
        this.cache.delete(id)
        throw Error('Sample unavailable. Tap the pad to retry.')
      }))
    }
    return this.cache.get(id)
  }
  async add(file){
    if(this.clips.size-[...this.clips.keys()].filter(i=>i<8).length>=maxImports)throw Error('Remove a custom sound before adding more.')
    if(!file.size||file.size>12*1024*1024)throw Error('Choose an audio file under 12 MB.')
    let clip
    try{clip=await this.ctx.decodeAudioData(await file.arrayBuffer())}
    catch{throw Error('This audio file could not be read. Try WAV or MP3.')}
    if(clip.duration>16){
      const short=this.ctx.createBuffer(Math.min(2,clip.numberOfChannels),16*this.ctx.sampleRate,this.ctx.sampleRate)
      for(let i=0;i<short.numberOfChannels;i++)short.copyToChannel(clip.getChannelData(i).subarray(0,short.length),i)
      clip=short
    }
    const id=this.sequence++
    this.clips.set(id,clip)
    return id
  }
  remove(id){
    if(id<8)return
    this.clips.delete(id)
    for(const item of this.sources)if(item.id===id)item.node.stop()
  }
  play(id,clip,{at=this.ctx.currentTime,preview=false,short=false}={}){
    const node=this.ctx.createBufferSource(),env=this.ctx.createGain()
    node.buffer=clip
    const bank=preview?this.previews:this.sources
    if(bank.size>=20){
      const oldest=bank.values().next().value
      oldest.node.stop()
      bank.delete(oldest)
    }
    const item={node,id}
    bank.add(item)
    node.connect(env).connect(preview?this.cue:this.samples)
    node.onended=()=>{bank.delete(item);node.disconnect();env.disconnect()}
    const offset=(short?accents:attacks)[id]??0
    const duration=short?Math.min(.38,clip.duration-offset):clip.duration-offset
    const level=preview ? .52 : 1
    env.gain.setValueAtTime(offset?0:level,at)
    if(offset)env.gain.linearRampToValueAtTime(level,at+.004)
    env.gain.setValueAtTime(level,at+Math.max(0,duration-.035))
    env.gain.linearRampToValueAtTime(0,at+duration)
    node.start(at,offset,duration)
  }
  stopPads(){
    for(const item of this.sources)item.node.stop()
    this.sources.clear()
  }
  cancelPreview(){
    for(const item of this.previews)item.node.stop()
    this.previews.clear()
  }
  dispose(){
    this.stopPads()
    this.cancelPreview()
    this.source?.disconnect()
    this.looper.dispose()
    this.padRack.dispose()
    this.micRack.dispose()
    for(const track of this.line.stream.getTracks())track.stop()
    this.ctx.close()
  }
}
