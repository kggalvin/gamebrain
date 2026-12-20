import {test} from 'node:test'
import assert from 'node:assert/strict'
import {speechSession} from '../playtest/semantic-speech.mjs'
import {localReading} from '../playtest/semantic-scene.mjs'

function harness(t,live=true) {
  const attempts=[], lines=[], drafts=[], stops=[], tasks=[]
  t.mock.method(globalThis,'setTimeout',run=>tasks.push(run))
  t.mock.method(globalThis,'clearTimeout',id=>{if(id)tasks[id-1]=null})
  class Speech {
    start(){attempts.push(this);this.onstart()}
    abort(){this.aborted=true;this.onend()}
    result(...fragments){
      this.onresult({results:fragments.map(([transcript,isFinal])=>({0:{transcript},isFinal}))})
    }
  }
  const session=speechSession(Speech,{
    live,preview:text=>drafts.push(text),final:text=>lines.push(text),
    finish:reason=>stops.push(reason),state:()=>{}
  })
  session.start()
  return {session,attempts,lines,drafts,stops,tasks}
}

test('Interim speech can change or disappear and final phrases commit once per index',t=>{
  const {attempts,lines,drafts}=harness(t)
  const [speech]=attempts
  assert.ok(speech.interimResults&&speech.continuous)
  speech.result(['we'],['lost'])
  speech.result(['we found'])
  speech.result()
  assert.deepEqual(drafts,['we lost','we found',''])
  assert.deepEqual(lines,[])
  speech.result(['We found it.',true],['a'])
  speech.result(['We found it.',true],['again',true])
  speech.result(['We found it.',true],['again',true],['again',true])
  assert.deepEqual(lines,['We found it.','again','again'])
})

test('A pause and no-speech each resume once, stop cancels retries and stale speech',t=>{
  const {session,attempts,lines,tasks}=harness(t)
  const first=attempts[0]
  first.result(['Hi',true])
  first.onend()
  tasks[0]()
  first.result(['Hi',true],['Stale',true])
  attempts[1].onerror({error:'no-speech'})
  attempts[1].onend()
  assert.equal(tasks.length,2)
  tasks[1]()
  attempts[2].result(['Bye',true])
  attempts[2].onend()
  session.stop()
  assert.equal(tasks[2],null)
  assert.deepEqual(lines,['Hi','Bye'])
})

test('Denied permission stops immediately',t=>{
  const {attempts,tasks,stops}=harness(t)
  attempts[0].onerror({error:'not-allowed'})
  assert.match(stops[0],/permission/)
  assert.equal(tasks.length,0)
})
test('Repeated errors have a hard retry bound',t=>{
  const {attempts,tasks,stops}=harness(t)
  for(let i=0;i<4;i++){
    attempts[i].onerror({error:'network'})
    tasks[i]?.()
  }
  assert.equal(attempts.length,4)
  assert.equal(stops.length,1)
})

test('One-shot dictation finishes on its first final and never restarts',t=>{
  const {attempts,lines,tasks,stops}=harness(t,false)
  const [speech]=attempts
  assert.equal(speech.continuous,false)
  speech.result(['Private draft'])
  speech.result(['Keep it private',true])
  speech.onend()
  assert.deepEqual(lines,['Keep it private'])
  assert.equal(stops.length,1)
  assert.equal(tasks.length,0)
})

test('Local clues track the last match and preserve negation and fallback sources',()=>{
  assert.deepEqual(localReading('Where did you find the moon?').clues,
    {tone:'“moon”',intent:'“where”',story:'“find”'})
  assert.equal(localReading('First lost and then found').clues.story,'“found”')
  assert.equal(localReading('I am not afraid').clues.tone,'“not afraid”')
  assert.equal(localReading('What time is it?').clues.tone,'From ask')
  assert.equal(localReading('We found it.').clues.tone,'From discovery')
})
