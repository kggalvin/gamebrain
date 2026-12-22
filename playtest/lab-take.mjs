import {validKit,defaultKit} from './character-kit.mjs'

export const dimensions=['humor','mystery','intelligence']
export const median=values=>{
  if(!values.length)return null
  const sorted=[...values].sort((a,b)=>a-b)
  return (sorted[Math.floor((values.length-1)/2)]+sorted[Math.floor(values.length/2)])/2
}

const plain=(s,max)=>typeof s==='string'&&s.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s)
export function validRole(role){
  return !!role&&plain(role.name,40)&&!!role.name.trim()&&plain(role.scene,240)&&
    Number.isInteger(role.seat)&&role.seat>=0&&role.seat<=7&&validKit(role.kit)
}

// Only transfer the character. Never include a request, key, route, ratings,
// dialogue, reviewer notes or an imported card's extra instructions.
export function cardFor(role){
  if(!validRole(role))throw Error('Check the name, motive and voice.')
  const {seat,kit,name,scene}=role
  const {humor,mystery,intelligence}=kit
  return {spec:'chara_card_v2',spec_version:'2.0',data:{
    name,description:kit.motive,personality:kit.voice,scenario:scene,
    first_mes:'',mes_example:'',creator_notes:'',system_prompt:'',post_history_instructions:'',
    alternate_greetings:[],tags:[],creator:'',character_version:'1',
    extensions:{gamebrain:{seat,humor,mystery,intelligence,
      ...(kit.direction?{direction:kit.direction}:{}),...(kit.history?{history:kit.history}:{})}}
  }}
}
export function roleFrom(card){
  if(card?.spec!=='chara_card_v2'||card?.spec_version!=='2.0'||!card.data)return null
  const {name,scenario,description,personality,extensions}=card.data
  const levels=extensions?.gamebrain
  const seat=levels?.seat??0
  const kit=defaultKit(seat)
  if(!kit)return null
  kit.motive=description
  kit.voice=personality||'Use an economical conversational voice.'
  if(levels)for(const k of dimensions)kit[k]=levels[k]
  else for(const k of dimensions)kit[k]=2
  for(const k of ['direction','history'])if(levels&&Object.hasOwn(levels,k))kit[k]=levels[k]
  const role={seat,name,scene:scenario??'',kit}
  return validRole(role)?role:null
}
export function labInput(role,text,memory,previous,pace,attempt=0){
  if(!validRole(role))throw Error('Check the name, motive and voice.')
  const context=JSON.stringify({name:role.name,situation:role.scene,
    ...(attempt?{change:'Start from a different action and image.'}:{})})
  const data={kit:JSON.stringify(role.kit),seat:String(role.seat),moment:text?'reply':'opening',
    text,previous:text?previous:'',context:context.length<=420?context:role.scene||role.name}
  if(memory.size)data.memory=memory.snapshot()
  if(pace==='deliberate')data.pace=pace
  return data
}

export function summary(take){
  const {replies,requested,role,times}=take
  return {role,replies,requested,ms:Math.round(median(times)),mixed:take.mixed,
    fallback:take.fallback,pace:take.pace}
}
export function validTake(x){
  const count=n=>Number.isSafeInteger(n)&&n>=0
  const scores=d=>d&&dimensions.every(k=>d[k]===null||(Number.isInteger(d[k])&&d[k]>=1&&d[k]<=5))
  return !!x&&validRole(x.role)&&count(x.ms)&&count(x.requested)&&count(x.replies)&&
    x.replies>0&&x.replies<=x.requested&&scores(x.player)&&(!x.critic||scores(x.critic))&&
    ['quick','balanced','deliberate'].includes(x.pace)&&plain(x.note,120)
}
