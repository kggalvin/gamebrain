// Compare each possible period to the overlapping part of this window.
// Prefer the first strong peak, unless a later one fits substantially better.
// Parabolic interpolation keeps high notes from snapping to integer periods.
function fundamental(samples,rate){
  const limit=Math.min(Math.ceil(rate/70),Math.floor(samples.length*.7))
  let left=1,middle=1,best=0,hz=0
  for(let lag=1;lag<=limit+1;lag++){
    let product=0,power=0
    for(let i=lag;i<samples.length;i++){
      const a=samples[i],b=samples[i-lag]
      product+=a*b
      power+=a*a+b*b
    }
    const right=power?2*product/power:0
    if(middle>=left&&middle>right&&middle>.68&&lag>2){
      const offset=(right-left)/(2*(2*middle-left-right))
      const score=middle+.25*(right-left)*offset
      if(score>.73&&score>best+.06){
        best=score
        hz=rate/(lag-1+offset)
        if(score>.95)break
      }
    }
    left=middle
    middle=right
  }
  // Allow a little interpolation error at the ends of the singing range.
  return hz>=69&&hz<=1110?hz:0
}

function measure(frame,stride,rate){
  // Average down to about 12 kHz. A 2048-sample analyser frame then needs
  // only a few hundred samples for the period search. Keep no audio history.
  const count=Math.floor(frame.length/stride)
  const samples=new Float32Array(count)
  let sum=0
  for(let i=0;i<count;i++){
    let block=0
    for(let j=0;j<stride;j++)block+=frame[i*stride+j]
    samples[i]=block/stride
    sum+=samples[i]
  }
  const mean=sum/count
  let energy=0,peak=0
  for(let i=0;i<count;i++){
    const x=samples[i]-mean
    samples[i]=x
    energy+=x*x
    peak=Math.max(peak,Math.abs(x))
  }
  const level=Math.sqrt(energy/count)
  if(!Number.isFinite(level)||level<.002||peak>10*level)return {level:0,hz:0}
  return {level,hz:fundamental(samples,rate)}
}

export class Listener{
  constructor(sampleRate){
    this.stride=Math.max(1,Math.round(sampleRate/12000))
    this.rate=sampleRate/this.stride
    this.reset()
  }
  reset(){
    this.previous=null
    this.floor=null
    this.onset=null
    this.lastSound=-Infinity
    this.sounding=false
    this.hz=0
  }
  update(frame,now){
    if(this.previous!==null&&(now<this.previous||now-this.previous>.2))this.reset()
    const dt=now-(this.previous??now)
    this.previous=now
    const {level,hz}=measure(frame,this.stride,this.rate)
    // Start at the room level unless someone is already singing. A soft
    // pitched tone needs less contrast than a burst of unpitched sound.
    this.floor??=hz?0:level
    const active=level>Math.max(.002,this.floor*(hz?1.5:3))
    if(!hz||!active){
      const seconds=level>this.floor ? .55 : .13
      this.floor+=(level-this.floor)*(1-Math.exp(-dt/seconds))
    }
    if(active){
      this.onset??=now
      this.lastSound=now
      if(now-this.onset>=.04)this.sounding=true
    }else{
      this.onset=null
      if(now-this.lastSound>=.09)this.sounding=false
    }
    // Smooth small estimation errors only. Never hold a stale pitch across
    // silence, consonants, or a deliberate interval change.
    if(!this.sounding||!active||!hz)this.hz=0
    else this.hz=Math.abs(hz-this.hz)<hz*.04 ? .55*hz+.45*this.hz : hz
    return {sounding:this.sounding,hz:this.hz}
  }
}
