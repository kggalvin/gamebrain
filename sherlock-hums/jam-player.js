// Only imported during Borrowed Voices. The public score cannot grant device
// permissions, enable effects, or switch on local microphone monitoring.
import {JamDesk} from './jam-art.js?v=995bac9b348a'
const $=id=>document.getElementById(id)
const text=(el,t)=>{if(el.textContent!==t)el.textContent=t}

export class JamPlayer {
  constructor({stage,refresh,command,toast}){
    this.desk=new JamDesk()
    Object.assign(this,{stage,refresh,command,toast})
    this.events=new AbortController()
    if(stage)return
    const options={signal:this.events.signal}
    document.addEventListener('click',e=>{
      const button=e.target.closest('button[data-do^="jam"]')
      if(button&&!button.disabled)this.action(button.dataset.do,button.dataset.val)
    },options)
    document.addEventListener('input',e=>{
      if(e.target.id!=='jamWet'||!this.s.show.canLevel)return
      this.preview(+e.target.value)
    },options)
    document.addEventListener('change',e=>{
      if(e.target.id!=='jamWet'||!this.s.show.canLevel)return
      const wet=+e.target.value
      this.preview(wet)
      this.command('submit',{wet}).finally(()=>this.clearPreview())
    },options)
  }
  update(s){
    if(s.turn!==this.s?.turn)this.clearPreview()
    this.s=s
    if(s.paused||s.show.finished)this.bypass()
    else this.mix?.sync(s)
  }
  render(){
    this.desk.set(this.s,$('tiles'),this.stage)
    this.labels()
  }
  labels(){
    const power=$('jamPower'),active=!!this.mix
    if(!power)return
    const monitor=$('jamMonitor')
    power.disabled=!!this.s.paused
    text(power,active?'Bypass FX':this.ctx?'Cancel':'Enable the mix')
    power.setAttribute('aria-pressed',String(active))
    monitor.disabled=!active
    text(monitor,this.monitor?'Monitor on':'Hear myself')
    monitor.setAttribute('aria-pressed',String(!!this.monitor))
    for(const btn of document.querySelectorAll('[data-do=jamTest]'))btn.disabled=!active
    text($('jamStatus'),this.s.paused?'Paused. You hear the plain call.':this.error||
      (active?!this.roomAudio?'Players muted in Desk.':this.monitor?'Monitoring your mic. Use headphones.':
       !this.hearTests?'Show sound muted. Unmute for test notes.':'Mix on here. Your mic stays out of your speakers.':
       this.ctx?'Opening the mixer…':'FX off. You hear the plain call.'))
  }
  preview(wet){
    const t=this.s.show,strip=t.strips.find(q=>q.id===t.target)
    if(!strip)return
    this.localWet=wet
    this.mix?.preview(t.target,wet,strip.preset)
    clearTimeout(this.expire)
    this.expire=setTimeout(()=>this.clearPreview(),1500)
  }
  clearPreview(){
    this.localWet=null
    clearTimeout(this.expire)
  }
  action(kind,value){
    const t=this.s.show
    if(t.finished||this.s.paused)return
    if(kind==='jamPower'){
      if(this.ctx){this.bypass();this.refresh();this.labels()}
      else this.enable()
    }else if(kind==='jamPreset'&&t.canMix){
      const strip=t.strips.find(q=>q.id===t.target)
      if(strip)this.mix?.preview(t.target,strip.wet,+value)
      this.command('submit',{choice:+value})
    }else if(kind==='jamTest'&&this.mix){
      if(!this.hearTests)return this.toast('Unmute show sound and other players to hear a test.')
      this.mix.test(value||t.target||this.s.me)
    }else if(kind==='jamMonitor'&&this.mix){
      if(!this.mic)return this.toast('Put on headphones and turn on your mic first.')
      if(!this.roomAudio)return this.toast('Enable other players in Desk first.')
      this.monitor=!this.monitor
      this.refresh()
      this.labels()
    }
  }
  async enable(){
    let context
    this.error=''
    try{
      const Audio=window.AudioContext||window.webkitAudioContext
      context=this.ctx=new Audio({latencyHint:'interactive'})
      this.labels()
      this.timeout=setTimeout(()=>this.fail(context),5000)
      const [_,{JamMix}]=await Promise.all([context.resume(),import('./borrowed.js?v=995bac9b348a')])
      if(this.ctx!==context)return
      clearTimeout(this.timeout)
      if(context.state!=='running')return this.fail(context)
      this.mix=new JamMix(context)
      context.onstatechange=()=>{
        if(context.state!=='running')this.fail(context)
      }
      this.mix.sync(this.s)
      this.refresh()
      this.labels()
    }catch{this.fail(context)}
  }
  fail(context){
    if(context&&context!==this.ctx)return
    this.bypass()
    this.error='Mix unavailable. The plain call is still on.'
    this.refresh()
    this.labels()
  }
  route(seat,settings){
    if(!this.mix)return false
    const player=this.s.players.find(q=>q.id===seat.id)
    const strip=this.s.show.strips.find(q=>q.id===seat.id)
    if(!player||!strip)return false
    const self=seat.id===this.s.me
    if(self){
      this.roomAudio=settings.roomAudio
      this.hearTests=settings.agentAudio&&this.roomAudio
      this.mic=seat.stream?.getAudioTracks().some(t=>t.readyState==='live')
      if(!this.mic||!this.roomAudio){
        this.monitor=false
        this.labels()
      }
    }
    const preview=this.localWet!=null&&strip.id===this.s.show.target
    try{
      return this.mix.route(player,seat.stream,preview?{...strip,wet:this.localWet}:strip,
        {...settings,self,monitor:this.monitor})
    }catch{
      this.fail(this.ctx)
      return false
    }
  }
  bypass(){
    this.clearPreview()
    clearTimeout(this.timeout)
    this.monitor=false
    this.mix?.close()
    this.mix=null
    if(this.ctx){
      this.ctx.onstatechange=null
      this.ctx.close().catch(()=>{})
      this.ctx=null
    }
  }
  close(){
    this.events.abort()
    this.bypass()
    this.desk.close()
  }
}
