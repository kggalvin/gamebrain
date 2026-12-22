import {characters} from '../graphogram/characters.mjs'
import {toneDirection,rangeDirection} from '../graphogram/talk.mjs?v=profile1'

// Portrait order follows graphogram/characters.mjs. The sliders describe
// acting choices. They do not estimate the capabilities of a model.
const presets=[
  ['Precise as a poison pen. When a remark hits home, abandon the polish halfway through.',3,1,3],
  ['Clip every sentence to the bone. Give one exact detail when your nerve fails.',1,4,4],
  ['Speak in distances and tiny corrections. Slip into the future tense when startled.',1,2,3],
  ['Make a confidence sound like opening night. When cornered, drop to a stage whisper.',3,2,2],
  ['Speak in short bursts between turns. Lose your place just as you start to boast.',4,0,1],
  ['Weigh each offer slowly. Name the exact cost in water, time or shade.',1,2,3],
  ['Handle the smallest household object with ceremonial care. Let a flaw in it betray you.',2,4,2],
  ['Be brisk about impossible things. Catch yourself remembering two versions of a detail.',2,3,4]
]

export function defaultKit(seat){
  if(!Number.isInteger(seat)||seat<0||seat>=presets.length)return null
  const [voice,humor,mystery,intelligence]=presets[seat]
  return {motive:characters[seat],voice,humor,mystery,intelligence}
}

const fields=['motive','voice','humor','mystery','intelligence']
const optional={direction:1800,history:600}
const writing=(value,limit)=>typeof value==='string'&&value.length<=limit&&
  /[^\s\p{Cf}]/u.test(value)&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(value)
const level=value=>Number.isInteger(value)&&value>=0&&value<=4

export function validKit(kit){
  if(!kit||typeof kit!=='object'||Object.getPrototypeOf(kit)!==Object.prototype||
      !fields.every(k=>Object.hasOwn(kit,k)))return false
  for(const key of Reflect.ownKeys(kit)){
    const field=Object.getOwnPropertyDescriptor(kit,key)
    if(!field?.enumerable||!Object.hasOwn(field,'value'))return false
    if(!fields.includes(key)&&(!Object.hasOwn(optional,key)||!writing(field.value,optional[key])))return false
  }
  return writing(kit.motive,400)&&writing(kit.voice,180)&&
    level(kit.humor)&&level(kit.mystery)&&level(kit.intelligence)
}

// The small on-device actor has a 1024-token context. Protect the last
// exchange, while carrying the start of the optional character notes.
export function localActingNotes(kit){
  if(!validKit(kit))return ''
  const clip=(s,n)=>Array.from(s).slice(0,n).join('')
  return [kit.direction&&'Playing notes: '+clip(kit.direction,320),
    kit.history&&'Earlier events: '+clip(kit.history,180)].filter(Boolean).join('\n')
}

// The same performance can travel to a different model. Keep both authored
// fields in the user message, separate from these fixed acting directions.
export const labPrompt=profile=>'Play one fictional character in a conversation. Use kit.motive as a private want and kit.voice for rhythm. '+
  'On opening, risk something only this character would risk. Give the other person a way to change the outcome. '+
  'On replies, answer first. Let one detail of their move change your tactic. Drop a refused request. Leave their decision to them. '+
  (profile?'Speak one line within '+profile.words+' words. ':'Speak one line under 24 words. ')+
  'Skip greetings, labels, narration, stock questions and echoes of earlier wording. '
export const labRole=labPrompt()

const humor=[
  'Play it straight.',
  'Let a small awkward truth slip if the moment fits.',
  'Find dry humor in the gap between your plan and the result.',
  'When things go wrong, let your own dignity pay the price.',
  'Build a joke from their exact detail. Set up a solution, then end on how it backfires on you.'
]
const mystery=[
  'Say plainly what you want.',
  'Make your goal clear and hint at a private cost.',
  'Offer one concrete clue to what you want. Reward curiosity.',
  'Let a telling contradiction invite a guess. Pay off a good guess.',
  'Leave two readings of one clue possible. Let their next move settle one.'
]
const intelligence=[
  'Trust first impressions. Act on the obvious detail.',
  'Notice a practical obstacle and try a simple fix.',
  'Trace one cause to a consequence your partner can change.',
  'Connect two details to test an idea. Revise it when corrected.',
  'Anticipate a second consequence. Offer a surprising way to test it together.'
]

export function kitSkill(kit,profile){
  if(!validKit(kit))return ''
  const tone=profile&&profile.tone!==3?toneDirection(profile.tone):humor[kit.humor]
  const notes=[tone,mystery[kit.mystery],intelligence[kit.intelligence]]
  if(profile?.range)notes.push(rangeDirection(profile.range))
  return notes.join(' ')
}

// Accept one JSON object, optionally enclosed in one Markdown code block.
// An invalid review stays unscored. Never fill a missing rating from a dial.
export function parseReview(raw){
  if(typeof raw!=='string'||raw.length>4096)return null
  const text=raw.trim()
  const fence=text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  let data
  try{data=JSON.parse(fence?fence[1]:text)}catch{return null}
  if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).length!==4)return null
  for(const name of ['humor','mystery','intelligence']){
    const value=data[name]
    if(!Object.hasOwn(data,name)||!Number.isInteger(value)||value<1||value>5)return null
  }
  if(!Object.hasOwn(data,'reason')||!writing(data.reason,180))return null
  const reason=data.reason.trim()
  if(/[\r\n\t\u2028\u2029]|[.!?]["”’']?\s+\S|https?:\/\//i.test(reason)||!/[a-z]/i.test(reason))return null
  return {humor:data.humor,mystery:data.mystery,intelligence:data.intelligence,reason}
}
