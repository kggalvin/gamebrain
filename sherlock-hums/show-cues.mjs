// Only the host requests dialogue. The generator receives a description of
// the public beat. Seat identifiers stay local to the room, and neither
// player answers nor private game state enter the prompt.
import {freshLine} from '../playtest/fresh.js'
import {cases} from './cases.mjs?v=995bac9b348a'

const games={
  murder:'Sherlock Hmmms', mystery:'Sherlock Hmmms', shoulder:'Over Your Shoulder',
  radio:'Pirate Choir', show:'Just Between Us Chatbots'
}
const observation='Stay in character. Refer only to this shared act of looking or listening. Never state or imply a witness, prior action, setting, sound, object, clue, suspect or other fact. Assume nothing has happened.'
const directions={
  murder:{
    alibi:'a stage manager opening a suspenseful mystery. Invite the whole room to make one small physical gesture of observation now. '+observation,
    accuse:'a detective inviting careful observation. Ask everyone to make one small physical gesture together now. '+observation
  },
  mystery:{
    choose:'an emcee inviting a choice between truth, dare or passing.',
    vote:'an emcee calling for a private vote. Give no hints about suspects or evidence.'
  },
  shoulder:{
    pack:'a suspicious shoulder creature about to wrap an unnamed parcel.',
    huddle:'a conspirator trying to distract the humans while parcels change hands.',
    trust:'a shoulder creature trying to sound convincing without naming any gift or implying honesty or deceit.',
    unmask:'a shoulder creature reacting theatrically to the reveal without claiming a result.',
    finale:'a shoulder creature taking a final bow without mentioning scores or winners.'
  },
  radio:{
    conduct:'a pirate radio orchestra leader inviting the first gesture. Do not describe or identify a tune.',
    encore:'a radio conductor signing off without announcing results.'
  },
  show:{
    broadcast:'a local reporter filing a surreal headline about a national hum.',
    interview:'an agony aunt advising a lonely hum on how to win affection.',
    cinema:'a silent film director pitching one impossible close-up.',
    choir:'a conductor inventing a one-breath choral score.',
    coup:'a dissident demanding a strange concession from a radio station. Reveal no votes.',
    coronation:'a courtier proposing a surreal proclamation for the end of a broadcast.'
  }
}

export function cuePlan(s){
  const {format,phase}=s
  if(s.paused||s.show?.finished||!Object.hasOwn(games,format))return []
  const jobs=[]
  function add(role,bot){
    if(!role)return
    const speaker=bot?.id||'desk'
    if(s.cues?.some(c=>c.speaker===speaker))return
    jobs.push({speaker,input:{game:games[format],phase,context:'Act as '+role}})
  }
  const bots=s.players.filter(q=>q.bot)
  if(format==='mystery'&&phase==='act'){
    const actor=bots.find(q=>q.id===s.actor)
    // Only repeat a prompt that exists in our immutable public library.
    const prompt=cases.flatMap(c=>[...c.truths,...c.dares]).find(t=>t===s.act?.prompt)
    if(actor&&prompt)add('a surreal stage performer. Answer this public challenge in character. '+prompt,actor)
  }else{
    const role=directions[format][phase]
    if(typeof role!=='string')return []
    if(format==='show'&&bots.length){
      for(const bot of bots)add(role+' Your delivery is '+bot.style+'.',bot)
    }else add(role)
  }
  return jobs
}

const changedSet=(previous,state)=>!previous||previous.code!==state.code||previous.format!==state.format||
  previous.round!==state.round||previous.setting!==state.setting

export function cueShift(previous,state){
  return changedSet(previous,state)||previous.phase!==state.phase||previous.turn!==state.turn
}

// This transient list is written exclusively by produceCues after publishing.
// Never rebuild it from a screen, a room snapshot, chat, or player answers.
export function continueCues(previous,state,recent){
  if(changedSet(previous,state)||state.phase==='lobby'||state.show?.finished)return []
  return recent
}

// Bounded parallelism lets stand-ins enter separately. Never wait for the
// model to move the game clock. An absent answer means the performer rests.
export async function produceCues(s,ask,send,signal,recent=[]){
  const jobs=cuePlan(s)
  async function next(){
    while(jobs.length&&!signal.aborted){
      const {speaker,input}=jobs.shift()
      const line=await freshLine('show',async attempt=>{
        const context=input.context+(attempt?' Use a new opening and an unrelated image.':'')
        const fields={...input,context:context.slice(0,420)}
        if(recent.length)fields.memory=recent.slice(-2).join('\n')
        const text=await ask('cue',fields,{signal})
        return typeof text==='string'?text.replace(/[<>\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/g,' ').trim().slice(0,220):''
      },signal)
      if(!line||signal.aborted)continue
      const published=await send('cue',{turn:s.turn,phase:s.phase,setting:s.setting,speaker,line})
      if(published&&!signal.aborted){
        recent.push(line)
        if(recent.length>2)recent.shift()
      }
    }
  }
  await Promise.all([next(),next()])
}
