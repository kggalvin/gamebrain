import {ask,configured,connection} from './ai.js?v=lab2'
import {installSpeech} from './lab-speech.mjs?v=lab2'
import {installDictation} from './lab-dictation.mjs'
import {installBooth} from './lab-booth.mjs'
import {freshLine} from './fresh.js'
import {GameMemory} from './memory.js'
import {defaultKit,kitSkill,parseReview,localActingNotes} from './character-kit.mjs?v=lab2'
import {dimensions,median,roleFrom,cardFor,labInput,validRole,summary,validTake} from './lab-take.mjs?v=lab2'
import {spokenLine,loadModel} from '../graphogram/conversation.js?v=lab2'
import {actorLabels} from '../graphogram/solo-actor.js?v=lab2'
import {blankRole,optional,sameRole,compareRoles,readLibrary,saveRole,deleteRole,versionAt,libraryKey} from './lab-library.mjs'
import {agentNames} from '../graphogram/agents.js?v=lab2'

import {CharacterProfiles,dialogue,speeds} from './character-profiles.mjs'
import {editProfiles} from './profile-editor.mjs'
import {listVoices} from '../graphogram/paired-voice.js?v=lab2'
import {fitReply,profileTokens} from '../graphogram/talk.mjs?v=profile1'

const $=id=>document.getElementById(id)
const key='gamebrain.lab.takes.v1'
const fields=['motive','voice',...dimensions]
const mark=k=>$('rate'+k[0].toUpperCase()+k.slice(1))
const seconds=n=>(n/1000).toFixed(2)+' s'
const status=message=>{$('status').textContent=message}
let takes=[],take,busy,review,model,queue=Promise.resolve()
const dictation=installDictation()
const booth=installBooth(()=>{dictation.stop();speech.stop()})
const profiles=new CharacterProfiles()
const speech=installSpeech({beforeSpeak:()=>{dictation.stop();booth.quiet()},onSelection:id=>{
  const p=profiles.get(profileKey())
  if(id&&profiles.voices.some(v=>v.id===id)){
    profiles.save(profileKey(),{...p,voice:id})
    profileInfo()
  }
  return profiles.supported?p.settings:undefined
}})
try{takes=JSON.parse(localStorage.getItem(key)||'[]').filter(validTake).slice(0,50)}catch{}
let library=[],source,loaded,characterId='',revision=0,unavailable=false
const profileKey=()=>characterId||(source==='draft'?'draft':loaded.seat)
function profileInfo(){
  const p=profiles.get(profileKey())
  const name=profiles.voices.find(v=>v.id===p.voice)?.label
  $('profileInfo').textContent=[name,p.model||'Auto model','Up to '+p.words+' words'].filter(Boolean).join(' · ')
  $('pace').value=speeds[p.speed-1]
}
function syncProfile(){
  profileInfo()
  const p=profiles.get(profileKey())
  speech.setCharacter(p.voice,profiles.supported?p.settings:undefined)
}
let catalog,catalogLink
async function catalogs(){
  profiles.refresh()
  const link=profiles.link
  if(link!==catalogLink){catalog=null;catalogLink=link}
  if(!link)return
  catalog??=listVoices().then(voices=>{
    if(link===catalogLink)profiles.setVoices(voices)
  }).catch(()=>{if(link===catalogLink)catalog=null})
  await Promise.all([catalog,profiles.discover()])
}
$('pace').onchange=()=>{
  const id=profileKey(),p=profiles.get(id)
  profiles.save(id,{...p,speed:speeds.indexOf($('pace').value)+1})
  profileInfo()
}
$('editProfile').onclick=async()=>{
  $('editProfile').disabled=true
  await catalogs()
  $('editProfile').disabled=false
  const id=profileKey(),many=typeof id==='number'
  editProfiles({store:profiles,ids:many?agentNames.map((_,i)=>i):[id],
    names:many?agentNames:[$('name').value.trim()||'New character'],selected:many?id:0,
    enabled:$('speechMode').value==='paired'&&!!$('speechVoice').value,
    onApply:({read,stored})=>{
      profileInfo()
      const p=profiles.get(id)
      if(read)speech.useVoice(p.voice,profiles.supported?p.settings:undefined)
      else if($('speechMode').value==='paired'){
        $('speechMode').value='off'
        $('speechMode').dispatchEvent(new Event('change'))
      }
      status(stored?'Settings applied to the next reply.':'Settings apply to this page only.')
    }})
}
function openLibrary(){
  try{library=readLibrary();unavailable=false}
  catch{unavailable=true}
}
function role(){
  const kit=Object.fromEntries(fields.map(k=>[k,dimensions.includes(k)?+$(k).value:$(k).value.trim()]))
  for(const k of optional)if($(k).value.trim())kit[k]=$(k).value.trim()
  return {seat:loaded.seat,name:$('name').value.trim(),scene:$('scene').value.trim(),kit}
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
  $('connection').textContent=paired?'AI paired':connection()?.voiceOnly?'Voice paired · On-device dialogue':'On device · 94 MB on first use'
  $('pace').disabled=!paired
  $('send').disabled=!!busy
  $('review').hidden=!paired
  $('review').disabled=!!busy||!take?.replies
  $('save').disabled=!!busy||!take?.replies
  $('clear').disabled=!takes.length
  $('stats').textContent=take?.replies?take.replies+(take.replies===1?' reply':' replies')+' · Median '+seconds(median(take.times))+' · Latest '+seconds(take.times.at(-1)):''
}
function resetTake(){
  speech.stop()
  dictation.stop()
  booth.reset()
  busy?.abort()
  busy=null
  take={memory:new GameMemory('lab'),replies:0,requested:0,times:[],previous:'',mixed:false,fallback:false}
  $('messages').replaceChildren()
  $('message').value=''
  status('')
  clearRating()
  update()
}
function selected(){
  return library.find(item=>item.id===characterId)
}
function edited(){
  return !sameRole(loaded,role())
}
function dirty(){
  return edited()||source==='draft'&&!!loaded.name
}
function canLeave(){
  return !dirty()||confirm('Discard unsaved character changes?')
}
function compare(){
  if(!$('changes').open||$('changes').hidden)return
  const other=versionAt(library,characterId,+$('baseline').value)
  const diff=$('diff')
  diff.replaceChildren()
  if(!other)return
  const changes=compareRoles(other.role,role())
  if(!changes.length){diff.textContent='No changes.';return}
  function row(...values){
    const p=document.createElement('p')
    for(const value of values){
      const span=document.createElement('span')
      span.textContent=value===''?'—':value
      p.append(span)
    }
    diff.append(p)
  }
  row('Field','Version '+$('baseline').value,'Editor')
  for(const {field,from,to} of changes)row(field,from,to)
}
function announce(message,error=false){
  const node=$('libraryStatus')
  node.textContent=message
  node.toggleAttribute('data-error',error)
}
function reflect(){
  dials()
  const item=selected(),changed=edited()
  const older=item&&revision!==item.versions.length
  const message=changed?'Unsaved edits':source==='draft'?'Unsaved character':
    item?'Saved in this browser · v'+revision+' of '+item.versions.length:'Starting role · Save to keep your own version in this browser.'
  $('libraryStatus').toggleAttribute('data-dirty',dirty())
  announce(unavailable?'Library unavailable. Export a card to keep your edits.':message,unavailable)
  $('reset').disabled=!changed
  $('saveCharacter').textContent=item?'Save revision':'Save character'
  $('saveCharacter').disabled=unavailable||!!item&&!changed&&!older
  $('fork').hidden=$('deleteCharacter').hidden=!item
  $('fork').disabled=$('deleteCharacter').disabled=unavailable
  $('changes').hidden=!item||!changed&&item.versions.length===1
  for(const k of optional)$(k+'Count').textContent=$(k).value.length+' / '+$(k).maxLength
  $('notesState').textContent=optional.some(k=>$(k).value.trim())?'Included':'Optional'
  compare()
}
function choices(){
  const mine=$('mine'),versions=$('version'),baseline=$('baseline')
  mine.replaceChildren()
  for(const c of library)mine.append(new Option(c.versions.at(-1).role.name,c.id))
  mine.hidden=!library.length
  $('portrait').value=source
  versions.replaceChildren()
  baseline.replaceChildren()
  const item=selected()
  versions.disabled=!item
  if(!item)versions.add(new Option(source==='draft'?'Draft':'Original','0'))
  else for(let i=item.versions.length;i>0;i--){
    const entry=item.versions[i-1]
    const label='v'+i+' · '+new Date(entry.at).toLocaleDateString()+(entry.parent&&entry.parent!==i-1?' · from v'+entry.parent:'')
    versions.add(new Option(label,String(i)))
    baseline.add(new Option(label,String(i)))
  }
  versions.value=revision
  baseline.value=item&&revision<item.versions.length?item.versions.length:Math.max(1,revision-1)
  reflect()
}
function fill(profile,from='draft',version=0){
  loaded=profile
  if(from==='draft')profiles.resetDraft()
  source=from
  characterId=version?source:''
  revision=version
  for(const k of ['name','scene'])$(k).value=profile[k]
  for(const k of [...fields,...optional])$(k).value=profile.kit[k]??''
  $('changes').open=false
  $('notes').open=optional.some(k=>profile.kit[k])
  resetTake()
  syncProfile()
  choices()
}
function load(from,version){
  const item=library.find(c=>c.id===from)
  if(item){
    const n=version||item.versions.length
    fill(item.versions[n-1].role,item.id,n)
  }else {
    const seat=+from
    fill({seat,name:agentNames[seat],scene:'',kit:defaultKit(seat)},from)
  }
}
function store(copy){
  const profile=role()
  if(!validRole(profile))return announce('Add a name, motive and voice. Check the length of your notes.',true)
  const item=selected()
  if(copy&&profile.name===item.versions.at(-1).role.name){
    profile.name=profile.name.slice(0,33).trimEnd()+' · copy'
  }
  try{
    library=saveRole(library,profile,copy?'':characterId,revision)
  }catch{
    return announce('Could not save. Export a card before reloading or freeing browser storage.',true)
  }
  loaded=profile
  $('name').value=profile.name
  const from=profileKey()
  source=characterId=library[0].id
  if(from!==characterId)profiles.save(characterId,profiles.get(from))
  revision=library[0].versions.length
  syncProfile()
  choices()
}
function reference(profile){
  return characterId&&sameRole(loaded,profile)?{characterId,version:revision}:null
}
actorLabels.forEach((label,i)=>$('templates').append(new Option(label,String(i))))
$('newCharacter').onclick=()=>{
  if(!canLeave())return
  fill(blankRole())
  $('name').focus()
}
$('portrait').onchange=()=>{
  if(canLeave())load($('portrait').value)
  else $('portrait').value=source
}
$('version').onchange=()=>{
  if(canLeave())load(source,+$('version').value)
  else $('version').value=revision
}
$('saveCharacter').onclick=()=>store(false)
$('fork').onclick=()=>store(true)
$('deleteCharacter').onclick=()=>{
  if(!confirm('Delete this character, all its versions and any unsaved edits? Saved takes keep separate copies.'))return
  try{library=deleteRole(library,characterId)}
  catch{return announce('Could not delete. Reload the page to refresh your library.',true)}
  profiles.forget(characterId)
  load(library[0]?.id??'1')
}
$('reset').onclick=()=>{if(canLeave())fill(loaded,source,revision)}
$('baseline').onchange=compare
$('changes').ontoggle=compare
for(const k of ['name','scene',...fields,...optional])$(k).oninput=reflect
addEventListener('beforeunload',event=>{
  if(dirty()){event.preventDefault();event.returnValue=true}
})
addEventListener('storage',event=>{
  if(event.key!==libraryKey&&event.key!==null)return
  openLibrary()
  if(characterId&&!selected()){source='draft';characterId='';revision=0}
  choices()
})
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
function localLine(data,kit,signal,tuning){
  const run=async()=>{
    signal.throwIfAborted()
    if(!model)model=await loadModel(signal)
    if(signal.aborted)return ''
    const {context,text,previous}=data
    const turn=data.memory?JSON.parse(data.memory).turns.at(-1):null
    let scene
    try{scene=JSON.parse(context)}catch{}
    const content=[kit.motive,kit.voice,kitSkill(kit,tuning),localActingNotes(kit),scene?.situation||context,
      turn?.player&&'Earlier my partner said “'+turn.player+'”',
      previous&&'My last words were “'+previous+'”',
      text?'My partner says “'+text+'” Respond directly.':'Start by making a risky offer.',
      'Speak as '+(scene?.name||'the character')+' in up to '+tuning.words+' words. Only the spoken words.'].filter(Boolean).join('\n')
    const answer=await model.createChatCompletion([
      {role:'system',content:'Improvise a fictional dialogue. Stay in character. Reply with one line. Never introduce yourself, repeat a line or explain.'},
      {role:'user',content}
    ],{nPredict:profileTokens(tuning.words),useCache:false,abortSignal:signal,sampling:{temp:.72,top_p:.92,penalty_repeat:1.1}})
    const line=fitReply(spokenLine(answer,520),tuning.words).replace(/^[“"]|[”"]$/g,'')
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
  speech.stop()
  booth.clearReading()
  const request=busy=new AbortController(),signal=request.signal
  const current=take,ref=reference(profile),pace=$('pace').value
  const row=text?showLine('You',text,true):null
  if(text)$('message').value=''
  current.requested++
  update()
  let remote=configured(),usedModel
  const p=profiles.get(profileKey())
  const tuning={...dialogue({...p,speed:speeds.indexOf(pace)+1}).profile,range:p.range}
  const start=performance.now()
  try{
    if(remote&&!profiles.supported)await profiles.discover()
    const line=await freshLine('character-lab',async attempt=>{
      const data=labInput(profile,text,current.memory,current.previous,pace,attempt)
      if(remote){
        status(attempt?'Trying a new approach…':'Thinking…')
        if(profiles.supported)data.profile=tuning
        else data.previous=data.previous.slice(0,192)
        const answer=await ask('character',data,{signal,onModel:id=>{usedModel=id}})
        if(signal.aborted)return ''
        const line=fitReply(spokenLine(answer||'',520),tuning.words)
        if(line)return line
        if(p.model)throw Error('Selected model unavailable')
        remote=false
      }
      status(model?'Acting on device…':'Loading local chat · 94 MB…')
      return localLine(data,profile.kit,signal,tuning)
    },signal)
    if(signal.aborted)return
    if(!line)throw Error()
    showLine(profile.name,line)
    try{Promise.resolve(speech.speak(line)).catch(()=>{})}catch{}
    current.times.push(Math.round(performance.now()-start))
    current.replies++
    current.memory.record(text,line)
    current.mixed||=!!current.role&&(JSON.stringify(current.role)!==JSON.stringify(profile)||current.pace!==pace)
    current.role=profile
    current.ref=ref
    current.pace=pace
    current.previous=line
    current.fallback||=!remote
    clearRating()
    status(remote?(usedModel?'Last reply · '+usedModel:''):'On-device reply')
  }catch(error){
    if(signal.aborted)return
    row?.remove()
    if(!$('message').value)$('message').value=text
    status(error.message==='Selected model unavailable'?'Selected model unavailable. Choose another under Voice & model.':'No fresh reply. Try again or change the situation.')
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
  const ref=take.ref||reference(take.role)
  takes.unshift({...summary(take),...ref,player,critic,note:$('note').value.trim()})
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
    const saved=Number.isSafeInteger(t.version)&&t.version>0&&typeof t.characterId==='string'
    label.textContent=t.role.name+(saved?' · v'+t.version:'')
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
      ['Restore',()=>{
        if(!canLeave())return
        const entry=saved&&versionAt(library,t.characterId,t.version)
        if(entry&&sameRole(entry.role,t.role))load(t.characterId,t.version)
        else fill(t.role)
        $('pace').value=t.pace
        $('library').scrollIntoView()
        status('Role restored. Start a new take.')
      }],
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
  if(!validRole(profile))return announce('Add a name, motive and voice first.',true)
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
    if(!canLeave())return
    fill(profile)
    announce('Imported as a draft. Review before saving or rehearsing.')
  }catch{announce('Use a short Character Card V2 JSON with a name and description.',true)}
}
addEventListener('pagehide',()=>busy?.abort())
addEventListener('pageshow',()=>{if(busy?.signal.aborted)busy=null;update()})
openLibrary()
load(library[0]?.id??'1')
catalogs().then(syncProfile)
draw()
// The first role comes from storage. Do not let it overwrite a visitor's
// early edits if the module graph takes longer than the form to download.
const bench=document.querySelector('main')
bench.removeAttribute('aria-busy')
bench.removeAttribute('inert')
