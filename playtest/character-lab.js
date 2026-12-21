import {ask,configured} from './ai.js'
import {freshLine} from './fresh.js'
import {GameMemory} from './memory.js'
import {defaultKit,kitSkill,parseReview} from './character-kit.mjs'
import {dimensions,median,roleFrom,cardFor,labInput,validRole,summary,validTake} from './lab-take.mjs'
import {spokenLine,loadModel} from '../graphogram/conversation.js?v=lab1'
import {actorLabels} from '../graphogram/solo-actor.js?v=2'
import {agentNames} from '../graphogram/agents.js'

const $=id=>document.getElementById(id)
const key='gamebrain.lab.takes.v1'
const fields=['motive','voice',...dimensions]
const mark=k=>$('rate'+k[0].toUpperCase()+k.slice(1))
const seconds=n=>(n/1000).toFixed(2)+' s'
const status=message=>{$('status').textContent=message}
let takes=[],take,busy,review,model,queue=Promise.resolve()
try{takes=JSON.parse(localStorage.getItem(key)||'[]').filter(validTake).slice(0,50)}catch{}
actorLabels.forEach((label,i)=>$('portrait').add(new Option(label,String(i))))

function role(){
  return {seat:+$('portrait').value,name:$('name').value.trim(),scene:$('scene').value.trim(),
    kit:Object.fromEntries(fields.map(k=>[k,dimensions.includes(k)?+$(k).value:$(k).value.trim()]))}
}
function dials(){
  for(const k of dimensions)$(k+'Value').value=$(k).value
}
function clearRating(){
  review=null
  $('rating').reset()
  $('reviewNote').textContent=''
}
function update(){
  const paired=configured()
  $('connection').textContent=paired?'AI paired':'On device · 94 MB on first use'
  $('pace').disabled=!paired
  $('send').disabled=!!busy
  $('review').hidden=!paired
  $('review').disabled=!!busy||!take?.replies
  $('save').disabled=!!busy||!take?.replies
  $('clear').disabled=!takes.length
  $('stats').textContent=take?.replies?take.replies+(take.replies===1?' reply':' replies')+' · Median '+seconds(median(take.times))+' · Latest '+seconds(take.times.at(-1)):''
}
function resetTake(){
  busy?.abort()
  busy=null
  take={memory:new GameMemory('lab'),replies:0,requested:0,times:[],previous:'',mixed:false,fallback:false}
  $('messages').replaceChildren()
  $('message').value=''
  status('')
  clearRating()
  update()
}
function fill(profile){
  $('portrait').value=profile.seat
  $('name').value=profile.name
  $('scene').value=profile.scene
  for(const k of fields)$(k).value=profile.kit[k]
  dials()
  resetTake()
}
function preset(){
  const seat=+$('portrait').value
  fill({seat,name:agentNames[seat],scene:'',kit:defaultKit(seat)})
}
$('portrait').onchange=preset
$('reset').onclick=preset
for(const k of dimensions)$(k).oninput=dials
function showLine(who,words,player=false){
  const row=document.createElement('p'),b=document.createElement('b')
  row.className=player?'player':'actor'
  b.textContent=who
  row.append(b,document.createTextNode(words))
  $('messages').append(row)
  while($('messages').children.length>48)$('messages').firstChild.remove()
  $('messages').scrollTop=$('messages').scrollHeight
  return row
}

// Serialize local inference, including a new take that cancels a running one.
function localLine(data,kit,signal){
  const run=async()=>{
    signal.throwIfAborted()
    if(!model)model=await loadModel(signal)
    if(signal.aborted)return ''
    const {context,text,previous}=data
    const turn=data.memory?JSON.parse(data.memory).turns.at(-1):null
    let scene
    try{scene=JSON.parse(context)}catch{}
    const content=[kit.motive,kit.voice,kitSkill(kit),scene?.situation||context,
      turn?.player&&'Earlier my partner said “'+turn.player+'”',
      previous&&'My last words were “'+previous+'”',
      text?'My partner says “'+text+'” Respond directly.':'Start by making a risky offer.',
      'Speak as '+(scene?.name||'the character')+' in one short sentence. Only the spoken words.'].filter(Boolean).join('\n')
    const answer=await model.createChatCompletion([
      {role:'system',content:'Improvise a fictional dialogue. Stay in character. Reply with one line. Never introduce yourself, repeat a line or explain.'},
      {role:'user',content}
    ],{nPredict:60,useCache:false,abortSignal:signal,sampling:{temp:.72,top_p:.92,penalty_repeat:1.1}})
    const line=spokenLine(answer).replace(/^[“"]|[”"]$/g,'')
    return /[{}]|^\s*(?:system|user|assistant|kit|role|motive):/i.test(line)?'':line
  }
  const result=queue.then(run)
  queue=result.catch(()=>{})
  return result
}
async function perform(text){
  const profile=role()
  if(!validRole(profile))return status('Add a name, motive and voice first.')
  if(!text)resetTake()
  if(busy)return
  const request=busy=new AbortController(),signal=request.signal
  const current=take,pace=$('pace').value
  const row=text?showLine('You',text,true):null
  if(text)$('message').value=''
  current.requested++
  update()
  let remote=configured()
  const start=performance.now()
  try{
    const line=await freshLine('character-lab',async attempt=>{
      const data=labInput(profile,text,current.memory,current.previous,pace,attempt)
      if(remote){
        status(attempt?'Trying a new approach…':'Thinking…')
        const answer=await ask('character',data,{signal})
        if(signal.aborted)return ''
        const line=spokenLine(answer||'')
        if(line)return line
        remote=false
      }
      status(model?'Acting on device…':'Loading local chat · 94 MB…')
      return localLine(data,profile.kit,signal)
    },signal)
    if(signal.aborted)return
    if(!line)throw Error()
    showLine(profile.name,line)
    current.times.push(Math.round(performance.now()-start))
    current.replies++
    current.memory.record(text,line)
    current.mixed||=!!current.role&&(JSON.stringify(current.role)!==JSON.stringify(profile)||current.pace!==pace)
    current.role=profile
    current.pace=pace
    current.previous=line
    current.fallback||=!remote
    clearRating()
    status(remote?'':'On-device reply')
  }catch{
    if(signal.aborted)return
    row?.remove()
    if(!$('message').value)$('message').value=text
    status('No fresh reply. Try again or change the situation.')
  }finally{
    if(busy===request){busy=null;update()}
  }
}
$('start').onclick=()=>perform('')
$('messageForm').onsubmit=e=>{
  e.preventDefault()
  const text=$('message').value.trim()
  if(text)perform(text)
}

$('review').onclick=async()=>{
  if(busy||!take.replies||!configured())return
  const request=busy=new AbortController()
  const note=$('reviewNote')
  note.textContent='Reading recent turns…'
  update()
  const {motive,voice}=take.role.kit
  const raw=await ask('review',{motive,voice,exchange:take.memory.snapshot()},{signal:request.signal})
  if(request.signal.aborted)return
  busy=null
  review=parseReview(raw)
  note.textContent=review?'AI · Humor '+review.humor+' · Mystery '+review.mystery+' · Intelligence '+review.intelligence+' · '+review.reason:
    'No usable review. Your ratings are still available.'
  update()
}
function persist(){
  try{
    if(takes.length)localStorage.setItem(key,JSON.stringify(takes))
    else localStorage.removeItem(key)
  }catch{status('Storage unavailable. Changes apply to this page only.')}
  draw()
}
$('rating').onsubmit=e=>{
  e.preventDefault()
  if(busy||!take.replies)return
  const player=Object.fromEntries(dimensions.map(k=>[k,+mark(k).value||null]))
  const critic=review&&Object.fromEntries(dimensions.map(k=>[k,review[k]]))
  takes.unshift({...summary(take),player,critic,note:$('note').value.trim()})
  const full=takes.length>50
  takes=takes.slice(0,50)
  status(full?'Saved · keeping the newest 50 takes.':'Saved to Compare takes.')
  persist()
}
function draw(){
  const table=$('takes')
  table.replaceChildren()
  for(const t of takes){
    const tr=table.insertRow()
    const label=tr.insertCell()
    label.textContent=t.role.name
    function detail(cell,text){
      const small=document.createElement('small')
      small.textContent=text
      cell.append(small)
    }
    detail(label,[t.mixed?'Edited during take':t.pace,t.fallback?'on device':'paired',t.note].filter(Boolean).join(' · '))
    for(const k of dimensions){
      const td=tr.insertCell()
      td.textContent=t.player[k]?'You '+t.player[k]:'—'
      if(t.critic)detail(td,'AI '+t.critic[k])
      detail(td,'Dial '+t.role.kit[k])
    }
    tr.insertCell().textContent=seconds(t.ms)
    tr.insertCell().textContent=t.replies+' / '+t.requested
    const buttons=tr.insertCell()
    for(const [name,action] of [
      ['Restore',()=>{fill(t.role);$('pace').value=t.pace;$('editor').scrollIntoView();status('Role restored. Start a new take.')}],
      ['Delete',()=>{takes=takes.filter(row=>row!==t);persist()}]]){
      const button=document.createElement('button')
      button.type='button'
      button.textContent=name
      button.onclick=action
      buttons.append(button)
    }
  }
  update()
}
$('clear').onclick=()=>{
  if(takes.length&&confirm('Clear all saved Character Lab takes from this browser?')){takes=[];persist()}
}
$('export').onclick=()=>{
  const profile=role()
  if(!validRole(profile))return status('Add a name, motive and voice first.')
  const url=URL.createObjectURL(new Blob([JSON.stringify(cardFor(profile),null,2)],{type:'application/json'}))
  const a=document.createElement('a')
  a.download=(profile.name.replace(/[^\p{L}\d-]/gu,'-')||'Character')+'.json'
  a.href=url
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
$('import').onclick=()=>$('file').click()
$('file').onchange=async()=>{
  const file=$('file').files[0]
  if(!file)return
  $('file').value=''
  try{
    if(file.size>65536)throw Error()
    const profile=roleFrom(JSON.parse(await file.text()))
    if(!profile)throw Error()
    fill(profile)
    status('Role loaded. Check the fields before starting.')
  }catch{status('Use a short Character Card V2 JSON with a name and description.')}
}
addEventListener('pagehide',()=>busy?.abort())
addEventListener('pageshow',()=>{if(busy?.signal.aborted)busy=null;update()})
$('portrait').value='1'
preset()
draw()
