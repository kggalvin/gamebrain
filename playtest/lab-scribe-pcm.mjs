// The context resamples to 16 kHz. Send a 96 ms mono buffer at a time.
// The output stays silent so the microphone never plays through the speakers.
class MicPCM extends AudioWorkletProcessor {
  constructor(){
    super()
    this.block=new DataView(new ArrayBuffer(1536*2))
    this.offset=0
  }
  process(inputs){
    const channel=inputs[0]?.[0]
    if(!channel)return true
    for(const value of channel){
      const sample=Math.min(1,Math.max(-1,value))
      this.block.setInt16(this.offset,sample<0?sample*32768:sample*32767,true)
      this.offset+=2
      if(this.offset===this.block.byteLength){
        const {buffer}=this.block
        this.port.postMessage(buffer,[buffer])
        this.block=new DataView(new ArrayBuffer(1536*2))
        this.offset=0
      }
    }
    return true
  }
}
registerProcessor('lab-scribe-pcm',MicPCM)
