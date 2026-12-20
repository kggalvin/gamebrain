// Musical and lighting choices for a scene. Nothing here classifies a person.
export const tones = {
  neutral:{hex:'#5762f4',ink:'#101343',line:'#d9ff84',hz:110,notes:[0,7,14],mark:'◌'},
  calm:   {hex:'#069b93',ink:'#003942',line:'#a7fff0',hz:98,notes:[0,7,12],mark:'≈'},
  joy:    {hex:'#e78411',ink:'#683800',line:'#ffff80',hz:146.83,notes:[0,4,7,14],mark:'✳'},
  tension:{hex:'#f24722',ink:'#46122c',line:'#fed499',hz:92.5,notes:[0,1,7,13],mark:'≋'},
  wonder: {hex:'#af37ec',ink:'#371157',line:'#ffe8b5',hz:130.81,notes:[0,7,11,18],mark:'✧'},
  sorrow: {hex:'#1678ef',ink:'#031d4e',line:'#bdeaff',hz:82.41,notes:[0,3,7,14],mark:'☽'},
  anger:  {hex:'#ee1147',ink:'#510428',line:'#ffefee',hz:87.31,notes:[0,6,7],mark:'╳'}
}
export const intents = ['tell','ask','invite','refuse','promise','warn']
export const stories = ['pause','arrival','conflict','discovery','loss','reunion','departure']
export const resting = {tone:'neutral',intent:'tell',story:'pause'}

export function tags(input) {
  if (!input || typeof input.tone !== 'string' || !Object.hasOwn(tones,input.tone) ||
      !intents.includes(input.intent) || !stories.includes(input.story)) return null
  return {tone:input.tone,intent:input.intent,story:input.story}
}

export function aiTags(raw) {
  if (typeof raw !== 'string' || raw.length > 1024) return null
  try { return tags(JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''))) }
  catch { return null }
}

// Small English fallback. Use the last matching beat in a line, e.g. "lost, then found".
function beat(line, choices) {
  let hit
  for (const [key,phrases] of Object.entries(choices)) {
    for (const match of line.matchAll(phrases)) {
      if (!hit || match.index>hit.index) hit={key,word:match[0],index:match.index}
    }
  }
  return hit
}
const emotion={
  tension:/\b(uneasy|afraid|scared|fear|terrified|frighten\w*|nervous|anxious|panic\w*|trapped|worry|worried|danger\w*|risk\w*|help|hide|hurry|beware|watch out|run|trouble|faster|careful)\b/g,
  calm:/\b(calm\w*|steady|quiet\w*|rest|breathe|safe|relax\w*|soft\w*|peace\w*|stillness|serene|gently|sleep\w*|slow\w*|hush|soothe)\b/g,
  anger:/\b(anger|angry|furious|rage|hate|enough|shout\w*|unfair|betray\w*|lied|liar|revenge|how dare|fight\w*|mad)\b/g,
  joy:/\b(joy\w*|happy|delight\w*|hope\w*|glad|great|yes|celebrat\w*|smil\w*|laugh\w*|love\w*|dance|cheer\w*|beautiful|wonderful|thank\w*|we did it|welcome)\b/g,
  sorrow:/\b(sad\w*|sorrow\w*|sorry|alone|lonely|miss\w*|lost|loss|cry\w*|tears|hurt\w*|gone|grief|goodbye|farewell|died|never again)\b/g,
  wonder:/\b(wow|awe\w*|wonder(?:s|ing|ed)?|imagine|strange|mystery|incredible|amazing|impossible|secret\w*|discover\w*|dream\w*|magic\w*|surprise\w*|moon|stars|sky|glow\w*|light)\b/g
}
const story={
  arrival:/\b(arriv\w*|enter\w*|came in|comes in|come in|knock\w*|begin\w*|once upon|start\w*|hello|first time|walked in)\b/g,
  conflict:/\b(stop|against|fight\w*|refuse\w*|argu\w*|challenge\w*|liar|betray\w*|danger\w*|threat\w*|attack\w*|war|trap\w*|chase\w*|shout\w*)\b/g,
  discovery:/\b(found|realiz\w*|reveal\w*|discover\w*|secret\w*|understand|uncover\w*|truth|open\w*|suddenly|find|notice\w*|spotted)\b/g,
  loss:/\b(lose|lost|vanish\w*|missing|disappear\w*|gone|died|forgot\w*|stolen|grief)\b/g,
  reunion:/\b(reun\w*|welcome back|home again|came back|meet again|together again|you.re back|see you again|return\w*|forgive\w*|made up)\b/g,
  departure:/\b(leav\w*|left|depart\w*|go away|flew away|goodbye|farewell|exit\w*|until next time|journey|set sail)\b/g
}
const speechActs=[
  ['warn',/\b(beware|danger\w*|warn\w*|watch out|careful|look out|run|hide|stop|hurry|duck)\b/],
  ['refuse',/\b(no|never|won't|refuse\w*|can't|cannot|don't|disagree)\b/],
  ['promise',/\b(promise\w*|swear|vow|i will|i'll|we'll|guarantee)\b/],
  ['invite',/\b(let's|let us|join me|join us|welcome|come in|come here|shall we|please|would you like|invite\w*)\b/],
  ['ask',/^(who|what|when|why|where|which|how|can|could|is|are|do|did)\b|\?/]
]

// Select the cue and its visible evidence in one pass.
export function localReading(text) {
  const line=text.trim().toLowerCase().replaceAll('’',"'")
  const quote=word=>'“'+word+'”'
  const beatHit=beat(line,story)
  const action=beatHit?.key||'pause'
  const act=speechActs.find(([,pattern])=>pattern.test(line))
  const intent=act?.[0]||'tell'
  const base={loss:'sorrow',conflict:'tension',reunion:'joy',discovery:'wonder'}[action]
  const mood=beat(line,emotion)
  let tone=mood?.key||base||(intent==='warn'?'tension':intent==='ask'?'wonder':'neutral')
  let reason=mood?quote(mood.word):base?'From '+action:tone==='neutral'?'No match':'From '+intent
  if(mood&&/^(afraid|anxious|angry|scared|sad|happy|safe)$/.test(mood.word)){
    const negation=line.slice(0,mood.index).match(/\b(?:not|no longer|never) (?:so |very |really )?$/)
    if(negation){
      tone=mood.word==='happy'?'sorrow':mood.word==='safe'?'tension':'calm'
      reason=quote(negation[0]+mood.word)
    }
  }
  return {
    cue:{tone,intent,story:action},
    clues:{tone:reason,intent:act?quote(line.match(act[1])[0]):'Statement',story:beatHit?quote(beatHit.word):'No match'}
  }
}
export const localTags=text=>localReading(text).cue

export function startScore() {
  return {seq:0, mode:'live', cue:resting, next:resting, last:null}
}
export function validFrame(raw) {
  if (!Number.isSafeInteger(raw?.seq) || raw.seq<0 || !['live','hold','blackout'].includes(raw.mode)) return null
  const cue=tags(raw.cue)
  return cue && {seq:raw.seq,mode:raw.mode,cue}
}
export function conduct(score,mode) {
  if (!['live','hold','blackout'].includes(mode)) return false
  score.mode=mode
  if (mode==='live') score.cue=score.next
  score.seq++
  return true
}

// Only the author may refine their own latest line. Returned text is transient.
// A delayed AI response must never override the next speaker.
export function apply(score,who,action) {
  if (typeof action?.turn!=='string' || !/^[0-9a-f-]{1,40}$/.test(action.turn)) return false
  const {turn}=action
  if (action.kind==='refine') {
    if (score.last?.who!==who || score.last.turn!==turn || !score.last.canRefine) return false
    const correction=tags(action.cue)
    if (!correction) return false
    score.next=correction
    score.last.canRefine=false
  } else if (action.kind==='line') {
    if (typeof action.text!=='string' || action.text.length>360 || !action.text.trim()) return false
    score.next=localTags(action.text)
    score.last={who,turn,canRefine:true}
  } else return false
  if (score.mode==='live') score.cue=score.next
  score.seq++
  return true
}

export function stageCue(frame) {
  const {tone,intent,story}=frame.cue
  const off=frame.mode==='blackout'
  return {v:1,source:'semantic',seq:frame.seq,mode:frame.mode,tone,intent,story,
    hex:off?'#000000':tones[tone].hex,hz:off?0:tones[tone].hz}
}
