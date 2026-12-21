import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {cases,followsDirection} from '../scripts/lab-trial.mjs'

test('only mystery, continuity and repair request a single question',()=>{
  for(const scene of cases){
    const asks=['Mystery','Continuity','Repair','Gardener notes'].includes(scene.factor)
    assert.equal(followsDirection(scene,'How do we repay the ferryman?'),asks)
    assert.equal(followsDirection(scene,'I will repay the ferryman.'),!asks)
    assert.equal(followsDirection(scene,''),false)
    assert.equal(followsDirection(scene,'When? Where?'),false)
  }
  assert.throws(()=>followsDirection({check:'Ask two questions.'},'Who?'),/Unknown question/)
})

test('offline report rescores the old continuity check only with sufficient evidence',()=>{
  const row={run:'1'.repeat(36),model:'A',judge:'D',variant:'base',index:2,
    batch:4,ms:1200,task:'character',status:'200',short:true,recall:true,rule:false}
  const report=extra=>spawnSync(process.execPath,[fileURLToPath(new URL('../scripts/lab-report.mjs',import.meta.url))],
    {input:JSON.stringify({...row,...extra}),encoding:'utf8'})
  const corrected=report({answer:'How will you return the minute to the ferryman?'})
  assert.equal(corrected.status,0)
  assert.match(corrected.stdout,/Continuity .*1\/2 \| 1\/2 \| 0\/1/)
  assert.doesNotMatch(corrected.stdout,/ferryman/)
  assert.match(report({}).stderr,/Legacy continuity/)
  assert.equal(report({ruleVersion:2,rule:true}).status,0)
})
