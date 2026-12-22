import {chosen} from './overture.mjs'
import {startTrail,carry,walk,trailView} from './colony.mjs?v=fresh1'
export {startTrail,carry}
import {rooms,roomIndex,stories} from './scenes.mjs?v=307e5605548a'
// Both cases end with a sealed ballot. Only the host stores the deal.
// Older rooms keep their testimony game and witness letter.
const props=[
 ['key','brass','silver'],['glove','lace','leather'],['rose','red','white'],
 ['cane','ivory','ebony'],['watch','gold','steel'],['fan','silk','paper'],
 ['scarf','striped','plain'],['ring','ruby','pearl']
]
const roll=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n
const pick=a=>a[roll(a.length)]
const seats=r=>r.players.filter(p=>!p.gone)
const label=(prop,detail)=>props[prop][detail+1]+' '+props[prop][0]
const atLocation=phase=>phase==='market'||phase==='backstage'
const answer=()=>roll(2)===1

function dealFilm(r,players,killer){
  // Capture every object before the blackout clears the public wearers.
  const objects=players.map(q=>chosen(r,q.id))
  const cards=Object.fromEntries(players.map((q,i)=>[q.id,{prop:objects[i],choices:[[]]}]))
  // Each innocent can only send a sealed roll. Only the killer receives
  // choices, one per distinct pair of other guests. Hide the location order.
  const others=objects.filter(key=>key!==cards[killer.id].prop)
  const choices=[]
  for(const [i,a] of others.entries()){
    for(const b of others.slice(i+1))choices.push([a,b])
  }
  cards[killer.id].choices=choices
  return {snapshots:true,objects,cards,records:[],responses:{}}
}

function develop(t,players){
  const answers=players.map(p=>t.responses[p.id])
  const framed=t.claims[t.killer][t.records.length]
  // The camera contradicts exactly two guests. Only the culprit is in
  // both sets, even when everyone answers the same way or the frame is empty.
  const photos=t.objects.filter((key,i)=>answers[i]!==(
    players[i].id===t.killer||key===framed))
  t.records.push({answers,photos})
  t.responses={}
}

function photoVote(t,p,players){
  const humans=players.filter(q=>!q.bot)
  if(humans.length===1&&humans[0].id!==t.killer)return null
  // Each bot checks one public record and guesses between contradictions.
  const {answers,photos}=pick(t.records)
  return pick(players.filter((q,i)=>q!==p&&answers[i]!==photos.includes(t.objects[i]))).id
}
function enter(r,phase,now){
  r.phase=phase;r.since=now;r.current='murder-'+r.round+'-'+phase
  r.focus=null;r.chant=null;r.wash=phase==='verdict'?'coral':'amber'
}
export function begin(r,now){
  const players=seats(r),bots=players.filter(p=>p.bot)
  // Let a solo newcomer investigate first, then take a turn as the killer.
  const completed=r.casesPlayed||0
  const tutorial=r.demo&&completed===0&&bots.length>0
  const killer=tutorial?pick(bots):r.demo&&completed===1?players.find(p=>p.id===r.host):pick(players)
  for(const p of players){p.score=0;p.vote=null;p.advice=''}
  r.round++;r.paused=false
  r.take={murder:true,tutorial,killer:killer.id,claims:{},ballots:{},finished:false}
  if(r.intro)Object.assign(r.take,dealFilm(r,players,killer))
  else{
    const deck=props.map((_,i)=>i),cards={}
    for(const p of players)if(p!==killer)cards[p.id]={prop:deck.splice(roll(deck.length),1)[0],detail:roll(2)}
    r.take.cards=cards
    r.take.owner=pick(players.filter(p=>p!==killer)).id
  }
  startTrail(r,now)
  enter(r,'alibi',now)
}
function testimony(t,p,choice){
  const item=t.cards[p.id]||t.cards[t.owner]
  t.claims[p.id]={prop:item.prop,detail:p.id===t.killer?choice:item.detail}
}
function submitFilm(t,p,choice){
  const options=t.cards[p.id].choices
  if(!Number.isInteger(choice)||choice<0||choice>=options.length)throw Error('Choose valid evidence.')
  const pair=options[choice]
  t.claims[p.id]=p.id===t.killer&&roll(2)?[pair[1],pair[0]]:pair
}
function botClaim(t,p){
  if(t.snapshots){
    submitFilm(t,p,roll(t.cards[p.id].choices.length))
    return
  }
  // The scripted opening lie teaches how to use the witness clue.
  testimony(t,p,t.tutorial?1-t.cards[t.owner].detail:roll(2))
}
function conclude(r,now){
  const t=r.take,players=seats(r)
  const counts=players.map(p=>Object.values(t.ballots).filter(id=>id===p.id).length)
  const most=Math.max(...counts)
  const leaders=players.filter((_,i)=>counts[i]===most)
  t.accused=leaders.length===1?leaders[0].id:null
  for(const p of players)p.score=Number(p.id===t.killer?t.accused!==t.killer:t.ballots[p.id]===t.killer)
  t.finished=true
  r.casesPlayed=(r.casesPlayed||0)+1
  enter(r,'verdict',now)
}
// Record quick taps immediately but let the narrator and chorus finish.
const minimumMs={alibi:3500,market:3600,backstage:4200,accuse:2000}
function checkReady(r,now,cut=false){
  const t=r.take,players=seats(r)
  if(t.snapshots&&!cut&&now-r.since<minimumMs[r.phase])return false
  if(r.phase==='alibi'&&players.every(p=>t.claims[p.id])){
    enter(r,t.snapshots?'market':'accuse',now)
  }else if(atLocation(r.phase)&&players.every(p=>Object.hasOwn(t.responses,p.id))){
    develop(t,players)
    enter(r,r.phase==='market'?'backstage':'accuse',now)
  }else if(r.phase==='accuse'&&players.every(p=>Object.hasOwn(t.ballots,p.id)))conclude(r,now)
  else return false
  return true
}
function botVote(t,p,players){
  if(t.snapshots)return photoVote(t,p,players)
  const clue=t.cards[t.owner]
  const pair=players.filter(q=>q!==p&&t.claims[q.id].prop===clue.prop)
  const inconsistent=pair.filter(q=>t.claims[q.id].detail!==clue.detail)
  return pick(inconsistent.length?inconsistent:pair).id
}
export function command(r,p,b,now){
  const t=r.take,players=seats(r)
  exchange(r,now)
  if(t.finished){
    if(b.op==='cut')return begin(r,now)
    throw Error('The verdict is in.')
  }
  if(b.op==='cut'){
    // A host can move past an absent seat, but cannot cast its vote.
    for(const q of players){
      if(r.phase==='alibi'&&!t.claims[q.id])botClaim(t,q)
      if(atLocation(r.phase))t.responses[q.id]??=answer()
      if(r.phase==='accuse')t.ballots[q.id]??=null
    }
  }else if(r.phase==='alibi'){
    if(t.claims[p.id])throw Error('Already sealed.')
    if(t.snapshots){
      if(b.op==='pass')botClaim(t,p)
      else submitFilm(t,p,b.choice)
    }else{
      const choice=b.op==='pass'?roll(2):b.choice
      if(b.op!=='pass'&&choice!==0&&!(p.id===t.killer&&choice===1))throw Error('Pick an alibi.')
      testimony(t,p,choice)
    }
  }else if(atLocation(r.phase)){
    if(Object.hasOwn(t.responses,p.id))throw Error('Already answered.')
    if(b.op!=='pass'&&b.choice!==0&&b.choice!==1)throw Error('Choose Yes or No.')
    t.responses[p.id]=b.op==='pass'?answer():b.choice===1
  }else{
    if(Object.hasOwn(t.ballots,p.id))throw Error('Already voted.')
    const suspect=players[b.choice]
    if(b.op!=='pass'&&(!Number.isInteger(b.choice)||!suspect||suspect===p))throw Error('Choose another player.')
    t.ballots[p.id]=b.op==='pass'?null:suspect.id
  }
  checkReady(r,now,b.op==='cut')
}
export function exchange(r,now){
  if(r.take.snapshots)return false
  return walk(r,now,id=>{
    const c=r.take.claims[id]
    return c?'Alibi · '+label(c.prop,c.detail):''
  })
}
export function tick(r,now){
  const t=r.take
  if(t.finished||r.paused||r.closed)return false
  if(now-r.since<950)return exchange(r,now)
  let changed=false
  const players=seats(r)
  for(const p of players.filter(p=>p.bot)){
    if(r.phase==='alibi'&&!t.claims[p.id]){botClaim(t,p);changed=true}
    if(atLocation(r.phase)&&!Object.hasOwn(t.responses,p.id)){t.responses[p.id]=answer();changed=true}
    if(r.phase==='accuse'&&!Object.hasOwn(t.ballots,p.id)){t.ballots[p.id]=botVote(t,p,players);changed=true}
  }
  // Only pass an actual claim or a player’s note, never invented testimony.
  changed=exchange(r,now)||changed
  if(t.snapshots||changed)return checkReady(r,now)||changed
  return false
}
export function view(r,p,now){
  const t=r.take,players=seats(r),first=r.phase==='alibi',killer=p.id===t.killer
  const name=id=>players.find(p=>p.id===id)?.name
  const submissions=first?t.claims:atLocation(r.phase)?t.responses:t.ballots
  const result={murder:true,scene:rooms[roomIndex(r)][1],finished:t.finished,answers:[],
    mine:{killer,submitted:Object.hasOwn(submissions,p.id),choices:[]}}
  result.story=stories[roomIndex(r)]
  if(t.snapshots){
    Object.assign(result,{snapshots:true,objects:t.objects,records:t.records.slice(),
      submittedCount:Object.keys(submissions).length})
    result.mine.object=t.cards[p.id].prop
    if(first)result.mine.choices=t.cards[p.id].choices
    if(atLocation(r.phase)&&result.mine.submitted)result.mine.answer=t.responses[p.id]
    if(t.finished)result.solvers=players.filter(q=>t.ballots[q.id]===t.killer).map(q=>q.name)
  }else{
    const clue=t.cards[t.owner],item=t.cards[p.id]||clue
    const path=trailView(r,p,now)
    if(path){result.trail=path.trail;result.mine.box=path.box}
    if(first)result.mine.choices=(killer?[0,1]:[item.detail]).map(d=>label(item.prop,d))
    else{
      result.clue={prop:props[clue.prop][0],detail:props[clue.prop][clue.detail+1]}
      result.claims=players.map(q=>{
        const c=t.claims[q.id]
        return {name:q.name,prop:props[c.prop][0],label:label(c.prop,c.detail)}
      })
    }
  }
  if(t.finished){
    result.killer=name(t.killer);result.accused=name(t.accused)||null
    result.caught=t.accused===t.killer
    result.votes=players.map(q=>({name:q.name,vote:name(t.ballots[q.id])||'Pass'}))
  }
  return result
}
export function publicMurder(show){
  const {mine,...shared}=show
  return shared
}
