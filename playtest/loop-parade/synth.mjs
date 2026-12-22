// A single touch voice. The pad maps horizontal travel logarithmically
// across four octaves, while height changes the spectrum of each circuit.
export const engines=['Vowels','FM','Pulse','Noise']
export const hzAt=x=>98*2**(4*x-1)
const limit=v=>Math.max(0,Math.min(1,v))

export class Synth {
  constructor(ctx,output){
    this.ctx=ctx
    this.output=output
    this.x=.25
    this.y=.45
    this.mode=engines[0]
    this.nodes=new Set()
  }
  start(){
    if(this.playing||this.closed)return
    const ctx=this.ctx,at=ctx.currentTime
    const level=ctx.createGain()
    level.gain.setValueAtTime(0,at)
    level.connect(this.output)
    this.playing=true
    this.voice={level,nodes:[level],sources:[]}
    this.nodes.add(this.voice)
    const voice=this.voice
    if(this.mode==='Vowels'){
      // One rich source through three parallel resonant bands. Moving up
      // opens the mouth continuously, from rounded oo to open ah.
      const tone=voice.tone=ctx.createOscillator()
      tone.type='sawtooth'
      voice.sources.push(tone)
      voice.bands=[1,.45,.22].map((gain,i)=>{
        const formant=ctx.createBiquadFilter()
        formant.type='bandpass'
        formant.Q.value=[4,6,8][i]
        const weight=ctx.createGain()
        weight.gain.value=gain
        tone.connect(formant).connect(weight).connect(level)
        voice.nodes.push(formant,weight)
        return formant
      })
      const vibrato=ctx.createOscillator()
      vibrato.frequency.value=5.2
      const depth=ctx.createGain()
      depth.gain.value=11
      vibrato.connect(depth).connect(tone.detune)
      voice.sources.push(vibrato)
      voice.nodes.push(depth)
    }else if(this.mode==='Noise'){
      if(!this.noise){
        this.noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
        const data=this.noise.getChannelData(0)
        for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
      }
      const noise=ctx.createBufferSource()
      noise.buffer=this.noise
      noise.loop=true
      const filter=voice.filter=ctx.createBiquadFilter()
      filter.type='bandpass'
      noise.connect(filter).connect(level)
      voice.sources.push(noise)
      voice.nodes.push(filter)
    }else{
      const tone=voice.tone=ctx.createOscillator()
      const mod=voice.mod=ctx.createOscillator()
      const amount=voice.amount=ctx.createGain()
      mod.connect(amount)
      voice.sources.push(tone,mod)
      voice.nodes.push(amount)
      if(this.mode==='FM'){
        // A second modulator adds a slowly detuned sideband to the first.
        const inner=voice.inner=ctx.createOscillator()
        const index=voice.index=ctx.createGain()
        inner.connect(index).connect(mod.frequency)
        amount.connect(tone.frequency)
        tone.connect(level)
        voice.sources.push(inner)
        voice.nodes.push(index)
      }else{
        tone.type='triangle'
        mod.type='square'
        const gate=voice.gate=ctx.createGain()
        amount.connect(gate.gain)
        tone.connect(gate).connect(level)
        voice.nodes.push(gate)
      }
    }
    this.move(this.x,this.y,true)
    for(const node of voice.sources)node.start(at)
    level.gain.linearRampToValueAtTime(this.mode==='Noise'?1:this.mode==='Vowels' ? .62 : .24,at+.018)
  }
  modeTo(name){
    if(!engines.includes(name)||name===this.mode)return
    const resume=this.playing
    this.stop()
    this.mode=name
    if(resume)this.start()
  }
  move(x,y,initial=false){
    if(!Number.isFinite(x)||!Number.isFinite(y))return
    this.x=limit(x)
    this.y=limit(y)
    const v=this.voice,f=hzAt(this.x),depth=this.y
    if(!v)return
    const set=(param,val)=>{
      if(initial)param.value=val
      else param.setTargetAtTime(val,this.ctx.currentTime,.012)
    }
    if(v.bands){
      set(v.tone.frequency,f)
      set(v.bands[0].frequency,330+470*depth)
      set(v.bands[1].frequency,775+510*depth)
      set(v.bands[2].frequency,2210+450*depth)
    }else if(v.filter){
      set(v.filter.frequency,f*3)
      set(v.filter.Q,1+depth*24)
    }else{
      set(v.tone.frequency,f)
      if(v.inner){
        set(v.mod.frequency,2*f)
        set(v.inner.frequency,.503*f)
        set(v.index.gain,f*depth*depth*1.6)
        set(v.amount.gain,4*f*depth)
      }else{
        set(v.mod.frequency,2+depth**2*32)
        set(v.amount.gain,.46)
        set(v.gate.gain,.54)
      }
    }
  }
  stop(){
    if(!this.playing)return
    const voice=this.voice,at=this.ctx.currentTime
    this.playing=false
    this.voice=null
    voice.level.gain.cancelScheduledValues(at)
    voice.level.gain.setTargetAtTime(0,at,.009)
    voice.sources[0].onended=()=>{
      for(const node of [...voice.sources,...voice.nodes])node.disconnect()
      this.nodes.delete(voice)
    }
    for(const node of voice.sources)node.stop(at+.06)
  }
  silence(){
    this.stop()
    // Stop all must not feed even the release ramp back into a fresh delay.
    for(const voice of this.nodes)voice.level.disconnect()
    this.nodes.clear()
  }
  dispose(){
    this.silence()
    this.closed=true
  }
}
