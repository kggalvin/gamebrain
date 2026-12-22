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
function shuffled(values){
  const out=values.slice()
  for(let i=out.length-1;i>0;i--){
    const j=roll(i+1)
    ;[out[i],out[j]]=[out[j],out[i]]
  }
  return out
}
const photo=(a,b)=>roll(2)?[a,b]:[b,a]

function dealPhotos(r,players,killer){
  // Capture every object before the blackout clears the public wearers.
  const objects=players.map(q=>chosen(r,q.id))
  const cards=Object.fromEntries(players.map((q,i)=>[q.id,{prop:objects[i],choices:[]}]))
  const innocent=shuffled(players.filter(q=>q!==killer).map(q=>cards[q.id]))
  const culprit=cards[killer.id]
  // A shuffled cycle uses every decoy once. Nobody sees their own object
  // beside the murderer's and solves the case before sharing evidence.
  for(const [i,card] of innocent.entries()){
    const next=innocent[(i+1)%innocent.length]
    card.choices.push(photo(culprit.prop,next.prop))
    for(const other of innocent.slice(i+1))culprit.choices.push(photo(card.prop,other.prop))
  }
  // With only three guests all objects would tie at two appearances.
  // A second true photograph of each pair makes the counts 4, 3, 3.
  const extra=players.length===3?innocent.map(card=>photo(card.prop,culprit.prop)):[]
  return {snapshots:true,objects,cards,extra,photos:[],needed:innocent.length+extra.length}
}
function publishPhotos(t){
  t.photos=shuffled([...Object.values(t.claims),...t.extra])
  t.fakeIndex=t.photos.findIndex(pair=>!pair.includes(t.cards[t.killer].prop))
}
function photoVote(t,p,players){
  const humans=players.filter(q=>!q.bot)
  if(humans.length===1&&humans[0].id!==t.killer)return null
  // Bots see a sample of public evidence, never the answer or forgery flag.
  const sample=shuffled(t.photos).slice(0,2).flat()
  const counts=t.objects.map((prop,i)=>players[i]===p?-1:sample.filter(x=>x===prop).length)
  const best=Math.max(...counts)
  return pick(players.filter((q,i)=>counts[i]===best)).id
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
  if(r.intro)Object.assign(r.take,dealPhotos(r,players,killer))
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
function botClaim(t,p){
  if(t.snapshots){
    t.claims[p.id]=pick(t.cards[p.id].choices)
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
function checkReady(r,now){
  const t=r.take,players=seats(r)
  if(r.phase==='alibi'&&players.every(p=>t.claims[p.id])){
    if(t.snapshots)publishPhotos(t)
    enter(r,'accuse',now)
  }
  if(r.phase==='accuse'&&players.every(p=>Object.hasOwn(t.ballots,p.id)))conclude(r,now)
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
      if(r.phase==='accuse')t.ballots[q.id]??=null
    }
  }else if(r.phase==='alibi'){
    if(t.claims[p.id])throw Error('Already sealed.')
    if(t.snapshots){
      const options=t.cards[p.id].choices
      const choice=b.op==='pass'?roll(options.length):b.choice
      if(!Number.isInteger(choice)||choice<0||choice>=options.length)throw Error('Choose a photograph.')
      t.claims[p.id]=options[choice]
    }else{
      const choice=b.op==='pass'?roll(2):b.choice
      if(b.op!=='pass'&&choice!==0&&!(p.id===t.killer&&choice===1))throw Error('Pick an alibi.')
      testimony(t,p,choice)
    }
  }else{
    if(Object.hasOwn(t.ballots,p.id))throw Error('Already voted.')
    const suspect=players[b.choice]
    if(b.op!=='pass'&&(!Number.isInteger(b.choice)||!suspect||suspect===p))throw Error('Choose another player.')
    t.ballots[p.id]=b.op==='pass'?null:suspect.id
  }
  checkReady(r,now)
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
    if(r.phase==='accuse'&&!Object.hasOwn(t.ballots,p.id)){t.ballots[p.id]=botVote(t,p,players);changed=true}
  }
  // Only pass an actual claim or a player’s note, never invented testimony.
  changed=exchange(r,now)||changed
  if(changed)checkReady(r,now)
  return changed
}
export function view(r,p,now){
  const t=r.take,players=seats(r),first=r.phase==='alibi',killer=p.id===t.killer
  const name=id=>players.find(p=>p.id===id)?.name
  const submissions=first?t.claims:t.ballots
  const result={murder:true,scene:rooms[roomIndex(r)][1],finished:t.finished,answers:[],
    mine:{killer,submitted:Object.hasOwn(submissions,p.id),choices:[]}}
  result.story=stories[roomIndex(r)]
  if(t.snapshots){
    Object.assign(result,{snapshots:true,objects:t.objects,photos:t.photos,needed:t.needed,
      submittedCount:Object.keys(submissions).length})
    result.mine.object=t.cards[p.id].prop
    if(first)result.mine.choices=t.cards[p.id].choices
    if(t.finished)result.fakeIndex=t.fakeIndex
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
