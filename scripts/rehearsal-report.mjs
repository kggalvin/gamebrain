// Offline summary for the two blinded experiments described in docs/agent-lab.md.
// Only fixed labels and numbers reach the public tables. Do not copy raw logs or notes.
import assert from 'node:assert/strict'
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const [logs, reviews, out] = process.argv.slice(2)
if (!out) throw Error('Usage: node scripts/rehearsal-report.mjs <private-dir> <ratings-dir> <destination-dir>')
const dimensions = ['Listening', 'Motive', 'Relationship continuity', 'Player agency', 'Playable consequence']
const ids = ['trial','model','case','variant','rep']
const turnCSV = [[...ids,'index','ms','status','within_3s','short','quiet','recall','distinct_opening']]
const ratingCSV = [[...ids,'panel','blind_id','judge',...dimensions.map(s=>s.toLowerCase().replaceAll(' ','_')),'total']]
const report = [
  '# Game Deck · Blind rehearsal results', '',
  'Each scene has four requests. Two AI reviewers scored each transcript without route, prompt variant or timing labels. The same underlying judge model was used twice. Scores reflect these fictional scenes only. No human ratings were collected.', '',
  'Times cover completed gateway requests in milliseconds. P90 uses nearest rank. Fast counts deliveries in at most 3 seconds. Short counts deliveries of at most 24 whitespace-separated words. Each uses all requests as its denominator.', '',
  'Open counts distinct delivered openings per route and variant after removing case, punctuation and spaces. Quiet checks for a third line without a question mark. Recall checks for the expected color on the fourth line. These counts use all scenes as their denominator. They measure surface features only.', '',
  'The blind mean averages two scores per scene, each a sum of five dimensions rated 0–2. W/T/L compares the second variant with the first by that mean, paired by model, case and replicate. The reviewers scored whole scenes, including missing lines. Exact agreement counts matching dimension scores. Linear weighted κ adjusts each dimension for chance agreement.', '',
  'See the [protocol](agent-lab.md), [rubric](agent-scorecard.md), [turn measurements](rehearsal-turns.csv) and [individual scores](rehearsal-ratings.csv).', ''
]
const read = (dir,name) => readFileSync(join(dir,name),'utf8')
const sum = xs => xs.reduce((s,n)=>s+n,0)
const mean = xs => sum(xs)/xs.length
const count = (xs,test) => xs.filter(test).length
const agree = pairs => count(pairs,([a,b])=>a===b)+'/'+pairs.length
const pct = (a,b) => (100*a/b).toFixed(1)+'%'
const row = cells => report.push('| '+cells.join(' | ')+' |')
function table(headers){
  row(headers)
  row(headers.map((_,i)=>i?'---:':'---'))
}

// Absolute category distance weights a two-step disagreement twice as heavily.
function kappa(pairs){
  const observed = sum(pairs.map(([a,b])=>Math.abs(a-b)))
  const expected = mean(pairs.map(([a])=>sum(pairs.map(([,b])=>Math.abs(a-b)))))
  return expected ? (1-observed/expected).toFixed(3) : '—'
}

function trial(name,title,variants,cases,reps,panels){
  const scenes = new Map()
  const openings = new Map()
  for (const line of read(logs,name+'.jsonl').trim().split('\n')){
    const t = JSON.parse(line)
    const {model,variant,rep,index,ms,status} = t
    assert.match(model,/^[A-F]$/)
    assert(variants.includes(variant) && cases.includes(t.case))
    assert(Number.isInteger(rep) && rep>=0 && rep<reps)
    assert(Number.isInteger(ms) && ms>=0)
    assert.match(status,/^(?:\d{3}|empty|unavailable|error|timeout)$/)
    const key = [model,t.case,variant,rep].join('/')
    if (!scenes.has(key)) scenes.set(key,{model,variant,turns:[],scores:{}})
    const scene = scenes.get(key)
    assert(index===scene.turns.length && index<4, 'Missing or duplicate turn')
    const ok = status==='200'
    const fast = Number(ok && ms<=3000)
    const flag = field => {
      assert.equal(typeof t[field],'boolean')
      return Number(ok && t[field])
    }
    const short = flag('short')
    const quiet = index===2 ? flag('quiet') : null
    const recall = index===3 ? flag('recall') : null
    let fresh = null
    if (!index){
      const group = model+'/'+variant
      if (!openings.has(group)) openings.set(group,new Set())
      const seen = openings.get(group)
      const text = t.answer.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
      fresh = Number(ok && !seen.has(text))
      if (ok) seen.add(text)
    }
    scene.turns.push({ms,ok,fast,short,quiet,recall,fresh})
    turnCSV.push([name,model,t.case,variant,rep,index,ms,status,fast,short,quiet,recall,fresh])
  }
  for (const panel of panels){
    const keys = JSON.parse(read(logs,'key-'+panel+'.json'))
    for (const judge of ['a','b']){
      const entries = JSON.parse(read(reviews,'deck-ratings-'+judge+panel+'.json'))
      assert.equal(entries.length,Object.keys(keys).length)
      for (const {id,scores} of entries){
        assert.match(id,/^\d+$/)
        const key = keys[id], scene = scenes.get(key)
        assert(scene && !scene.scores[judge], 'Unknown or duplicate scene review')
        assert(scores.length===dimensions.length && scores.every(n=>[0,1,2].includes(n)))
        scene.scores[judge]=scores
        ratingCSV.push([name,...key.split('/'),panel,id,judge,...scores,sum(scores)])
      }
    }
  }
  const all = [...scenes.values()]
  assert(all.length>0)
  for (const s of all){
    assert(s.turns.length===4 && s.scores.a && s.scores.b, 'Incomplete scene or reviews')
    s.total = (sum(s.scores.a)+sum(s.scores.b))/2
  }
  const models = [...new Set(all.map(s=>s.model))].sort()
  assert.equal(all.length, models.length*variants.length*cases.length*reps)
  report.push('## '+title,'',all.length+' scenes · '+all.length*4+' requests · '+all.length*2+' reviews','')
  table(['Model','Variant','Delivered','Median','P90','Fast','Short','Open','Quiet','Recall','Blind / 10'])
  for (const model of models) for (const variant of variants){
    const group = all.filter(s=>s.model===model && s.variant===variant)
    const turns = group.flatMap(s=>s.turns)
    const times = turns.filter(t=>t.ok).map(t=>t.ms).sort((a,b)=>a-b)
    const n = times.length
    const median = n ? (times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2 : '—'
    const metric = field => count(turns,t=>t[field])+'/'+count(turns,t=>t[field]!==null)
    row([model,variant,n+'/'+turns.length,median,times[Math.ceil(.9*n)-1]??'—',
      ...['fast','short','fresh','quiet','recall'].map(metric),mean(group.map(s=>s.total)).toFixed(3)])
  }
  const [first,second] = variants
  const diffs = []
  for (const [key,s] of scenes) if (s.variant===first){
    const next = scenes.get(key.replace('/'+first+'/','/'+second+'/'))
    diffs.push(next.total-s.total)
  }
  const wtl = [count(diffs,d=>d>0),count(diffs,d=>!d),count(diffs,d=>d<0)]
  const perDimension = dimensions.map((_,i)=>all.map(s=>[s.scores.a[i],s.scores.b[i]]))
  const pairs = perDimension.flat()
  report.push('','**'+second+' vs '+first+'** · '+wtl.join('/')+' W/T/L in '+diffs.length+' pairs. Exact agreement '+agree(pairs)+' ('+pct(count(pairs,([a,b])=>a===b),pairs.length)+').','')
  table(['Dimension',first,second,'Agreement','Weighted κ'])
  const means = fn => variants.map(v=>mean(all.filter(s=>s.variant===v).map(fn)).toFixed(3))
  dimensions.forEach((label,i)=>{
    const pair = perDimension[i]
    row([label,...means(s=>(s.scores.a[i]+s.scores.b[i])/2),agree(pair),kappa(pair)])
  })
  row(['Mean total / 10',...means(s=>s.total),'—','—'])
  report.push('')
}

trial('round1','Detective and gardener',['card','skills'],['witness','forest'],2,[1,2])
if (existsSync(join(logs,'transfer.jsonl'))) trial('transfer','Understudy',['before','after'],['pit'],3,[3])
mkdirSync(out,{recursive:true})
writeFileSync(join(out,'rehearsal-results.md'),report.join('\n'))
for (const [name,data] of [['turns',turnCSV],['ratings',ratingCSV]]){
  writeFileSync(join(out,'rehearsal-'+name+'.csv'),data.map(r=>r.join(',')).join('\n')+'\n')
}
