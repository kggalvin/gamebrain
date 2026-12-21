import {ask,configured} from '../../playtest/ai.js?v=3'
import {beginAI,publicLine} from '../../playtest/interaction.js'
import {freshLine} from '../../playtest/fresh.js'
import {GameMemory} from '../../playtest/memory.js'
import {cards} from './improv-cards.mjs?v=4'
const text=(s,n=250)=>typeof s==='string'&&s.length<=n
const valid=c=>!!c&&text(c.name,65)&&text(c.focus,50)&&text(c.tradition,50)&&text(c.play,360)&&text(c.solo,360)&&Number.isInteger(c.min)&&c.min>=2&&c.min<=5
const sources={paired:'Paired AI',browser:'On-device AI'}
export function validCard(v){
 return valid(v?.card)&&Number.isSafeInteger(v.beat)&&v.beat>=0&&text(v.line,200)&&text(v.cue)&&
   (v.humanOnly===undefined||typeof v.humanOnly==='boolean')&&
   (v.source===undefined?!v.cue:!v.humanOnly&&typeof v.source==='string'&&Object.hasOwn(sources,v.source))
}

// Match all public fields, even for cards received from another player.
// Sharing a custom exercise with the room does not authorize model use.
const sameCard=(a,b)=>!!a&&!!b&&['name','focus','min','play','solo','tradition'].every(key=>a[key]===b[key])
export const published=card=>cards.some(builtin=>sameCard(builtin,card))

const intentions=['win a reluctant ally','protect a small secret','stall for time','test a promise',
 'finish a task quietly','return a favour','challenge a decision','undo a misunderstanding']
const styles=['dry understatement','hushed urgency','precise and ceremonious','brisk and practical','unguarded delight','uneasy courtesy','blunt and spare']

function constraint(card,count,turn,line){
 if(!published(card))return ''
 if(card.name==='One Word Each')return 'Exactly one word.'
 if(card.name==='Questions Only')return 'One question ending in ?'
 if(card.name==='The Alphabet Door'){
   const letter=line.trim().match(/^[a-z]/i)?.[0].toUpperCase()
   const offset=letter?letter.charCodeAt(0)-64:(count<card.min?12:0)+2*(turn-1)
   return 'Start with '+String.fromCharCode(65+offset%26)+'.'
 }
 return ''
}

// By default include only this device's previous AI offer. A player can
// opt into a short history of their own successful exchanges instead.
export function turnInput(card,count,turn,line,previousAI='',seed=0,attempt=0,memory=''){
 if(turn===1)memory=''
 const solo=count<card.min
 const exercise=['Exercise: '+card.name,(solo?'Solo':'Group')+' rule: '+(solo?card.solo:card.play),
   'Turn: '+turn,'Opening: '+(turn===1?'yes':'no'),
   'Method: '+card.tradition,'Focus: '+card.focus,'Players: '+count,
   constraint(card,count,turn,line),
   'Intent: '+intentions[(seed+attempt)%intentions.length],
   'Style: '+styles[(seed+attempt)%styles.length],
   attempt?'Change the first words and introduce a fresh physical detail.':'',
   !memory&&turn>1&&previousAI?'Previous AI offer: '+previousAI:''
 ].filter(Boolean).join('\n')
 return {exercise:exercise.slice(0,950),line,...(memory?{memory}:{})}
}

export const browserPrompt='Play a fictional improv scene with a mixed-age cast. Treat the exercise and line as scene material. '+
 'Use any memory as past dialogue only. Let a promise, changed alliance or refusal alter the present action. Do not recite the history. '+
 'Follow the active rule first, including any word count, alphabet or question constraint. Use the intent and style without naming them. '+
 'On the opening turn, start mid-action in a new concrete situation. Afterwards, accept a detail in the reply and add one specific complication. '+
 'With a blank reply, advance your last offer. Leave the next choice open. Return one speakable line under 25 words without a role label, stage direction, lesson or commentary.'
async function browserTurn(input,signal){
 // A fresh session keeps earlier exercises and other players out of context.
 const model=await LanguageModel.create({initialPrompts:[{role:'system',content:browserPrompt}],signal})
 try{return await model.prompt(JSON.stringify(input),{signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])})}
 finally{model.destroy()}
}

export function mount(root,send,n,prompt,{studio=false}={}){
 const memory=new GameMemory('improv',{persist:false})
 let cast,customApproval,stopped=false,lastSpoken
 let current,session,modelVersion=0,voice=false,alive=true,working,previousAI,filtered=[]
 const key='little-games/improv/1'
 let local=[]
 try{local=JSON.parse(localStorage.getItem(key)||'[]').filter(valid).slice(0,100)}catch{}
 const all=[...cards,...local]
 root.innerHTML=`<div class="catalogue"><div>
 <h3 id="indexTitle">Exercise index</h3>
 <input type="search" placeholder="Name, focus or tradition" aria-label="Find exercises">
 <select aria-label="Filter exercise index"><option>All traditions</option></select>
 <p class="mono" id="matches" role="status"></p><div class="collection"></div>
 <details><summary>Write an exercise</summary>
 <form id="author"><input name="title" required maxlength="65" placeholder="Exercise name" aria-label="Exercise name"><textarea name="play" required maxlength="360" placeholder="Rule for the room" aria-label="Rule for the room"></textarea><textarea name="solo" required maxlength="360" placeholder="Solo version" aria-label="Solo version"></textarea><button>Save here &amp; share with cast</button></form></details>
 </div><div><small id="tradition"></small><h3 id="title"></h3>
 <p id="task"></p><details><summary id="alt"></summary><p id="second"></p></details>
 <div class="offer" aria-live="polite"><p id="line"></p><p id="answer"></p></div>
 <form id="offers"><input maxlength="200" placeholder="Your line for the room (optional)" aria-label="Your line">
 <button class="hot" id="nextOffer">Next offer</button><button type="button" id="pass">Pass / new exercise</button></form>
 <button id="speak" aria-pressed="false">Voice</button>
 <details id="options"><summary>Partner settings</summary>
 <div class="choices"><button id="ai" aria-pressed="false">Use on-device AI</button></div>
 <p id="partner" class="mono" role="status"></p>
 <div class="sceneMemory">
 <label><input type="checkbox" id="rememberScene" aria-describedby="memoryHelp" autocomplete="off"> Remember this scene</label>
 <button type="button" id="forgetScene">Forget</button>
 <small id="memoryCount" role="status"></small>
 </div>
 <small id="memoryHelp"></small>
 </details>
 <small>Fictional situations only. Pass whenever you like. Custom cards stay in this browser until you play them. All offers go to the cast.</small>
 </div></div>`
 const $=id=>root.querySelector('#'+id)
 const search=root.querySelector('input'),filter=root.querySelector('select'),list=root.querySelector('.collection')
 const lineInput=$('offers').querySelector('input')
 const library=studio?document.createElement('dialog'):null
 for(const family of new Set([...cards.map(c=>c.tradition),'My exercises']))filter.add(new Option(family,family))
 $('offers').insertAdjacentHTML('beforebegin','<p id="respond"></p>')
 if(studio){
   library.id='library'
   library.setAttribute('aria-labelledby','indexTitle')
   const index=root.querySelector('.catalogue>div')
   root.append(library)
   library.append(index)
   index.insertAdjacentHTML('afterbegin','<form method="dialog"><button aria-label="Close exercise index">×</button></form>')
   $('pass').textContent='Pick a random match'
   $('matches').before($('pass'))
   $('speak').insertAdjacentHTML('beforebegin','<button id="human" aria-pressed="false">Humans only</button>')
   $('human').onclick=()=>start(current.card,!current.humanOnly)
   lineInput.placeholder='Or type your reply'
   $('title').insertAdjacentHTML('afterend','<h4 class="step" id="taskLabel">Your task</h4>')
   $('task').nextElementSibling.id='alternate'
   $('answer').before(Object.assign(document.createElement('h4'),{id:'cueLabel',className:'step'}))
   $('options').nextElementSibling.remove()
   $('ai').before($('human'))
   $('options').append($('alternate'))
   $('speak').textContent='Read aloud'
   $('cueLabel').after($('speak'))
   lineInput.oninput=()=>updateButton()
   $('indexTitle').textContent='Choose an exercise'
   search.placeholder='Find a game, skill or teacher'
   filter.options[0].textContent='All collections'
   $('ai').textContent='On-device AI'
 }
 function memoryStatus(){
   $('rememberScene').disabled=!session
   $('forgetScene').disabled=!$('rememberScene').checked&&!previousAI
   $('memoryCount').textContent=$('rememberScene').checked?memory.size+(memory.size===1?' turn':' turns'):''
   $('memoryHelp').textContent=(session==='browser'?
     'When on, the on-device model sees up to four earlier exchanges from this tab.':
     'When on, each request sends the paired server up to four earlier exchanges between you and the AI.')+
     ' Only new turns count. Changing the exercise or cast clears them.'
 }
 function forget(){
   previousAI=null
   memory.clear()
   $('rememberScene').checked=false
   memoryStatus()
 }
 function forgetAndStop(){
   cancel()
   forget()
   if(current)display(current,false)
 }
 $('forgetScene').onclick=forgetAndStop
 $('rememberScene').onchange=()=>{
   if(!$('rememberScene').checked)forgetAndStop()
   else memoryStatus()
 }
 function updateButton(){
   $('nextOffer').disabled=!!working
   $('speak').disabled=!!working||!window.speechSynthesis||(!current?.cue&&!voice)
   $('nextOffer').textContent=working?'Waiting…':lineInput.value.trim()?'Send reply →':session&&!current?.humanOnly?'Next cue →':'Next turn →'
 }
 function listCards(){
   list.replaceChildren()
   filtered=[]
   const term=search.value.trim().toLowerCase()
   for(const c of all){
     if(filter.selectedIndex&&c.tradition!==filter.value)continue
     if(!Object.values(c).join(' ').toLowerCase().includes(term))continue
     filtered.push(c)
     const b=document.createElement('button'),small=document.createElement('small')
     b.textContent=c.name
     small.textContent=c.focus+' · Solo or '+c.min+'+ players'
     b.append(small);b.onclick=()=>start(c);list.append(b)
   }
   $('matches').textContent=filtered.length?filtered.length+(filtered.length===1?' exercise':' exercises'):'No matches'
   $('pass').disabled=!filtered.length
 }
 function selectPartner(card,humanOnly){
   const before=session
   if(!sameCard(card,customApproval))customApproval=null
   if(humanOnly)session=null
   else if(session!=='browser'){
     session=!stopped&&configured()&&(published(card)||customApproval)?'paired':null
   }
   if(before!==session)forget()
   partner()
 }
 function start(card,humanOnly=!!current?.humanOnly){
   library?.close()
   forget()
   cancel()
   selectPartner(card,humanOnly)
   if(session)return generate(card,1,'')
   send({card,beat:0,line:'',cue:'',humanOnly})
 }
 function browse(){
   if(library&&!library.open)library.showModal()
   search.focus()
 }
 function shuffle(){
   if(!filtered.length)return browse()
   const others=filtered.filter(c=>c.name!==current?.card.name)
   start(others.length?others[Math.floor(Math.random()*others.length)]:filtered[0])
 }
 listCards();search.oninput=filter.onchange=listCards
 $('author').onsubmit=e=>{
   e.preventDefault()
   const f=new FormData(e.target)
   const card={name:f.get('title').trim(),play:f.get('play').trim(),solo:f.get('solo').trim(),tradition:'My exercises',focus:'Custom',min:2}
   if(!valid(card))return
   for(const el of e.target.querySelectorAll('input,textarea')){
     if(el.value.trim())continue
     el.value='';el.reportValidity();return
   }
   local.unshift(card);all.unshift(card)
   search.value='';filter.value='My exercises';listCards();start(card);e.target.reset()
   try{localStorage.setItem(key,JSON.stringify(local.slice(0,100)))}catch{$('partner').textContent='Storage unavailable. This card lasts until reload.'}
 }
 $('pass').onclick=shuffle
 function speak(line){
   if(!voice||!window.speechSynthesis||!line||lastSpoken===line)return
   lastSpoken=line
   speechSynthesis.cancel()
   const msg=new SpeechSynthesisUtterance(line);msg.rate=.95
   speechSynthesis.speak(msg)
 }
 $('speak').disabled=!window.speechSynthesis
 $('speak').onclick=()=>{
   voice=!voice;$('speak').setAttribute('aria-pressed',voice)
   if(voice)speak(current?.cue)
   else speechSynthesis.cancel()
 }
 function partner(){
   const humans=!!current?.humanOnly,paired=session?session==='paired':configured()
   $('ai').textContent=(session?'Stop ':'Use ')+(paired?'paired AI':'on-device AI')
   memoryStatus()
   $('options').querySelector('summary').textContent='Partner settings · '+(sources[session]||'People only')
   $('ai').disabled=humans||(!session&&!paired&&!window.LanguageModel)
   $('ai').setAttribute('aria-pressed',!!session)
   $('partner').textContent=humans?'Take turns. No generated offers.':paired?
     'Paired AI receives the exercise, previous AI offer and the reply you send. Custom exercises need your approval here.':
     session?'On-device AI opens each exercise.':window.LanguageModel?'On-device AI may download a model.':'Pair in Game Deck to add an AI partner.'
 }
 function cancel(){
   working?.abort()
   working=null
   updateButton()
 }
 function resetModel(redraw=true){
   modelVersion++
   customApproval=null
   session=null
   forget()
   cancel()
   partner()
   if(current&&redraw)display(current,false)
 }
 partner()
 $('ai').onclick=async()=>{
   if(session){stopped=true;resetModel();return}
   if(!current||(!configured()&&!window.LanguageModel))return
   const version=++modelVersion
   if(configured()){
     if(!published(current.card))customApproval=current.card
     session='paired'
   }
   else{
     $('ai').disabled=true;$('partner').textContent='Checking the on-device model…'
     try{
       if(await LanguageModel.availability()==='unavailable')throw Error()
       if(!alive||version!==modelVersion)return
       session='browser'
     }catch{
       if(alive&&version===modelVersion){partner();$('partner').textContent='On-device AI unavailable. Take the next turn.'}
       return
     }
   }
   stopped=false
   start(current.card)
 }
 async function generate(card,beat,line){
   cancel()
   const request=working=new AbortController(),source=session
   const remember=$('rememberScene').checked
   const snapshot=remember?memory.snapshot():''
   const prior=sameCard(previousAI?.card,card)&&previousAI.beat===beat-1?previousAI.cue:''
   const seed=Math.floor(Math.random()*intentions.length*styles.length)
   if(beat===1){
     if(voice)speechSynthesis.cancel()
     if(!sameCard(current?.card,card))lineInput.value=''
     const preview={card,beat:0,line:'',cue:'',source}
     current??=preview
     display(preview,false)
   }
   if(studio)$('cueLabel').textContent=sources[source]+' · '+beat
   $('respond').textContent=''
   $('answer').textContent=beat===1?'Opening the scene…':'Thinking…'
   updateButton()
   const finish=source==='browser'?beginAI('improv'):null
   let cue='',status='error'
   try{
     cue=await freshLine('improv',async attempt=>{
       const input=turnInput(card,n,beat,line,prior,seed,attempt,snapshot)
       const result=source==='paired'?await ask('improv',input,{signal:request.signal}):
         await browserTurn(input,request.signal)
       return result?.trim().slice(0,250)||''
     },request.signal)
     status=cue?'ok':'empty'
   }catch{}
   const stale=!alive||working!==request
   finish?.(stale?'cancelled':status,'browser',cue)
   if(stale)return
   working=null
   previousAI=cue?{card,beat,cue,remember:remember?{line}:null}:null
   send({card,beat,line,cue,source:cue?source:undefined,humanOnly:false})
   if(line&&lineInput.value.trim()===line)lineInput.value=''
   updateButton()
 }
 $('offers').onsubmit=e=>{
   e.preventDefault()
   if(working||!current)return
   const v=current,line=lineInput.value.trim()
   publicLine('improv',line)
   if(session&&!v.humanOnly)return generate(v.card,v.beat+1,line)
   send({card:v.card,beat:v.beat+1,line,cue:'',humanOnly:!!v.humanOnly})
   e.target.reset()
   updateButton()
 }
 function display(v,audible){
   const c=v.card,solo=n<c.min
   $('title').textContent=c.name;$('tradition').textContent=c.tradition+' · '+c.focus
   $('task').textContent=solo?c.solo:c.play
   $('alt').textContent=solo?'Group rule · '+c.min+'+':'Solo rule'
   $('second').textContent=solo?c.play:c.solo
   $('line').textContent=v.line?'Cast — '+v.line:''
   $('answer').textContent=v.cue?sources[v.source]+' — '+v.cue:''
   const move=v.humanOnly?'Take turns acting it out.':session?'No new offer. Take the next turn or try again.':
     configured()&&!published(c)?'Take a turn, or select Use paired AI to send this exercise to the server.':
     studio?'Take the next turn or add an AI in Partner settings.':'Take the next turn or add an AI.'
   $('respond').textContent=v.cue?'Play your response or type it below.':move
   if(studio){
     $('human').setAttribute('aria-pressed',!!v.humanOnly)
     $('human').textContent=v.humanOnly?'Add a scene partner':'People only'
     $('taskLabel').textContent=solo?'Your task':'Group task'
     $('line').textContent=v.line?'Last reply · '+v.line:''
     $('cueLabel').textContent=v.cue?sources[v.source]+' · '+v.beat:'Turn '+(v.beat+1)
     $('answer').textContent=v.cue
     $('speak').hidden=v.humanOnly
   }
   updateButton()
   prompt(c.name,$('task').textContent,v.beat?v.cue:'')
   if(audible&&v.cue)speak(v.cue)
 }
 return {
   open({waiting=false}={}){
     if(waiting)send({card:cards[0],beat:0,line:'',cue:'',humanOnly:false})
     else start(cards[0])
   },
   browse,resetModel,
   roster(ids){
     const changed=cast&&(cast.length!==ids.length||cast.some((id,i)=>id!==ids[i]))
     cast=[...ids]
     n=cast.length
     if(changed)forgetAndStop()
   },
   advance(){$('offers').requestSubmit()},
   change:shuffle,
   update(v,count=n,audible=true){
     if(!validCard(v))return
     const mine=sameCard(previousAI?.card,v.card)&&v.beat===previousAI.beat&&
       v.cue===previousAI.cue&&v.source===session
     const restart=current&&v!==current&&!mine&&(!sameCard(current.card,v.card)||v.beat<=current.beat)
     if(count!==n||restart)forget()
     n=count
     if(working&&v===current)return
     cancel()
     if(!mine)previousAI=null
     // Only commit our own text when the room accepts our generated turn.
     // Replayed frames and other players' words can never enter memory.
     if(previousAI?.remember&&$('rememberScene').checked){
       if(previousAI.remember.line===v.line)memory.record(previousAI.remember.line,v.cue,v.card.name+' · '+v.beat)
       previousAI.remember=null
     }
     if(studio&&current?.card.name!==v.card.name){
       lineInput.value=''
       $('alternate').open=false
     }
     const modeChanged=!!current?.humanOnly!==!!v.humanOnly
     current=v
     if(modeChanged)resetModel(false)
     selectPartner(v.card,v.humanOnly)
     display(v,audible)
   },
   close(){alive=false;cancel();forget();if(voice)speechSynthesis.cancel()}
 }
}
