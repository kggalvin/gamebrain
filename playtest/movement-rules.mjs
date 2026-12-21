// Static demo of the two Play Platform movement manifests. The Room host
// keeps the board in memory. No durable result is written to the platform.
export const variants = {
  original:'org.play.movement',
  alt:'org.play.movement.alt'
}
export const capacity=8
const bounds={width:10,height:10}
const maxStep=4
const validStep=n=>Number.isFinite(n)&&Math.abs(n)<=maxStep
const clamp=(n,max)=>Math.min(max,Math.max(0,n))
const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&
  Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k))
const instance=(host,epoch)=>host+'/'+epoch
const origin=()=>({x:0,y:0})

// The reliable room channel supplies an ordered sequence per connection.
// Sequence numbers are scoped to the sender and instance. Co-located
// players are allowed and the upper edge (10, 10) is a legal position.
export class Arena {
  constructor(host,variant='original'){
    this.members=[host]
    this.epoch=0
    this.start(variant)
  }
  start(variant){
    if(!Object.hasOwn(variants,variant))throw Error('Unknown board')
    this.gameId=variants[variant]
    this.gameInstanceId=instance(this.members[0],++this.epoch)
    this.revision=0
    this.last=new Map()
    this.players=Object.fromEntries(this.members.map(id=>[id,origin()]))
  }
  switchBoard(sender,variant){
    if(sender!==this.members[0]||!Object.hasOwn(variants,variant)||variants[variant]===this.gameId)return false
    this.start(variant)
    return true
  }
  roster(ids){
    if(!Array.isArray(ids)||ids[0]!==this.members[0]||ids.length>capacity||
        ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length)return false
    for(const id of this.members)if(!ids.includes(id))this.last.delete(id)
    this.members=ids.slice()
    this.players=Object.fromEntries(ids.map(id=>[id,Object.hasOwn(this.players,id)?this.players[id]:origin()]))
    this.revision++
    return true
  }
  move(sender,action){
    if(!this.members.includes(sender)||!action||action.gameInstanceId!==this.gameInstanceId||
        action.type!=='move'||typeof action.actionId!=='string'||!/^[1-9]\d{0,14}$/.test(action.actionId)||
        Number(action.actionId)<=(this.last.get(sender)??0)||
        (action.expectedRevision!==undefined&&action.expectedRevision!==this.revision)||
        !exact(action.payload,['dx','dy']))return false
    const {dx,dy}=action.payload
    if(!validStep(dx)||!validStep(dy))return false
    const {x,y}=this.players[sender]
    this.players[sender]={x:clamp(x+dx,bounds.width),y:clamp(y+dy,bounds.height)}
    this.last.set(sender,Number(action.actionId))
    this.revision++
    return true
  }
  frame(){
    const {gameId,gameInstanceId,revision,epoch}=this
    return {gameId,gameInstanceId,revision,epoch,
      state:{bounds:{...bounds},players:structuredClone(this.players),seed:gameInstanceId}}
  }
}

export function acceptFrame(frame,ids,previous){
  if(!ids.length||ids.length>capacity||!frame||!Object.values(variants).includes(frame.gameId)||
      !Number.isSafeInteger(frame.epoch)||frame.epoch<1||
      frame.gameInstanceId!==instance(ids[0],frame.epoch)||
      !Number.isSafeInteger(frame.revision)||frame.revision<0)return false
  if(previous&&(frame.epoch<previous.epoch||frame.epoch===previous.epoch&&
      (frame.gameId!==previous.gameId||frame.revision<=previous.revision)))return false
  const state=frame.state
  if(state?.seed!==frame.gameInstanceId||state.bounds?.width!==bounds.width||
      state.bounds?.height!==bounds.height||!exact(state.players,ids))return false
  return ids.every(id=>{
    const p=state.players[id]
    return Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&
      p.x>=0&&p.x<=bounds.width&&p.y>=0&&p.y<=bounds.height
  })
}
