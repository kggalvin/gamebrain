import {defaults,presets,routes} from './routes.mjs?v=307e5605548a'

// Each seat reserves two slots, even when its second hand is absent. A
// manual string can wait for a hand without accidentally following another.
const maxHands=16
export const maxStrings=5*maxHands/2
const pairs=new Map()
for(let a=1;a<=maxHands;a++){
  for(let b=a+1;b<=maxHands;b++)pairs.set(a+':'+b,[a-1,b-1])
}
export function validCircleRule(r){
  if(!r||!presets.includes(r.mode)||typeof r.swap!=='boolean'||
     !Array.isArray(r.picks)||r.picks.length!==5)return false
  for(const p of r.picks)if(p!=='auto'&&p!=='off'&&!pairs.has(p))return false
  return true
}

// Match opposite hands in circular order. Swap turns the far half one
// place. With an odd count the middle hand plays twice, and Swap moves
// that role one seat along the ring. Never duplicate a whole pair.
function across(ring,swap){
  const n=ring.length,half=Math.floor(n/2)
  if(n%2){
    const start=swap?1:0
    return Array.from({length:half+1},(_,j)=>[ring[j+start],ring[(j+start+half)%n]])
  }
  // With four hands, turning the far half could join both hands of
  // the middle player. Use the two adjacent pairs in that case.
  if(swap&&n===4&&Math.floor(ring[1]/2)===Math.floor(ring[2]/2)){
    return [[ring[0],ring[1]],[ring[2],ring[3]]]
  }
  return ring.slice(0,half).map((id,i)=>[id,ring[half+(i+half-Number(swap))%half]])
}

export function circleRoutes(hands,rule=defaults()){
  if(!Array.isArray(hands)||hands.length>maxHands||hands.length%2||!validCircleRule(rule))return []
  const ring=[],seats=[]
  for(let i=0;i<hands.length;i+=2){
    if(hands[i]||hands[i+1])seats.push(i,i+1)
    if(hands[i])ring.push(i)
    if(hands[i+1])ring.push(i+1)
  }
  if(ring.length<2)return []
  // Preserve the original duet's asymmetric two-against-one and Split
  // behavior even if silent seats sit between these two players.
  const duet=seats.length===4?routes(seats.map(i=>hands[i]),{
    ...rule,mode:rule.mode==='custom'?'pairs':rule.mode
  }):null
  const out=[]
  const main=across(ring,rule.swap)
  const alternate=rule.mode==='split'?across(ring,!rule.swap):null
  for(let f=0;f<5;f++){
    const pick=rule.mode==='custom'?rule.picks[f]:'auto'
    if(pick==='off')continue
    if(pick!=='auto'){
      const [a,b]=pairs.get(pick)
      if(hands[a]&&hands[b])out.push([a,f,b,f])
    }else if(duet){
      for(const [a,k,b,g] of duet)if(k===f)out.push([seats[a],f,seats[b],g])
    }else if(alternate&&f===2){
      for(let i=0;i<ring.length;i+=2)out.push([ring[i],f,ring[(i+1)%ring.length],f])
    }else{
      for(const [a,b] of alternate&&f>2?alternate:main)out.push([a,f,b,rule.mode==='reverse'?4-f:f])
    }
  }
  return out
}
