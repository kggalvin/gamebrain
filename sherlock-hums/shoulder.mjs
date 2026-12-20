import {machines} from './cast-names.js?v=96dde2dd0d50'
// Over Your Shoulder. Each partnership lasts three rounds. The only inputs
// are button choices and the clock. A player's camera never enters the game.
import * as cast from './standins.mjs?v=96dde2dd0d50'

export const partnerNames=['Pip','Echo','Fig','Dot','Lux','Plum']
export const partnerLines={
  pack:'Pick a gift. Keep it secret.',
  huddle:'Quick. The humans are looking away.',
  trust:'Trust me. I brought you a present.',
  unmask:'Open the parcels.',
  finale:'Time for the final scores.'
}

// A secret object, a director's note, and a public-safe description of the
// mime. The recipient gets only that last cue if they need a text alternative.
const collections=[
  ['Contraband weather',[
    ['a sleepy volcano','Make the eruption a yawn.','Cup your hands, yawn, then burst your fingers skyward.'],
    ['a pocket tornado','Try to keep it in your pocket.','Spin one finger fast. Trap it in an imaginary pocket.'],
    ['a hiccuping cloud','Let your shoulders do the talking.','Puff out your cheeks. Jolt twice and wiggle rain down.']
  ]],
  ['The midnight kitchen',[
    ['a singing kettle','Save your highest note for the pour.','Hold one elbow up like a spout. Pucker and pour.'],
    ['a runaway pancake','Catch it before it hits the ceiling.','Flip an invisible pan. Look up and run after it.'],
    ['a jealous lemon','Squeeze every last feeling out.','Glare sideways. Twist both fists and make a sour face.']
  ]],
  ['The lost pet shop',[
    ['a shy peacock','Hide behind all that splendour.','Fan both hands behind your head. Hide your face.'],
    ['a clockwork mouse','Wind it up and watch it go.','Twist a tiny key. Twitch your nose and scurry away.'],
    ['a very heavy butterfly','Make each wingbeat a heroic effort.','Hook your thumbs. Flap both palms and slowly sink.']
  ]],
  ['Haunted luggage',[
    ['a hungry suitcase','Give the handles sharp teeth.','Open both arms like a lid. Snap at your sleeve.'],
    ['a haunted mirror','Let your reflection move first.','Frame your face. Watch your other hand wave on its own.'],
    ['a bottomless hat','Reach all the way to yesterday.','Lift something off your head. Plunge one arm into it.']
  ]],
  ['The miniature circus',[
    ['a tap-dancing spider','Give every finger a turn.','Walk eight fingers up your arm in a jaunty rhythm.'],
    ['a rubber trumpet','Let the final note stretch.','Blow into one fist. Pull the other hand far away.'],
    ['a floating elephant','Even the trunk is weightless.','Swing one arm from your nose. Rise onto tiptoe.']
  ]]
]
const phases={
  pack:[35,'mint','wonder','Pack a secret gift','Choose one gift in private. The shoulder crew will deliver it.','Take your partner’s suggestion or surprise them.'],
  huddle:[7,'lilac','suspicion','Behind your backs','The partners have left to swap parcels and forge labels.','At least one label is true and at least one is false.'],
  trust:[40,'amber',null,'Would your partner lie?','Everyone mimes at once. A text clue appears after eight seconds.','Mime your gift for its recipient. Watch your sender and judge your partner’s claim.'],
  unmask:[15,'coral','revolt','The parcels are open','Two points for reading a label correctly. One if your recipient got it right.','Check your receipt and see who fooled whom.'],
  finale:[0,'mint','recognition','Over Your Shoulder','','The partners take a bow.']
}
const seats=r=>r.players.filter(p=>!p.gone)
const roll=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n
function shuffle(list){
  const a=list.slice()
  for(let j=a.length-1;j>0;j--){
    const i=roll(j+1),tmp=a[j]
    a[j]=a[i];a[i]=tmp
  }
  return a
}
const gifts=t=>collections[t.themes[t.bar-1]][1]
const partner=(t,p)=>t.partners.find(q=>q.id===p.id)
const deck=(r)=>r.phase==='pack'?r.take.packed:r.take.votes
const ready=r=>seats(r).every(p=>Object.hasOwn(deck(r),p.id))
const decisions=['Trust','Call bluff']
function enter(r,now,phase){
  const t=r.take
  r.phase=phase;r.current='gift-'+r.round+'-'+(++t.step)
  r.since=now;r.focus=null
  r.wash=phases[phase][1];r.chant=phases[phase][2]
  for(const p of seats(r))p.advice=''
}
function pack(r,now){
  const t=r.take
  t.bar++;t.suggestions={};t.packed={};t.deliveries={};t.votes={};t.receipts=[]
  for(const p of seats(r))t.suggestions[p.id]=(partner(t,p).avatar+t.bar)%3
  enter(r,now,'pack')
}
export function begin(r,now){
  r.round++;r.paused=false
  const castOrder=shuffle((r.ink?machines:partnerNames).map((name,avatar)=>({name,avatar})))
  // Alternate the two silhouettes so even the smallest show features both.
  if(r.ink){
    const families=[[],[]]
    for(const q of castOrder)families[q.avatar%2].push(q)
    const first=castOrder[0].avatar%2
    for(let i=0;i<castOrder.length;i++)castOrder[i]=families[(first+i)%2].pop()
  }
  const partners=seats(r).map((p,i)=>{
    p.score=0;p.vote=null
    return {id:p.id,...castOrder[i]}
  })
  r.take={shoulder:true,partners,themes:shuffle(collections.map((_,i)=>i)).slice(0,3),
    bar:0,step:0,foiled:0,fooled:0,archive:[],finished:false}
  pack(r,now)
}

// A single cycle gives everyone one parcel from another seat. Partners
// whose advice was ignored are more likely to volunteer to lie. The pact
// still requires at least one honest partner and at least one forgery.
function conspire(r,now){
  const t=r.take,order=shuffle(seats(r))
  for(const p of order)t.packed[p.id]??=t.suggestions[p.id]
  const volunteers=order.filter(p=>roll(4)<(t.packed[p.id]===t.suggestions[p.id]?1:3))
  const liars=new Set(volunteers)
  if(!liars.size)liars.add(order[roll(order.length)])
  if(liars.size===order.length)liars.delete(order[roll(order.length)])
  t.deliveries={};t.votes={}
  for(const [i,p] of order.entries()){
    const sender=order[(i+1)%order.length]
    const actual=t.packed[sender.id]
    t.deliveries[p.id]={sender:sender.id,claim:liars.has(p)?(actual+1+roll(2))%3:actual}
  }
  enter(r,now,'huddle')
}

function unmask(r,now){
  const t=r.take,items=gifts(t),players=seats(r)
  const before=new Map(players.map(p=>[p,p.score]))
  t.receipts=players.map(p=>{
    const parcel=t.deliveries[p.id],sender=players.find(q=>q.id===parcel.sender)
    const actual=t.packed[sender.id],vote=t.votes[p.id]??-1
    const correct=vote===-1?null:(vote===0)===(actual===parcel.claim)
    if(correct){p.score+=2;sender.score++;t.foiled++}
    else if(correct===false)t.fooled++
    return {name:p.name,sender:sender.name,partner:partner(t,p).name,
      actual:items[actual][0],claim:items[parcel.claim][0],decision:decisions[vote]||'Pass',correct}
  })
  for(const [i,p] of players.entries())t.receipts[i].points=p.score-before.get(p)
  t.archive.push('','Delivery '+t.bar+' · '+collections[t.themes[t.bar-1]][0],
    ...t.receipts.map(q=>q.sender+' → '+q.name+' · '+q.actual+'. '+q.partner+' claimed '+q.claim+
      '. '+q.decision+(q.correct===null?'':q.correct?' (correct)':' (fooled)')+' · +'+q.points))
  enter(r,now,'unmask')
}
function advance(r,now){
  const t=r.take
  if(r.phase==='pack')conspire(r,now)
  else if(r.phase==='huddle')enter(r,now,'trust')
  else if(r.phase==='trust')unmask(r,now)
  else if(t.bar<t.themes.length)pack(r,now)
  else{t.finished=true;enter(r,now,'finale')}
}

// Re-address undelivered parcels if a player leaves. Invalidate votes and old
// turns together, since people may have been judging entirely different claims.
export function departed(r,now){
  const at=r.paused||now
  if(r.phase==='huddle'||r.phase==='trust')conspire(r,at)
  else if(r.phase==='pack'&&ready(r))conspire(r,at)
}
export function command(r,p,b,now){
  const t=r.take
  if(t.finished)throw Error('The parcels are open. Return to the lobby to play again.')
  if(b.op==='cut')return advance(r,now)
  if(!['pack','trust'].includes(r.phase)||Object.hasOwn(deck(r),p.id))throw Error('Wait for your next cue.')
  const packing=r.phase==='pack'
  const choice=b.op==='pass'?(packing?t.suggestions[p.id]:-1):b.choice
  if(b.op!=='pass'&&(!Number.isInteger(choice)||choice<0||choice>=(packing?3:2)))throw Error('Choose one of the cards.')
  deck(r)[p.id]=choice
  if(ready(r))advance(r,now)
}
function autoChoice(r,p){
  const t=r.take
  if(r.phase==='pack')return roll(3)?t.suggestions[p.id]:cast.conduct(p)%3
  // A stand-in sees the same mime description as a human. Sometimes it
  // misreads the scene. It never consults a truth flag or other votes.
  const {claim,sender}=t.deliveries[p.id],items=gifts(t)
  const clue=items[t.packed[sender]][2]
  const reading=cast.echo(p,items.findIndex(g=>g[2]===clue))
  return Number(reading!==claim)
}
export function tick(r,now){
  const t=r.take,age=now-r.since
  if(t.finished||r.paused||r.closed)return false
  if(age>=1000*phases[r.phase][0]){advance(r,now);return true}
  if(!['pack','trust'].includes(r.phase))return false
  let dirty=false
  for(const p of seats(r))if(p.bot&&!Object.hasOwn(deck(r),p.id)&&age>=3200+partner(t,p).avatar*350){
    deck(r)[p.id]=autoChoice(r,p);dirty=true
  }
  if(ready(r)){advance(r,now);return true}
  return dirty
}

function privateCard(r,p,now){
  const t=r.take,items=gifts(t),suggestion=t.suggestions[p.id]
  const packed=items[t.packed[p.id]]?.[0]||null
  if(r.phase==='pack')return {suggestion,tip:items[suggestion][1],packed}
  if(r.phase!=='trust')return null
  const parcel=t.deliveries[p.id],players=seats(r)
  const sender=players.find(q=>q.id===parcel.sender)
  const recipient=players.find(q=>t.deliveries[q.id].sender===p.id)
  return {sender:sender.name,recipient:recipient.name,packed,suggestion,
    mime:items[t.packed[p.id]][2],claim:items[parcel.claim][0],
    hint:sender.bot||(r.paused||now)-r.since>=8000?items[t.packed[sender.id]][2]:'',
    vote:decisions[t.votes[p.id]]||(t.votes[p.id]===-1?'Pass':null)}
}
export function view(r,p,now){
  const t=r.take,players=seats(r),packing=r.phase==='pack',reading=r.phase==='trust'
  const [duration,,,title,sub,task]=phases[r.phase]
  const answers=packing||reading?players.filter(q=>Object.hasOwn(deck(r),q.id)).map(q=>({name:q.name,line:'Ready'})):[]
  const result={shoulder:true,title,sub,task,line:partnerLines[r.phase],duration,
    progression:'Delivery '+t.bar+' / '+t.themes.length,bar:t.bar,limit:t.themes.length,
    partners:players.map(q=>partner(t,q)),away:r.phase==='huddle',mine:privateCard(r,p,now),
    choices:packing?gifts(t).map(g=>g[0]):reading?decisions:[],
    submitted:!(packing||reading)||Object.hasOwn(deck(r),p.id),answers,
    receipts:t.receipts,foiled:t.foiled,fooled:t.fooled,finished:t.finished,leak:''}
  if(packing)result.title=collections[t.themes[t.bar-1]][0]
  if(t.finished){
    const ranking=players.sort((a,b)=>b.score-a.score)
    const winners=ranking.filter(q=>q.score===ranking[0].score)
    result.sub=(winners.length>1?'Shared top score · ':'Top score · ')+winners.map(q=>q.name).join(', ')
    result.credits=[result.sub,t.foiled+' read correctly · '+t.fooled+' fooled us',
      ...ranking.map(q=>q.name+' & '+partner(t,q).name+' · '+q.score+' pts'),...t.archive]
  }
  return result
}
