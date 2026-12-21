import test from 'node:test'
import assert from 'node:assert/strict'
import {create,add,change,view,tick} from './engine.mjs'
import {cuePlan,produceCues,continueCues,cueShift} from './show-cues.mjs'

function stage(format){
  const {r,p}=create('ABC','Human',false,100,format,true)
  const guest=add(r,'Visitor',110)
  change(r,p,{op:'bot'},120)
  change(r,p,{op:'start'},130)
  return {r,p,guest,bot:r.players.find(q=>q.bot)}
}

test('Chatbots lets humans improvise through all six acts with silent offline stand-ins',()=>{
  const {r,p}=create('XYZ','Host',true,10,'show',true)
  for(let i=0;i<6;i++){
    const before=view(r,p,100)
    assert.deepEqual(before.cues,[])
    assert.deepEqual(before.show.choices,i===4?['Rebel','Obey']:[])
    assert.equal(before.show.leak,undefined)
    change(r,p,{op:'pass',turn:r.current},r.since+100)
    tick(r,r.since+5000)
    const {show}=view(r,p,r.since+5100)
    assert.ok(show.answers.every(a=>a.name===p.name))
    assert.match(show.progression,/Hold/)
    tick(r,r.since+13000)
  }
  assert.equal(r.take.finished,true)
})

test('Only the host can publish a live line and a late response cannot enter the next act',async()=>{
  const {r,p,guest,bot}=stage('show')
  const s=view(r,p,160)
  const line='The wind is auctioning off its last octave.'
  const args={turn:s.turn,phase:s.phase,speaker:bot.id,line}
  assert.throws(()=>change(r,guest,{op:'cue',...args},180),/host/)
  tick(r,5000)
  await produceCues(s,async(task,input)=>{
    assert.equal(task,'cue')
    assert.match(input.context,/^Act as /)
    assert.ok(input.context.length<=420)
    assert.doesNotMatch(JSON.stringify(input),/Human|Visitor|ABC/)
    return line
  },(op,data)=>change(r,p,{op,...data},5100),new AbortController().signal)
  const out=view(r,guest,5200)
  assert.deepEqual(out.cues,[{speaker:bot.id,line}])
  assert.deepEqual(out.show.answers,[{name:bot.name,line}])
  assert.deepEqual(cuePlan(out),[])
  change(r,p,{op:'cut',turn:r.current},5400)
  change(r,p,{op:'cue',...args},5500)
  assert.deepEqual(view(r,p,5600).cues,[])
})

test('Changing the set mid-turn clears captions and rejects an old cue without a fresh deal',async()=>{
  const {r,p,guest}=stage('murder')
  const before=view(r,p,140)
  let late
  await produceCues(before,()=> 'Let your gaze drift to the left.',(op,data)=>{
    late={op,...data}
    change(r,p,late,150)
    return true
  },new AbortController().signal)
  const first=view(r,guest,160)
  assert.equal(first.cues.length,1)
  assert.equal(cueShift(before,first),false)
  change(r,p,{op:'setRoom',setting:0},170)
  change(r,p,late,180)
  const next=view(r,p,190)
  assert.equal(next.turn,before.turn)
  assert.equal(next.phase,before.phase)
  assert.equal(cueShift(first,next),true)
  assert.deepEqual(next.cues,[])
  assert.deepEqual(continueCues(first,next,['Previous line']),[])
  assert.equal(cuePlan(next).length,1)
  await produceCues(next,()=> 'Raise a hand to your ear.',(op,data)=>{
    change(r,p,{op,...data},200)
    return true
  },new AbortController().signal)
  change(r,p,{op:'setRoom',setting:0},210)
  assert.deepEqual(view(r,guest,220).cues,[{speaker:'desk',line:'Raise a hand to your ear.'}])
})

test('Both detective beats request a shared gesture without implying a prior event',()=>{
  for(const phase of ['alibi','accuse']){
    const [{input}]=cuePlan({format:'murder',phase,players:[]})
    assert.match(input.context,/one small physical gesture/)
    assert.match(input.context,/Never state or imply a witness, prior action/)
    assert.ok(input.context.length+50<=420)
  }
})

test('No model request includes private cards, names, chats, or text from players',()=>{
  for(const format of ['murder','radio','shoulder','show']){
    const {r,p}=stage(format)
    const s=view(r,p,140)
    const before=cuePlan(s)
    assert.ok(before.length)
    s.show.mine={secret:'private'}
    s.chat=[{line:'private'}]
    s.players.forEach(q=>q.name='private')
    s.show.task=s.show.sub='private'
    s.show.answers=[{name:'private',line:'private'}]
    assert.deepEqual(before,cuePlan(s))
  }
  for(const format of ['film','ants','jam']){
    const {r,p}=create('ABC','You',true,10,format,true)
    assert.deepEqual(cuePlan(view(r,p,130)),[])
  }
})

test('Duplicates retry once, failed requests and cancellation stay silent',async()=>{
  const {r,p}=stage('shoulder')
  const s=view(r,p,160),abort=new AbortController(),sent=[]
  const run=ask=>produceCues(s,ask,(_,q)=>sent.push(q.line),abort.signal)
  const answer='A thunderhead slipped into my jacket.'
  await run(()=>answer)
  let calls=0
  await run(()=>{calls++;return answer})
  assert.equal(calls,2)
  await run(()=>{calls++;return null})
  assert.equal(calls,3)
  await run(()=>{abort.abort();return 'A late note.'})
  assert.deepEqual(sent,[answer])
})

test('Mystery auto-selects an exercise without scripting the performer’s answer',()=>{
  const {r,p}=create('XYZ','Host',true,100,'mystery',true)
  change(r,p,{op:'pass',turn:r.current},200)
  tick(r,2100)
  const s=view(r,p,2200)
  assert.equal(s.phase,'act')
  assert.equal(s.act.response,'')
  assert.ok(cuePlan(s).at(0).input.context.includes(s.act.prompt))
  s.act.prompt='User supplied text'
  assert.deepEqual(cuePlan(s),[])
})

test('Only two host-generated public lines carry across acts and memory resets with the production',async()=>{
  const {r,p}=stage('show')
  const published=[],requests=[]
  let recent=[],prev
  for(const [i,line] of ['Wind a clock with a lemon.','The minute hand has a cut.','A citrus train leaves at noon.','A seed rattles inside.'].entries()){
    const state=view(r,p,130+i)
    state.chat=[{line:'unpublished'}]
    state.cues.push({speaker:'stranger',line:'unpublished'})
    state.show.answers.push({line:'unpublished'})
    recent=continueCues(prev,state,recent)
    await produceCues(state,(_,input)=>{requests.push(input);return line},()=>i!==1,new AbortController().signal,recent)
    assert.deepEqual(requests[i].memory,published.length?published.slice(-2).join('\n'):undefined)
    if(i!==1)published.push(line)
    assert.deepEqual(recent,published.slice(-2))
    change(r,p,{op:'cut',turn:r.current},200+i)
    prev=state
  }
  for(const patch of [{code:'DEF'},{format:'radio'},{round:2},{phase:'lobby'},{setting:7},{show:{finished:true}}]){
    assert.deepEqual(continueCues(prev,{...prev,...patch},recent),[])
  }
  assert.deepEqual(continueCues(null,prev,recent),[])
})
