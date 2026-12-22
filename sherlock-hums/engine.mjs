import {rooms,objects} from './scenes.mjs?v=cr2'
import * as film from './cinema.mjs?v=cr3'
import * as ants from './colony.mjs?v=fresh1'
import * as murder from './murder.mjs?v=witness1'
import {skins,chosen,choosing,clearItem,dressSet,startIntro,advanceIntro,giveFreeObject} from './overture.mjs'
// The Bureau never receives media. It responds to player choices, reactions and elapsed time.
import * as cast from './standins.mjs?v=fresh1'
import * as radio from './radio.mjs?v=fresh1'
import * as show from './takeover.mjs?v=fresh1'
import * as shoulder from './shoulder.mjs?v=fresh1'
import * as jam from './jam.mjs?v=995bac9b348a'
import {cases} from './cases.mjs?v=995bac9b348a'

// These programmes share turn tokens, timers and per-seat projections.
const programmes=new Map(Object.entries({murder,show,radio,shoulder,jam,film}))

export class Fault extends Error {
  constructor(message,status=400){super(message);this.status=status}
}
export const check=(ok,message='That move is no longer available.',status=400)=>{if(!ok)throw new Fault(message,status)}
export const text=(s,n=160)=>String(s??'').replace(/[<>\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/g,' ').trim().slice(0,n)
export const key=(bytes=18)=>[...crypto.getRandomValues(new Uint8Array(bytes))].map(b=>b.toString(16).padStart(2,'0')).join('')
const rnd=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n
const shuffled=a=>{a=a.slice();for(let j=a.length-1;j>0;j--){const k=rnd(j+1);[a[k],a[j]]=[a[j],a[k]]}return a}
const pick=a=>a[rnd(a.length)]
const alive=(p,now)=>!p.gone&&(p.bot||now-p.seen<55000)
const active=r=>r.players.find(p=>p.id===r.order?.[r.turn])
const hasVoted=p=>Number.isInteger(p.vote)
const crew=r=>r.players.filter(p=>!p.gone)
const human=r=>crew(r).filter(p=>!p.bot)
const caseOf=r=>cases[r.index]
const washes=['amber','lilac','mint','coral']
// The host arbitrates one copy of each object. Coordinates are fractions
// of the stage, independent of a guest's screen size.
const returnProp=clearItem
function moveProp(r,p,b){
  check(r.props&&objects.includes(b.item),'That prop is unavailable.')
  check(!r.take?.film||film.scripts[r.take.script].set!=='news','This set has no props.')
  if(r.intro)check(choosing(r)&&!r.paused&&skins[r.intro.skin].includes(b.item),'The objects are locked.')
  const item=r.props[b.item]
  check(item.rev===b.rev,'Someone moved it first.')
  const canDress=id=>id===p.id||crew(r).some(q=>q.id===id&&q.bot)
  check(!item.wearer||canDress(item.wearer),'That belongs to another player.')
  if(b.action==='wear'){
    check(canDress(b.wearer),'Choose yourself or an AI.')
    if(r.intro){
      const previous=chosen(r,b.wearer)
      if(previous&&previous!==b.item)returnProp(r.props[previous])
    }
    item.wearer=b.wearer;item.rev++
  }else if(b.action==='drop'){
    check([b.x,b.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1),'Keep it in the room.')
    item.x=b.x;item.y=b.y;item.wearer=null;item.rev++
  }else{
    check(b.action==='return')
    returnProp(item)
  }
}
function log(r,who,line){
  r.chat.push({who,line});r.chat=r.chat.slice(-32)
}
function seat(r,raw,bot=false,now){
  check(r.players.length<(r.ink?8:6),'Room full.')
  const name=text(raw,24)
  check(name,'Choose a screen name.')
  check(!r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()),'That name is taken. Try another.')
  const avatar=bot?cast.head(name,r.players):[0,1,2,3,4,5,6,7].find(n=>!r.players.some(p=>p.avatar===n))
  const p={id:key(6),token:key(),name,avatar,bot,seen:now,score:0}
  r.players.push(p)
  if(r.take?.ants)ants.enter(r,p,now)
  return p
}
export function add(r,name,now){
  check(r.phase==='lobby'||r.take?.ants,'This round has started.')
  check(!r.lock,'The host closed invitations.')
  return seat(r,name,false,now)
}
function addBot(r,now,requested){
  const list=cast.available(r.players,r.ink)
  const selected=requested==null?list[0]:list.find(q=>q.name===requested)
  check(selected,'Choose an available stand-in.')
  return seat(r,selected.name,true,now)
}
export function create(code,name,demo,now,format='mystery',ink=false,overture=false){
  const r={code,ink,format:'mystery',phase:'lobby',players:[],chat:[],lock:false,demo,paused:false,director:true,lights:true,autoTwist:true,round:0,turn:0,index:0,brain:{},serial:0}
  if(ink)r.props=Object.fromEntries(objects.map(key=>[key,{wearer:null,x:null,y:null,rev:0}]))
  const p=seat(r,name,false,now);r.host=p.id
  if(format==='ants'){
    r.format=format
    if(demo)for(let i=0;i<3;i++)addBot(r,now)
    ants.begin(r,now)
    return {r,p}
  }
  if(programmes.has(format))r.format=format
  if(overture&&ink&&r.format==='murder'){
    r.overture=true
    dressSet(r)
    if(demo)for(let i=0;i<3;i++)addBot(r,now)
    return {r,p}
  }
  if(demo){addBot(r,now);if(r.format==='show')addBot(r,now);begin(r,now)}
  return {r,p}
}
// A small multi-armed bandit. Each twist earns a reward for a completed
// performance and human applause. Explore often so a crowd favourite can lose.
function direct(r){
  const options=[0,1,2,3].filter(k=>k!==r.lastTwist)
  const quality=k=>{
    const [credit,n]=r.brain[k]||[0,0]
    return (1+credit)/(2+n)+.26*Math.sqrt(Math.log(2+r.serial)/(n+1))
  }
  return rnd(5)===0?pick(options):shuffled(options).sort((a,b)=>quality(b)-quality(a))[0]
}
function choose(r,now){
  r.phase='choose';r.since=now;r.serial++;r.wash=pick(washes.filter(x=>x!==r.wash))
  r.kind=null;r.clapped=[];r.applause=[];r.response='';r.twist=direct(r);r.extra=null
  r.clue=r.proofs[r.turn%3];r.current=key(5)
  for(const p of r.players)p.advice=''
}
function begin(r,now){
  check(r.phase==='lobby')
  if(r.format==='murder'){
    const target=r.players.length===1||r.demo?4:3
    while(crew(r).length<target)addBot(r,now)
  }
  check(crew(r).length>=2&&crew(r).length<=(r.ink?8:6),'Invite a friend or add a guest first.')
  check(crew(r).every(p=>alive(p,now)),'Wait for people to reconnect or remove their seats.')
  if(r.intro)return startIntro(r,now)
  if(programmes.has(r.format))return programmes.get(r.format).begin(r,now)
  r.round++;r.solution=rnd(4);r.proofs=shuffled([0,1,2,3].filter(i=>i!==r.solution))
  r.order=shuffled(crew(r).map(p=>p.id))
  if(r.demo||human(r).length===1)r.order.sort((a,b)=>Number(a!==r.host)-Number(b!==r.host))
  r.turn=0;r.evidence=[];r.used={truth:[],dare:[]};r.prompts={truth:shuffled([0,1,2,3]),dare:shuffled([0,1,2,3])}
  for(const p of crew(r)){p.vote=null;p.score=0}
  log(r,'Bureau','Case '+r.round+' · '+caseOf(r).title)
  choose(r,now)
}
function act(r,kind,now){
  check(['truth','dare'].includes(kind))
  r.kind=kind;r.phase='act';r.since=now
  const p=active(r)
  r.used??={truth:[],dare:[]}
  if(p.bot){
    r.promptIndex=cast.performance(p,r.used[kind])
  }else r.promptIndex=r.prompts[kind][r.turn%4]
  r.used[kind].push(r.promptIndex)
  r.applause=crew(r).filter(q=>q.bot&&q!==p&&cast.applause(q)).map(q=>q.id)
}
function conclude(r,now){
  r.phase='reveal';r.since=now;r.paused=false
  for(const p of crew(r))if(p.vote===r.solution)p.score+=3
  log(r,'Bureau','The culprit was '+caseOf(r).suspects[r.solution].name+'.')
}
function finish(r,now,pass){
  const p=active(r)
  if(!pass){
    p.score+=1+r.clapped.length
    log(r,'Bureau',p.name+' earned '+(1+r.clapped.length)+' approval'+(r.clapped.length?' with applause.':'.'))
  }else log(r,'Bureau',p.name+' passed. The evidence still counts.')
  if(r.kind){
    const b=r.brain[r.twist]??=[0,0]
    // Keep simulated applause out of the human feedback signal.
    const audience=human(r).filter(q=>q!==p)
    const applause=audience.filter(q=>r.clapped.includes(q.id)).length
    b[0]+=pass?0:.5+.5*applause/Math.max(1,audience.length);b[1]++
    r.lastTwist=r.twist
  }
  if(!r.evidence.includes(r.clue))r.evidence.push(r.clue)
  do{r.turn++}while(r.turn<r.order.length&&active(r).gone)
  if(r.turn<r.order.length){choose(r,now);return}
  r.phase='vote';r.current=key(5);r.evidence=[...r.proofs];r.since=now
  for(const q of crew(r)){q.advice='';if(q.bot)q.vote=cast.ballot(q,r.evidence)}
  if(human(r).every(hasVoted))conclude(r,now)
}
function extra(r){
  r.extra=pick([0,1,2,3].filter(k=>k!==r.twist));r.wash=pick(washes.filter(k=>k!==r.wash))
}
// A three-part script can borrow a voice without changing the regular cast.
function releaseStandIn(r){
  const id=r.take?.film&&r.take.standIn
  if(!id)return
  for(const prop of Object.values(r.props||{}))if(prop.wearer===id)returnProp(prop)
  r.players=r.players.filter(q=>q.id!==id)
  delete r.take.standIn
}
function reset(r){
  delete r.colony
  delete r.cues
  delete r.response
  releaseStandIn(r)
  r.players=crew(r);r.hum=null;r.note=null;r.turn=0;r.chat=[];r.phase='lobby';r.paused=false;r.current=null;r.order=null;r.take=null;r.focus=null;r.chant=null;r.evidence=[]
  for(const p of r.players){p.vote=null;p.score=0;p.advice=''}
  r.index=(r.index+1)%cases.length
  dressSet(r)
}
function depart(r,p,now){
  p.gone=true;p.token=null
  for(const item of Object.values(r.props||{}))if(item.wearer===p.id)returnProp(item)
  if(r.phase==='lobby')r.players=crew(r)
  if(r.host===p.id){r.closed=true;return}
  if(!r.host){r.closed=true;return}
  if(r.take?.ants){
    r.players=crew(r)
    r.colony.ants=r.colony.ants.filter(a=>a.id!==p.id)
    return
  }
  const needsPartner=r.take?.music||((r.take?.shoulder||r.take?.jam)&&!r.take.finished)
  if(crew(r).length<2&&(needsPartner||p.bot&&!['lobby','reveal'].includes(r.phase)&&!r.take?.finished)){reset(r);return}
  if(r.take?.film||r.take?.murder||(r.intro&&r.phase!=='lobby')){reset(r);log(r,'Bureau','Cast changed. Deal again.');return}
  if(r.take)programmes.get(r.format).departed?.(r,now)
  if(['choose','act'].includes(r.phase)&&active(r)===p)finish(r,r.paused||now,true)
  if(r.phase==='vote'&&human(r).every(hasVoted))conclude(r,now)
}
export function tick(r,now){
  if(r.intro&&!r.take)return advanceIntro(r,now,murder.begin)
  if(r.take?.ants&&!r.closed)return ants.tick(r,now)
  if(r.take&&!r.paused&&!r.closed)return !!programmes.get(r.format).tick(r,now)
  if(r.paused||r.closed||!['choose','act'].includes(r.phase))return false
  const p=active(r),age=now-r.since
  let applause=false
  if(r.phase==='act'&&age>=1700&&r.applause?.length){
    for(const id of r.applause)if(crew(r).some(q=>q.id===id))r.clapped.push(id)
    r.applause=[];applause=true
  }
  if(p.bot&&r.phase==='choose'&&age>1600)act(r,cast.selectKind(p),now)
  else if(p.bot&&r.phase==='act'&&age>6500)finish(r,now,false)
  else if(!alive(p,now)&&age>55000)finish(r,now,true)
  else if(r.phase==='act'&&age>15500&&r.autoTwist&&r.extra==null)extra(r)
  else return applause
  return true
}
function currentCues(r){
  return r.cues&&r.cues.turn===r.current&&r.cues.phase===r.phase?r.cues.lines:[]
}
export function change(r,p,b,now){
  const cmd=b.op
  const host=()=>check(p.id===r.host,'Only the host can do that.',403)
  const step=()=>check(!r.paused&&b.turn===r.current,'That turn has ended or is paused.')
  if(r.take?.ants){
    if(cmd==='bot'){host();addBot(r,now);return}
    check(['ant','remove','leave','say'].includes(cmd)||cmd==='settings'&&b.setting==='lock')
  }
  if(cmd==='cue'){
    host()
    // A phase can change without a new turn in the truth-or-dare format.
    if(!r.current||r.current!==b.turn||r.phase!==b.phase||r.paused||r.take?.finished)return
    if((b.setting??-1)!==(r.setting??-1))return
    check(['murder','mystery','radio','shoulder','show'].includes(r.format))
    const lines=currentCues(r),line=text(b.line,220)
    if(!line||lines.some(q=>q.speaker===b.speaker||q.line===line))return
    if(b.speaker!=='desk'){
      const bot=crew(r).find(q=>q.bot&&q.id===b.speaker)
      if(!bot)return
      if(r.format==='show')show.perform(r,bot,line,now)
      else{
        check(r.format==='mystery'&&r.phase==='act'&&bot===active(r))
        r.response=line
        log(r,bot.name,line)
      }
    }
    r.cues={turn:r.current,phase:r.phase,lines:[...lines,{speaker:b.speaker,line}]}
    return
  }
  if(cmd==='setRoom'){
    host()
    if(r.intro)check(r.phase==='lobby','Finish the case before changing sets.')
    check(r.props&&Number.isInteger(b.setting)&&b.setting>=-1&&b.setting<rooms.length)
    if(r.intro&&r.setting===b.setting)return
    if((r.setting??-1)!==b.setting){
      delete r.cues
      delete r.response
    }
    r.setting=b.setting
    if(r.overture&&r.phase==='lobby')dressSet(r,b.setting)
    murder.startTrail(r,now)
    return
  }
  if(cmd==='ant'){
    step();check(r.colony&&(r.take?.murder||r.take?.ants))
    if(r.take.ants)ants.tick(r,now)
    else murder.exchange(r,now)
    try{ants.carry(r,p,b)}catch(e){throw new Fault(e.message)}
    return
  }
  if(cmd==='perch'){
    const partner=r.take?.shoulder&&r.take.partners.find(q=>q.id===p.id)
    check(partner&&typeof b.left==='boolean')
    partner.mirrorLeft=b.left
    return
  }
  if(cmd==='prop'){
    moveProp(r,p,b)
    if(choosing(r))advanceIntro(r,now,murder.begin)
    return
  }
  if(cmd==='fillObjects'){
    host();step()
    check(r.intro&&r.phase==='objects')
    for(const guest of crew(r))giveFreeObject(r,guest)
    advanceIntro(r,now,murder.begin)
    return
  }
  if(cmd==='resetProps'){
    host()
    check(!r.intro||r.phase==='lobby')
    for(const item of Object.values(r.props||{}))returnProp(item)
    return
  }
  if(cmd==='mask'){check(['none','oracle','star','ghost'].includes(b.mask));p.mask=b.mask;return}
  if(cmd==='note'){
    check([55,57,59,62,64].includes(b.pitch))
    check(!p.noteTime||now-p.noteTime>180,'One note at a time.')
    p.noteTime=now;r.note={pitch:b.pitch,by:p.id,at:now};return
  }
  if(cmd==='invoke'){
    check(['recognition','wonder','revolt','grief','suspicion'].includes(b.kind))
    check(!r.hum||now-r.hum.at>=4500,'Let the chorus breathe.')
    r.hum={kind:b.kind,at:now,by:p.id};return
  }
  if(cmd==='switchGame'){
    host()
    check(b.format==='mystery'||programmes.has(b.format))
    reset(r);r.format=b.format;dressSet(r)
    if(b.add)addBot(r,now,b.add)
    if(b.start===true){
      if(crew(r).length===1)addBot(r,now)
      begin(r,now)
    }
    return
  }
  if(r.take&&(['submit','cut','pass'].includes(cmd)||(r.take.film&&cmd==='hair'))){
    step();if(cmd==='cut')host()
    if(cmd==='cut'&&r.intro&&r.take.finished)return reset(r)
    try{programmes.get(r.format).command(r,p,b,now)}catch(e){throw new Fault(e.message)}
    if(r.take?.film&&cmd==='cut'&&b.action==='select'){
      const size=film.scripts[r.take.script].roles.length
      if(size===2)releaseStandIn(r)
      if(crew(r).length<size)r.take.standIn=addBot(r,now).id
      r.take.offset%=crew(r).length
    }
    return
  }
  if(cmd==='leave'){depart(r,p,now);return}
  if(cmd==='say'){const msg=text(b.line,240);check(msg,'Write a message first.');log(r,p.name,msg);return}
  if(cmd==='ballot'){
    step();check(r.phase==='vote'&&!hasVoted(p)&&Number.isInteger(b.choice)&&b.choice>=0&&b.choice<4)
    p.vote=b.choice;if(human(r).every(hasVoted))conclude(r,now)
    return
  }
  if(['pick','done','pass','clap','twist'].includes(cmd)){
    step();const actor=active(r)
    check(['act','choose'].includes(r.phase))
    if(cmd==='clap'){check(actor!==p&&r.phase==='act'&&!r.clapped.includes(p.id));r.clapped.push(p.id);return}
    if(cmd==='twist'){check(actor!==p&&r.phase==='act'&&r.extra==null&&r.autoTwist);extra(r);return}
    check(actor===p,'It’s someone else’s turn.')
    if(cmd==='pass'){finish(r,now,true);return}
    if(cmd==='pick'){check(r.phase==='choose');act(r,b.kind,now);return}
    check(r.phase==='act')
    if(text(b.line))log(r,p.name,text(b.line,240))
    finish(r,now,false);return
  }
  host()
  if(cmd==='settings'){
    check(['lock','lights','director','autoTwist'].includes(b.setting));r[b.setting]=!!b.on;return
  }
  if(cmd==='remove'){const q=crew(r).find(t=>t.id===b.id);check(q&&q!==p);depart(r,q,now);return}
  if(cmd==='reset'){reset(r);return}
  if(r.phase==='lobby'){
    if(cmd==='format'){check(b.format==='mystery'||programmes.has(b.format));r.format=b.format;dressSet(r);return}
    if(cmd==='select'){check(Number.isInteger(b.index)&&cases[b.index]);r.index=b.index;return}
    if(cmd==='start'){
      if(crew(r).length===1&&b.fill===true)addBot(r,now,b.persona)
      begin(r,now);return
    }
    if(cmd==='bot'){addBot(r,now,b.persona);return}
  }
  if(cmd==='pause'){
    check(r.take||r.intro?.start!=null||['choose','act','vote'].includes(r.phase))
    if(r.paused&&r.intro&&!r.take){
      r.intro.start+=now-r.paused
      if(r.intro.scare!==null)r.intro.scare+=now-r.paused
    }
    if(r.colony){
      if(r.paused)r.colony.time+=now-r.paused
      else murder.exchange(r,now)
    }
    if(r.paused){r.since+=now-r.paused;r.paused=false}else r.paused=now
    return
  }
  if(cmd==='skip'){step();check(['act','choose'].includes(r.phase));finish(r,now,true);return}
  if(cmd==='reveal'){step();check(r.phase==='vote');conclude(r,now);return}
  check(false)
}
export function view(r,p,now){
  const c=caseOf(r),actor=active(r),live=['choose','act'].includes(r.phase),acting=r.phase==='act',end=r.phase==='reveal'
  const proof=i=>({index:i,body:c.evidence[i]})
  const farm=r.take?.ants
  return {
    ...(r.intro?{intro:{...r.intro,...(r.paused&&!r.take?{
      start:r.intro.start+now-r.paused,scare:r.intro.scare===null?null:r.intro.scare+now-r.paused
    }:{})}}:{}),
    cues:currentCues(r),format:r.format,setting:r.setting??-1,props:r.props&&structuredClone(r.props),capacity:r.ink?8:6,show:farm?ants.view(r,p,now):r.take?{...programmes.get(r.format).view(r,p,now),featured:r.focus}:null,
    at:r.since||now,now,note:r.note&&now-r.note.at<1600?r.note:null,hum:r.hum&&now-r.hum.at<6000?r.hum:null,chant:r.take?r.chant:({choose:'suspicion',act:r.extra==null?'wonder':'revolt',vote:'grief',reveal:'recognition'})[r.phase],
    code:r.code,me:p.id,host:r.host,demo:r.demo,chat:r.chat,phase:r.phase,round:r.round,
    standins:r.host===p.id&&crew(r).length<(r.ink?8:6)?cast.available(crew(r),r.ink):[],
    players:crew(r).map(q=>({id:q.id,name:q.name,bot:q.bot,style:q.bot?cast.style(q):null,online:alive(q,now),avatar:q.avatar,
      mask:q.mask||'none',score:q.score,voted:hasVoted(q),vote:end||q===p?q.vote:null})),
    config:{director:r.director,lights:r.lights,lock:r.lock,autoTwist:r.autoTwist},
    case:farm?null:{title:c.title,intro:c.intro,suspects:c.suspects,question:c.question,index:r.index},
    cases:farm?[]:cases.map(q=>q.title),answer:end?r.solution:null,advice:p.advice||'',
    turn:r.current,number:Math.min(r.turn+1,r.order?.length||0),total:r.order?.length,actor:live?actor?.id:null,
    elapsed:live||r.take?Math.max(0,Math.floor(((r.paused||now)-r.since)/1000)):0,paused:!!r.paused,
    wash:(acting||r.take)&&r.lights?r.wash:'amber',focus:r.director?(r.take?r.focus:live?actor.id:null):null,
    evidence:(r.evidence||[]).map(proof),secret:acting&&actor===p?proof(r.clue):null,
    act:acting?{kind:r.kind,prompt:c[r.kind+'s'][r.promptIndex],twist:c.twists[r.twist],
      extra:r.extra==null?'':c.twists[r.extra],claps:r.clapped.length,clapped:r.clapped.includes(p.id),
      cheering:crew(r).filter(q=>q.bot&&r.clapped.includes(q.id)).map(q=>q.id),
      response:actor.bot?r.response||'':''}:null
  }
}
