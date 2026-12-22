const tau=2*Math.PI
const tone=(hz,t)=>Math.sin(tau*hz*t)
const decay=(rate,t)=>Math.exp(-rate*t)
// Integrate an exponential pitch change so the phase stays continuous.
const sweep=(t,from,to,rate)=>Math.sin(tau*(to*t+(from-to)*(1-decay(rate,t))/rate))
const metal=t=>tone(3421,t)+tone(4973,t)+tone(5837,t)+tone(7613,t)
const pop=(t,hz)=>t<0?0:sweep(t,hz,2.8*hz,17)*decay(23,t)
const knock=t=>t<0?0:(tone(122,t)+.6*tone(309,t)+.4*tone(617,t))*decay(41,t)

// Name, duration, peak and sample function. The noise inputs are white,
// high-passed and low-passed versions of the same excitation.
const sounds=[
  ['Snare',.38,.93,(t,n)=>.95*sweep(t,346,185,63)*decay(28,t)+n*decay(14,t)],
  ['Hi-hat',.15,.64,(t,n,h)=>(h+.33*metal(t))*decay(43,t)],
  ['Open hat',.65,.57,(t,n,h)=>(h+.27*metal(t))*decay(6,t)],
  ['Tom',.57,.94,(t,n)=>sweep(t,208,99,24)*decay(8,t)+.5*(tone(216,t)+n)*decay(70,t)],
  ['Rim',.13,.86,(t,n)=>(tone(504,t)+tone(863,t)+.74*tone(1781,t)+.42*n)*decay(56,t)],
  ['Cowbell',.49,.53,t=>Math.tanh(2*(tone(540,t)+tone(800,t)))*decay(10,t)],
  ['Shaker',.33,.62,(t,n,h)=>h*(t<.14?t*78*decay(65,t):(t-.14)*54*decay(47,t))],
  ['Conga',.32,.84,(t,n)=>(sweep(t,334,211,67)+.45*tone(384,t))*decay(15,t)+n*decay(150,t)],

  ['Zap',.23,.69,t=>sweep(t,1930,62,33)*decay(14,t)],
  ['Laser',.67,.62,t=>Math.sin(tau*(255*t+28*(1-decay(19,t)))+3*tone(96,t))*decay(6,t)],
  ['Warp',1.12,.42,t=>Math.sin(tau*(84*t+337*t*t)+6*tone(27,t))*Math.sin(Math.PI*t/1.12)],
  ['Radar',.95,.47,t=>{
    const u=t%.32
    return tone(t<.32?1175:1568,u)*decay(19,u)*decay(1.8,t)
  }],
  ['Robot',.64,.42,t=>{
    const u=t%.16,f=t<.32?98:147
    return Math.sin(tau*f*u+3*tone(5*f,u)+tone(13*f,u))*Math.sin(Math.PI*u/.16)
  }],
  ['Bubbles',.71,.64,t=>pop(t,270)+pop(t-.091,441)+pop(t-.305,332)+pop(t-.384,626)],
  ['Boing',1,.72,t=>Math.sin(tau*196*t+17*decay(4,t)*tone(9,t))*decay(3,t)],
  ['Siren',1.14,.31,t=>Math.sin(tau*674*t-55*Math.cos(tau*2.5*t))],

  ['Crank',.86,.62,(t,n,h,low)=>{
    const gear=t*(14+41*t)
    return (tone(9,gear)+low*3)*(.12+decay(6,gear%1))
  }],
  ['Clunk',.48,.91,t=>knock(t)+.63*knock(t-.082)+.32*knock(t-.23)],
  ['Ratchet',.74,.81,(t,n,h)=>{
    const tooth=(t*32-16*t*t)%1
    return (tone(1430,t)+.8*h)*decay(13,tooth)
  }],
  ['Steam',1.21,.59,(t,n,h,low)=>(low+(.6-t*.45)*n)*Math.min(1,t*15)*decay(2.4,t)],

  ['Pluck',.91,.84,t=>(tone(294,t)+decay(10,t)*(.61*tone(589,t)+.41*tone(1178,t)))*decay(5,t)],
  ['Reed',.89,.52,t=>{
    const x=tau*329.63*t+.13*tone(5.2,t)
    return (Math.sin(x)+.35*Math.sin(3*x)+.14*Math.sin(5*x))*Math.min(1,t*12)*decay(1.4,t)
  }],
  ['Marimba',.76,.89,t=>tone(392,t)*decay(7,t)+.53*tone(1569,t)*decay(39,t)+.24*tone(3874,t)*decay(94,t)],
  ['Choir',1.64,.47,t=>{
    const vibrato=.00011*tone(4.7,t)
    const chord=tone(196,t+vibrato)+tone(246.94,t-vibrato)+tone(293.66,t)+.53*tone(588,t)
    return Math.tanh(chord)*Math.sin(Math.PI*t/1.64)
  }]
]
export const extras=sounds.map(([name])=>name)
const banks=new WeakMap()
export function extraClip(ctx,id){
  if(!Number.isInteger(id)||!sounds[id-8])throw RangeError('Unknown sound')
  if(!banks.has(ctx))banks.set(ctx,new Map())
  const bank=banks.get(ctx)
  if(bank.has(id))return bank.get(id)
  const [,duration,level,sample]=sounds[id-8]
  const rate=ctx.sampleRate
  const clip=ctx.createBuffer(1,Math.round(duration*rate),rate)
  const out=clip.getChannelData(0)
  let seed=id,last=0,low=0,peak=0
  for(let i=0;i<out.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const noise=seed/2147483648-1
    low+=.12*(noise-low)
    const fade=Math.min(1,i*900/rate,(out.length-1-i)*28/rate)
    out[i]=sample(i/rate,noise,noise-last,low)*fade
    peak=Math.max(peak,Math.abs(out[i]))
    last=noise
  }
  const scale=level/peak
  for(let i=0;i<out.length;i++)out[i]*=scale
  bank.set(id,clip)
  return clip
}

// Kick, snare, closed and open hats, clap, tom. Beats are zero-based.
export const tracks=[4,8,9,10,5,11]
const beats={
  Pocket:[[0,6,8,11],[4,12],[0,2,4,6,8,10,12],[14],[12],[15]],
  Disco:[[0,4,8,12],[4,12],[0,4,8,12],[2,6,10,14],[4,12],[11,15]],
  Breaks:[[0,3,7,10],[4,9,12,15],[0,2,3,6,8,11,12,14],[5,13],[4],[10,11]],
  Shuffle:[[0,7,8,14],[4,12],[0,3,4,7,8,11,12],[15],[6,13],[10]],
  March:[[0,4,8,12],[2,6,10,13,14,15],[0,2,4,6,8,10,12,14],[],[6,14],[3,11]]
}
export const patterns=[...Object.keys(beats),'Random','Clear']
function grid(name){
  const rows=tracks.map((_,i)=>Array.from({length:16},(_,s)=>name==='Random'
    ?Math.random()<[.24,.19,.48,.1,.15,.12][i]:!!beats[name]?.[i].includes(s)))
  if(name==='Random'){
    rows[0][0]=rows[1][4]=rows[1][12]=true
    for(let s=0;s<16;s++)if(rows[3][s])rows[2][s]=false
  }
  return rows
}

export class Machine{
  constructor(ctx,{play,onChange=()=>{}}){
    this.ctx=ctx
    this.play=play
    this.onChange=onChange
    this.bpm=112
    this.swing=0
    this.grid=grid('Pocket')
    this.muted=tracks.map(()=>false)
    this.playing=false
    this.hits=[]
  }
  // Odd sixteenths arrive late. Each pair still lasts exactly an eighth.
  at(n){return this.origin+(n+(n%2)*this.swing)*15/this.bpm}
  index(now){
    // Arithmetic at exact beat boundaries can differ by a fraction of a sample.
    now+=1e-9
    if(now<this.origin)return -1
    const even=2*Math.floor((now-this.origin)*this.bpm/30)
    return now>=this.at(even+1)?even+1:even
  }
  get state(){
    const {playing,bpm,swing,grid,muted}=this
    const step=playing?Math.max(0,this.index(this.ctx.currentTime))%16:-1
    return {playing,bpm,swing,step,grid:grid.map(row=>row.slice()),muted:muted.slice()}
  }
  start(){
    if(this.playing||this.closed)return
    this.playing=true
    this.origin=this.ctx.currentTime+.02
    this.next=0
    this.schedule()
    this.timer=setInterval(()=>this.schedule(),20)
    this.onChange()
  }
  stop(){
    if(!this.playing)return
    clearInterval(this.timer)
    this.playing=false
    for(const hit of this.hits)hit.cancel?.()
    this.hits=[]
    this.onChange()
  }
  schedule(){
    const now=this.ctx.currentTime
    // Ignore missed beats after a long tab sleep. The interval only wakes
    // the scheduler, each sound is started by Web Audio at its exact time.
    this.hits=this.hits.filter(hit=>hit.at>now-1)
    this.next=Math.max(this.next,this.index(now))
    while(this.at(this.next)<now+.1){
      const n=this.next++,step=n%16,at=this.at(n)
      if(at<now)continue
      const level=step%4===0 ? 1 : step%2===0 ? .82 : .65
      for(let i=0;i<tracks.length;i++){
        if(this.muted[i]||!this.grid[i][step])continue
        const cancel=this.play(tracks[i],at,level)
        this.hits.push({n,at,cancel:typeof cancel==='function'?cancel:null})
      }
    }
  }
  edit(change){
    if(this.closed)return
    if(!this.playing)change()
    else{
      // Keep the fraction already heard, then replace future hits. When
      // a player cannot cancel a hit, leave that step committed as well.
      const now=this.ctx.currentTime
      let n=this.index(now)
      for(const hit of this.hits)if(!hit.cancel)n=Math.max(n,hit.n)
      this.hits=this.hits.filter(hit=>{
        if(hit.n<=n)return true
        hit.cancel()
        return false
      })
      const start=this.at(n)
      const fraction=n<0 ? 0 : Math.max(0,(now-start)/(this.at(n+1)-start))
      const {bpm,swing}=this
      change()
      if(n>=0&&(this.bpm!==bpm||this.swing!==swing)){
        const newLength=this.at(n+1)-this.at(n)
        const target=Math.max(start,now)-fraction*newLength
        this.origin+=target-this.at(n)
      }
      this.next=n+1
      this.schedule()
    }
    this.onChange()
  }
  toggle(track,step){
    if(Number.isInteger(track)&&Number.isInteger(step)&&step>=0&&step<16&&this.grid[track])
      this.edit(()=>{this.grid[track][step]=!this.grid[track][step]})
  }
  setTempo(bpm){
    if(Number.isFinite(bpm))this.edit(()=>{this.bpm=Math.max(40,Math.min(240,bpm))})
  }
  setSwing(swing){
    if(Number.isFinite(swing))this.edit(()=>{this.swing=Math.max(0,Math.min(.6,swing))})
  }
  mute(track){
    if(Number.isInteger(track)&&this.grid[track])this.edit(()=>{this.muted[track]=!this.muted[track]})
  }
  pattern(name){
    if(patterns.includes(name))this.edit(()=>{this.grid=grid(name)})
  }
  dispose(){
    this.closed=true
    this.stop()
  }
}
