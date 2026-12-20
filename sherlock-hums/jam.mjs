// Borrowed Voices. A shared score for local audio processors. Neither media
// nor device settings are part of this protocol. Values are always per voice.
const presets=['Dry','High','Low','Hall','Radio','Echo']
const bpm=96
const beatMs=60000/bpm
const sections=[
  {phase:'soundcheck',duration:30,title:'Soundcheck',
    sub:'Shape your own voice. Try a little wet signal, then bring it back.',
    line:'Sing your name on two notes. Repeat it as a question.'},
  {phase:'trade',duration:40,title:'Trade places',
    sub:'Everyone moves one seat around the circle. Mix your neighbour’s voice.',
    line:'Pass a short rhythm around the room. Answer it in a new voice.'},
  {phase:'takeover',duration:16,title:'Choir takeover',
    sub:'The AI conductor has the effects. Keep singing as the sound changes.'},
  {phase:'duet',duration:40,title:'A duet with the machine',
    sub:'The circle reverses. Choose a voice effect. The conductor rides the wet level.',
    line:'Hold one vowel together. Take turns breaking it into syllables.'},
  {phase:'coda',duration:0,title:'Back in your own voice',
    sub:'Effects are off. You can keep talking or return to the lobby.',
    line:'Let the last note disappear.'}
]
// A four-beat call per row. Voices in neighbouring seats answer in harmony.
const calls=[
  ['Whisper a rhythm.',4,4],
  ['Float up on “oo”.',1,3],
  ['Answer low on “ah”.',2,1],
  ['Leave a gap for the echo.',5,5],
  ['Hold the chord.',3,2],
  ['Breathe out together.',3,3]
]
const levels=[28,46,74,55,38,57,82,52]
const botPresets=[3,1,5,4,2,3,5,1]
const allowed=new Set(['op','code','token','host','turn','after','choice','wet'])
const seats=r=>r.players.filter(p=>!p.gone)
const section=t=>sections[t.part]
const pulse=(r,now)=>Math.max(0,Math.floor(((r.paused||now)-r.since)/beatMs))
const callAt=beat=>calls[Math.min(Math.floor(beat/4),calls.length-1)]
function controller(people,index,phase){
  if(phase==='takeover'||phase==='coda')return null
  const direction=phase==='trade'?-1:phase==='duet'?1:0
  return people[(index+people.length+direction)%people.length]
}
function strips(r,beat){
  const players=seats(r)
  return players.map((p,i)=>{
    const id=p.id,driver=controller(players,i,r.phase)
    let {preset,wet}=r.take.mix[id]
    if(r.phase==='coda'){preset=0;wet=0}
    else if(r.phase==='takeover'){
      preset=callAt(beat)[1+i%2]
      wet=levels[(beat+i*2)%levels.length]
    }else{
      if(driver.bot){
        const offset=Math.floor(beat/4)+driver.avatar+r.round
        preset=botPresets[offset%botPresets.length]
        wet=levels[(Math.floor(beat/2)+driver.avatar)%levels.length]
      }
      if(r.phase==='duet')wet=levels[(beat+4*(i%2))%levels.length]
    }
    return {id,controller:driver?.id??null,preset,wet}
  })
}
function retag(r){
  const t=r.take
  r.current='jam-'+r.round+'-'+(++t.step)
  for(const p of seats(r))p.advice=''
}
function enter(r,now){
  const t=r.take
  r.phase=section(t).phase;r.since=now;r.focus=null;r.chant=null
  r.wash=['mint','amber','coral','lilac','mint'][t.part]
  t.finished=r.phase==='coda'
  t.requests={}
  retag(r)
}
export function begin(r,now){
  r.round++;r.paused=false
  const mix={}
  for(const p of seats(r)){
    p.score=0;p.vote=null
    mix[p.id]={preset:3,wet:30}
  }
  r.take={jam:true,part:0,step:0,mix,archive:[]}
  enter(r,now)
}
function advance(r,now){
  // Keep the sound at a handoff. A new driver takes over the last settings.
  const people=seats(r),cue=section(r.take)
  r.take.archive.push('',cue.title+' · last mix',cue.line||cue.sub)
  for(const {id,preset,wet,controller} of strips(r,pulse(r,now))){
    r.take.mix[id]={preset,wet}
    const mixer=people.find(q=>q.id===controller)?.name||'AI conductor'
    r.take.archive.push(people.find(q=>q.id===id).name+' · '+presets[preset]+' '+wet+'% · '+mixer+(r.phase==='duet'?' + AI':''))
  }
  r.take.part++
  enter(r,now)
}
export function departed(r){
  // Removing a seat rewires the ring. Invalidate commands still in flight so
  // the old controls cannot accidentally change the next neighbour's voice.
  retag(r)
}
export function tick(r,now){
  if(r.paused||r.closed||r.take.finished||now-r.since<section(r.take).duration*1000)return false
  advance(r,now)
  return true
}
function range(value,max){return Number.isInteger(value)&&value>=0&&value<=max}
export function command(r,p,b,now){
  const t=r.take
  if(t.finished)throw Error('The jam has ended.')
  if(b.op==='cut')return advance(r,now)
  if(now-r.since>=section(t).duration*1000)throw Error('The next cue is starting.')
  if(b.op!=='submit'||p.bot||p.gone||Object.keys(b).some(k=>!allowed.has(k)))throw Error('Use the mixer controls.')
  const choice=Object.hasOwn(b,'choice'),level=Object.hasOwn(b,'wet')
  if(!choice&&!level||choice&&!range(b.choice,presets.length-1)||level&&!range(b.wet,100))throw Error('Choose an effect or a level from 0 to 100.')
  const players=seats(r)
  const target=players.find((q,i)=>controller(players,i,r.phase)===p)
  if(!target||level&&r.phase==='duet')throw Error('The conductor has that control.')
  const hits=(t.requests[p.id]||[]).filter(time=>now-time<1000)
  if(hits.length>=14)throw Error('Let the controls catch up for a moment.')
  t.requests[p.id]=[...hits,now]
  const mix=t.mix[target.id]
  if(choice)mix.preset=b.choice
  if(level)mix.wet=b.wet
}

export function view(r,p,now){
  const t=r.take,cue=section(t),beat=t.finished?0:pulse(r,now)
  const voices=strips(r,beat)
  const target=voices.find(a=>a.controller===p.id)?.id??null
  const canMix=!!target&&!r.paused,canLevel=canMix&&r.phase!=='duet'
  const line=cue.line||callAt(beat)[0]
  return {jam:true,title:cue.title,sub:cue.sub,line,task:cue.sub,beat,bpm,
    duration:cue.duration,bar:t.part+1,limit:sections.length-1,
    progression:t.finished?'Coda':'Part '+(t.part+1)+' / '+(sections.length-1),
    choices:presets,answers:[],submitted:false,leak:'',
    strips:voices,target,canMix,canLevel,finished:t.finished,
    credits:t.finished?[bpm+' bpm',...t.archive]:[]}
}
