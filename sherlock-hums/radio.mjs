import * as cast from './standins.mjs?v=96dde2dd0d50'
// Pirate Choir. The baton moves between callers, listeners and defectors.
// Players draw contours with their hands or voice. No pitch recognition.
const names=['Staircase','Waterfall','Cat’s cradle','Heartbeat']
const score=[[0,4,7,12],[12,7,4,0],[0,9,2,7],[7,7,0,0]]
const gestures=['Four steps, floor to ceiling.','Let the hand fall in four stages.','Cross and uncross two fingers.','Two pulses high, two pulses low.']
const rand=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n
const seats=r=>r.players.filter(q=>!q.gone)
const lead=r=>seats(r).find(q=>q.id===r.focus)
const part=(r,now,phase)=>{
  r.phase=phase;r.current='air-'+r.round+'-'+r.take.bar+'-'+phase;r.since=now
  for(const q of seats(r))q.advice=''
}
function passBaton(r,now){
 const t=r.take
 if(t.bar>=t.limit){t.finished=true;r.focus=null;r.chant='recognition';part(r,now,'encore');return}
 const players=seats(r),rebel=players.find(q=>q.id===t.rebel)
 const eligible=players.filter(q=>!t.served.includes(q.id))
 const next=(rebel&&eligible.includes(rebel)?rebel:eligible[0])||rebel||players[(players.findIndex(q=>q.id===r.focus)+1)%players.length]
 r.focus=next.id;t.served.push(r.focus)
 t.bar++;t.votes={};t.cue=null;t.rebel=null;t.shift=rand(6)
 r.wash=['mint','lilac','coral','amber'][(t.bar-1)%4];r.chant='suspicion'
 part(r,now,'conduct')
}
export function begin(r,now){
 r.round++;r.paused=false
 for(const q of seats(r)){q.score=0;q.vote=null}
 r.take={music:true,bar:0,served:[],archive:[],limit:Math.max(4,seats(r).length),pace:405}
 passBaton(r,now)
}
function announce(r,i,now){
 if(!Number.isInteger(i)||!names[i])throw Error('Choose a call.')
 r.take.cue=i;r.chant=null;part(r,now,'listen')
}
function mix(r,now){
 const t=r.take,performers=seats(r).filter(q=>q!==lead(r))
 let matches=0
 for(const q of performers){
   if(t.votes[q.id]===t.cue){matches++;q.score++}
   else if(t.votes[q.id]>=0&&!t.rebel)t.rebel=q.id
 }
 const together=matches===performers.length&&matches>0
 if(together&&lead(r))lead(r).score+=2
 t.last=together?'Unison. Two points for the conductor.':matches+' of '+performers.length+' matched. The other voices become harmony.'
 t.archive.push((lead(r)?.name||'Velvet')+' called '+names[t.cue]+' · '+matches+' echoes')
 t.pace=Math.min(530,Math.max(260,t.pace+(together?-52:40)))
 r.chant=together?'recognition':'revolt';part(r,now,'remix')
}
function ready(r){
 return seats(r).filter(q=>q!==lead(r)).every(q=>q.id in r.take.votes)
}
export function command(r,p,b,now){
 const t=r.take
 if(t.finished)throw Error('Time for the encore.')
 if(b.op==='cut'){
  if(r.phase==='conduct')announce(r,rand(4),now)
  else if(r.phase==='listen')mix(r,now)
  else passBaton(r,now)
  return
 }
 const choice=b.op==='pass'?-1:b.choice
 if(r.phase==='conduct'&&p===lead(r))announce(r,choice===-1?rand(4):choice,now)
 else if(r.phase==='listen'&&p!==lead(r)&&!(p.id in t.votes)&&Number.isInteger(choice)&&choice>=-1&&choice<4){
  t.votes[p.id]=choice
  if(ready(r))mix(r,now)
 }else throw Error('Wait for your cue.')
}
export function tick(r,now){
 const t=r.take,age=now-r.since
 if(t.finished||r.paused||r.closed)return false
 if(!lead(r)){passBaton(r,now);return true}
 if(r.phase==='conduct'&&lead(r).bot&&age>2100){announce(r,cast.conduct(lead(r)),now);return true}
 if(r.phase==='listen'){
  let dirty=false
  for(const q of seats(r))if(q.bot&&q!==lead(r)&&!(q.id in t.votes)&&age>4000+q.avatar*340){
   t.votes[q.id]=cast.echo(q,t.cue);dirty=true
  }
  if(ready(r)){mix(r,now);return true}
  return dirty
 }
 if(r.phase==='remix'&&age>8500){passBaton(r,now);return true}
 return false
}
export function view(r,p){
 const t=r.take,leader=lead(r),caller=leader===p,name=leader?.name||'Velvet'
 const heard=t.cue!=null,display=r.phase==='remix'||t.finished
 const echo=seats(r).filter(q=>q!==leader&&q.id in t.votes)
 const ranked=seats(r).sort((a,b)=>b.score-a.score)
 const awards=ranked.map(q=>q.name+' · '+q.score+' pts')
 const winners=ranked.filter(q=>q.score===ranked[0].score).map(q=>q.name)
 const verdict=winners.length>1?'Shared top score · '+winners.join(', '):'Highest approval goes to '+awards[0]+'.'
 return {
  music:true, title:t.finished?'The pirate broadcast':display?names[t.cue]:r.phase==='listen'?'Steal the tune':caller&&r.demo?'You conduct':name+' conducts',
  sub:t.finished?verdict:display?t.last:heard?'Match the shape of the four notes. A wrong answer creates a new voice.':'The conductor chooses a shape. Everyone else listens, watches and tries to match it.',
  task:t.finished?'Your improvised set list is ready.':display?'Sing your answer over everyone else’s. Each match scores one point.':heard?(caller?'Draw the four notes in the air. They’re following you.':'Which shape did you hear? Copy the conductor’s hand and choose an echo.'):(caller?'Choose a signal, then conduct its shape with your hand.':'Face '+name+'. Copy the gesture as soon as the four notes begin.'),
  progression:'Phrase '+t.bar+' / '+t.limit,leak:display?t.last:'',
  choices:names.map((n,i)=>n+' · '+gestures[i]),submitted:display||(heard?caller||p.id in t.votes:!caller),
  answers:echo.map(q=>({name:q.name,line:display?names[t.votes[q.id]]||'Rest':'Echo sealed'})),finished:!!t.finished,
  ...(t.finished?{credits:['Pirate Choir',...awards,...t.archive]}:{}),
  musicCue:heard?score[t.cue].map(n=>51+n+t.shift):null,pace:t.pace,
  harmonies:display?echo.filter(q=>t.votes[q.id]>=0).map(q=>score[t.votes[q.id]].map(n=>48+n+t.shift)):[]
 }
}
