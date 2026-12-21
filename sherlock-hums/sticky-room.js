import {Room} from './lab/room.js?v=sticky8'
import {PuppetHands} from './puppet-hands.mjs?v=doll3'
import {stringCamera} from './string-camera.js?v=doll3'
import {defaults,validHands} from './routes.mjs?v=307e5605548a'
import {validCircleRule} from './sticky-routes.mjs'

const validNote=n=>Number.isInteger(n)&&n>=0&&n<5
function inputType(data){
  if(!data||typeof data!=='object')return
  const count=Object.keys(data).length
  if(count===2&&typeof data.drawing==='boolean'&&validHands(data.hands))return 'hands'
  if(count===1&&validNote(data.pluck))return 'pluck'
}

export class StickyRoom extends Room{
  rules=defaults()
  limits=new Map()
  lastSent=-Infinity

  constructor(ui){
    // A guest receives up to seven players' positions over one control link.
    // Each sender gets its own budget before the host relays anything.
    super({...ui,
      allowInput:(data,id)=>{
        const kind=inputType(data)
        return !!kind&&this.allow(id,kind)
      },
      receive:(type,data,id)=>this.receive(type,data,id)
    },'sticky-fingers-circle-1',{capacity:8,receiveLimit:360})
    this.order=this.ids
    this.mesh.setMask(source=>{
      const tracker=this.tracker=new PuppetHands()
      tracker.two=true
      return stringCamera(source,'hands',(hands,labels)=>tracker.read(hands,labels),ui.status)
    })
  }

  toggleCam(){return this.mesh.toggleCam()}
  toggleMic(){return this.mesh.toggleMic()}
  hands(now){
    return this.mesh.tracks.video?this.tracker.current(now,true):null
  }

  arrange(){
    // Departures renumber hands. Clear numbered picks before players can
    // accidentally control a replacement, including the solo practice hand.
    const reset=this.order.length===1||this.order.length>this.ids.length
    this.order=this.ids
    for(const id of this.limits.keys())if(!this.ids.includes(id))this.limits.delete(id)
    this.lastSent=-Infinity
    super.arrange()
    if(this.host){
      const picks=reset?this.rules.picks.map(p=>p==='off'?'off':'auto'):this.rules.picks
      this.rule({...this.rules,picks})
    }
  }

  allow(id,kind){
    const now=performance.now()
    let budget=this.limits.get(id)
    if(!budget||now-budget.start>=1000){
      budget={start:now,hands:26,pluck:12,rule:8}
      this.limits.set(id,budget)
    }
    return budget[kind]-- > 0
  }

  sendHands(hands,drawing){
    if(this.closed||this.ids.length<2)return
    const now=performance.now()
    if(now-this.lastSent<50||!validHands(hands))return
    // Subpixel precision on the masked 384px image, with a heartbeat so a
    // stationary paper hand never times out on another player's screen.
    const points=hands.map(hand=>hand&&hand.map(tip=>tip.map(v=>Math.round(v*1000)/1000)))
    const data={hands:points,drawing:!!drawing}
    const key=JSON.stringify(data)
    if(key===this.lastFrame&&now-this.lastSent<250)return
    this.lastFrame=key
    this.lastSent=now
    this.emit('input',data)
  }

  pluck(i){
    if(!this.closed&&this.ids.length>1&&validNote(i)&&this.allow(this.id,'pluck'))this.emit('input',{pluck:i})
  }

  rule(rule){
    if(this.closed||!validCircleRule(rule))return
    if(this.ids.length>1&&rule.picks.some(p=>Number(p.split(':')[1])>this.ids.length*2))return
    const next={mode:rule.mode,swap:rule.swap,picks:rule.picks.slice()}
    if(!this.host){
      if(this.ids.length>1)this.emit('action',{rule:next,order:this.ids})
      return
    }
    this.rules=next
    this.ui.rule(next)
    if(this.ids.length>1)this.distribute({type:'frame',data:next,from:this.id,reliable:true})
  }

  receive(type,data,id){
    if(type==='input'){
      const kind=inputType(data)
      if(kind==='hands')this.ui.receiveHands(id,data.hands,data.drawing)
      else if(kind==='pluck')this.ui.note(data.pluck)
    }else if(type==='action'&&this.host){
      // A change made before someone left refers to the old hand numbers.
      if(Array.isArray(data?.order)&&data.order.length===this.ids.length&&
          data.order.every((v,i)=>v===this.ids[i])&&this.allow(id,'rule'))this.rule(data.rule)
    }else if(type==='frame'&&!this.host&&validCircleRule(data)){
      this.rules=data
      this.ui.rule(data)
    }
  }

  close(reason=''){
    if(this.closed)return
    super.close()
    this.ui.end(reason)
  }
}
