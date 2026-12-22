import {chosen,exhibits} from './overture.mjs'
import {startTrail,carry,walk,trailView} from './colony.mjs?v=fresh1'
export {startTrail,carry}
import {rooms,roomIndex,stories} from './scenes.mjs?v=307e5605548a'
// One killing, two claims to one prop, one sealed ballot.
// Only the host stores the deal. AI votes use testimony and the public clue.
const props=[
 ['key','brass','silver'],['glove','lace','leather'],['rose','red','white'],
 ['cane','ivory','ebony'],['watch','gold','steel'],['fan','silk','paper'],
 ['scarf','striped','plain'],['ring','ruby','pearl']
]
const roll=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n
const pick=a=>a[roll(a.length)]
const seats=r=>r.players.filter(p=>!p.gone)
const evidence=prop=>typeof prop==='string'?exhibits[prop]:props[prop]
const label=(prop,detail)=>evidence(prop)[detail+1]+' '+evidence(prop)[0]
function enter(r,phase,now){
  r.phase=phase;r.since=now;r.current='murder-'+r.round+'-'+phase
  r.focus=null;r.chant=null;r.wash=phase==='verdict'?'coral':'amber'
}
export function begin(r,now){
  const players=seats(r),bots=players.filter(p=>p.bot)
  // Give a solo newcomer a solvable first case, then a turn to lie.
  const completed=r.casesPlayed||0
  const tutorial=r.demo&&completed===0&&bots.length>0
  const killer=tutorial?pick(bots):r.demo&&completed===1?players.find(p=>p.id===r.host):pick(players)
  const deck=props.map((_,i)=>i),cards={}
  for(const p of players){
    p.score=0;p.vote=null;p.advice=''
    if(p!==killer)cards[p.id]={prop:r.intro?chosen(r,p.id):deck.splice(roll(deck.length),1)[0],detail:roll(2)}
  }
  const owner=pick(players.filter(p=>p!==killer))
  r.round++;r.paused=false
  r.take={murder:true,tutorial,killer:killer.id,owner:owner.id,cards,
    claims:{},ballots:{},finished:false}
  startTrail(r,now)
  enter(r,'alibi',now)
}
function testimony(t,p,choice){
  const item=t.cards[p.id]||t.cards[t.owner]
  t.claims[p.id]={prop:item.prop,detail:p.id===t.killer?choice:item.detail}
}
function botClaim(t,p){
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
  if(r.phase==='alibi'&&players.every(p=>t.claims[p.id]))enter(r,'accuse',now)
  if(r.phase==='accuse'&&players.every(p=>Object.hasOwn(t.ballots,p.id)))conclude(r,now)
}
function botVote(t,p,players){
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
    const choice=b.op==='pass'?roll(2):b.choice
    if(b.op!=='pass'&&choice!==0&&!(p.id===t.killer&&choice===1))throw Error('Pick an alibi.')
    testimony(t,p,choice)
  }else{
    if(Object.hasOwn(t.ballots,p.id))throw Error('Already voted.')
    const suspect=players[b.choice]
    if(b.op!=='pass'&&(!Number.isInteger(b.choice)||!suspect||suspect===p))throw Error('Choose another player.')
    t.ballots[p.id]=b.op==='pass'?null:suspect.id
  }
  checkReady(r,now)
}
export function exchange(r,now){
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
  const clue=t.cards[t.owner],item=t.cards[p.id]||clue
  const result={murder:true,scene:rooms[roomIndex(r)][1],finished:t.finished,answers:[],
    mine:{killer,submitted:first?!!t.claims[p.id]:Object.hasOwn(t.ballots,p.id),
      choices:first?(killer?[0,1]:[item.detail]).map(d=>label(item.prop,d)):[]}}
  result.story=stories[roomIndex(r)]
  const path=trailView(r,p,now)
  if(path){result.trail=path.trail;result.mine.box=path.box}
  if(!first){
    result.clue={prop:evidence(clue.prop)[0],detail:evidence(clue.prop)[clue.detail+1]}
    result.claims=players.map(q=>{
      const c=t.claims[q.id]
      return {name:q.name,prop:evidence(c.prop)[0],label:label(c.prop,c.detail)}
    })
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
