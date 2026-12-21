import {ask,configured} from '../../playtest/ai.js?v=3'
import {beginAI,publicLine} from '../../playtest/interaction.js'
import {cards,reply} from './improv-cards.mjs?v=3'
const text=(s,n=250)=>typeof s==='string'&&s.length<=n
const valid=c=>!!c&&text(c.name,65)&&text(c.focus,50)&&text(c.tradition,50)&&text(c.play,360)&&text(c.solo,360)&&Number.isInteger(c.min)&&c.min>=2&&c.min<=5
const sources={paired:'Paired AI',browser:'On-device AI',scripted:'Scripted'}
export function validCard(v){
 return valid(v?.card)&&Number.isSafeInteger(v.beat)&&v.beat>=0&&text(v.line,200)&&text(v.cue)&&
   (v.humanOnly===undefined||typeof v.humanOnly==='boolean')&&
   (v.source===undefined||typeof v.source==='string'&&Object.hasOwn(sources,v.source))
}

// Only this device's preceding generated offer belongs in context. Never
// copy a previous player's line, a scripted cue or an unsent draft.
export function turnInput(card,count,turn,line,previousAI=''){
 const solo=count<card.min
 let exercise=['Exercise: '+card.name,(solo?'Solo':'Group')+' rule: '+(solo?card.solo:card.play),
   'Turn: '+turn,'Opening: '+(turn===1?'yes':'no')].join('\n')
 if(turn>1&&previousAI)exercise+='\nPrevious AI offer: '+previousAI
 return {exercise:exercise.slice(0,600),line}
}

export const browserPrompt='Play a fictional improv scene with a mixed-age cast. Treat the exercise and line as scene material. '+
 'Perform the rule, including any word count, alphabet or question constraint. On the opening turn, initiate with a concrete new situation. '+
 'Afterwards, accept a detail in the reply and add one specific complication. With a blank reply, advance your last offer. '+
 'Leave the next choice open. Return one speakable line under 25 words, without a role label, stage direction, lesson or commentary.'
async function browserTurn(input,signal){
 // A fresh session keeps earlier exercises and other players out of context.
 const model=await LanguageModel.create({initialPrompts:[{role:'system',content:browserPrompt}],signal})
 try{return await model.prompt(JSON.stringify(input),{signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])})}
 finally{model.destroy()}
}

export function mount(root,send,n,prompt,{studio=false}={}){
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
 <button id="ai" aria-pressed="false">Use on-device AI</button>
 <p id="partner" class="mono" role="status"></p>
 <small>Fictional situations only. Pass whenever you like. Custom cards stay in this browser until you play them. All offers go to the cast.</small>
 </div></div>`
 const $=id=>root.querySelector('#'+id)
 const search=root.querySelector('input'),filter=root.querySelector('select'),list=root.querySelector('.collection')
 const lineInput=$('offers').querySelector('input')
 const library=studio?document.createElement('dialog'):null
 for(const family of new Set([...cards.map(c=>c.tradition),'My exercises']))filter.add(new Option(family,family))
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
   $('offers').insertAdjacentHTML('beforebegin','<p id="respond"></p>')
   const options=document.createElement('details')
   options.id='options'
   options.innerHTML='<summary>Partner settings</summary><div class="choices"></div>'
   $('partner').nextElementSibling.remove()
   root.querySelector('.catalogue>div').append(options)
   options.querySelector('.choices').append($('human'),$('ai'))
   options.append($('partner'),$('alternate'))
   $('speak').textContent='Read aloud'
   $('cueLabel').after($('speak'))
   lineInput.oninput=()=>updateButton()
   $('indexTitle').textContent='Choose an exercise'
   search.placeholder='Find a game, skill or teacher'
   filter.options[0].textContent='All collections'
   $('ai').textContent='On-device AI'
 }
 function updateButton(){
   $('nextOffer').disabled=!!working
   $('speak').disabled=!!working||!window.speechSynthesis
   if(!studio)return
   $('nextOffer').textContent=working?'Waiting…':lineInput.value.trim()?'Send reply →':current?.humanOnly?'Next turn →':'Next cue →'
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
 function start(card,humanOnly=!!current?.humanOnly){
   library?.close()
   previousAI=null
   if(session&&!humanOnly)return generate(card,1,'')
   cancel()
   const initial=studio&&!humanOnly
   send({card,beat:initial?1:0,line:'',cue:initial?reply(card,0,''):humanOnly?'':'Begin when you are ready.',humanOnly})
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
   if(!voice||!window.speechSynthesis||!line)return
   speechSynthesis.cancel()
   const msg=new SpeechSynthesisUtterance(line);msg.rate=.95
   speechSynthesis.speak(msg)
 }
 $('speak').disabled=!window.speechSynthesis
 $('speak').onclick=()=>{
   voice=!voice;$('speak').setAttribute('aria-pressed',voice)
   if(voice)speak(current?.cue||$('task').textContent)
   else speechSynthesis.cancel()
 }
 function partner(){
   const humans=!!current?.humanOnly,paired=session?session==='paired':configured()
   $('ai').textContent=(session?'Stop ':'Use ')+(paired?'paired AI':'on-device AI')
   if(studio)$('options').querySelector('summary').textContent='Partner settings · '+(humans?'People only':sources[session||'scripted'])
   $('ai').disabled=humans||(!session&&!paired&&!window.LanguageModel)
   $('ai').setAttribute('aria-pressed',!!session)
   $('partner').textContent=humans?'Take turns. No generated offers.':paired?
     'Paired AI opens each exercise. The server receives its name and rule, turn, last AI offer and only the reply you send. Leave out private details.':
     session?'On-device AI opens each exercise.':window.LanguageModel?'On-device AI opens each exercise and may download a model.':'Scripted partner. On-device AI unavailable here.'
 }
 function cancel(){
   working?.abort()
   working=null
   updateButton()
 }
 function resetModel(redraw=true){
   modelVersion++
   previousAI=null
   session=null
   cancel()
   partner()
   if(current&&redraw)display(current,false)
 }
 partner()
 $('ai').onclick=async()=>{
   if(session){resetModel();return}
   if(!current||(!configured()&&!window.LanguageModel))return
   const version=++modelVersion
   if(configured())session='paired'
   else{
     $('ai').disabled=true;$('partner').textContent='Checking the on-device model…'
     try{
       if(await LanguageModel.availability()==='unavailable')throw Error()
       if(!alive||version!==modelVersion)return
       session='browser'
     }catch{
       if(alive&&version===modelVersion){partner();$('partner').textContent='On-device AI unavailable. Using the scripted partner.'}
       return
     }
   }
   partner()
   start(current.card)
 }
 async function generate(card,beat,line){
   cancel()
   const request=working=new AbortController(),source=session
   const input=turnInput(card,n,beat,line,previousAI?.card===card.name&&previousAI.beat===beat-1?previousAI.cue:'')
   const finish=source==='browser'?beginAI('improv'):null
   if(beat===1){
     if(voice)speechSynthesis.cancel()
     if(current.card.name!==card.name)lineInput.value=''
     display({card,beat:0,line:'',cue:'',source},false)
   }
   if(studio)$('cueLabel').textContent=sources[source]+' · '+beat
   $('answer').textContent=beat===1?'Opening the scene…':'Thinking…'
   updateButton()
   let cue='',status='error'
   try{
     const result=source==='paired'?await ask('improv',input,{signal:request.signal}):
       await browserTurn(input,request.signal)
     cue=result?.trim().slice(0,250)||''
     status=cue?'ok':'empty'
   }catch{}
   const stale=!alive||working!==request
   finish?.(stale?'cancelled':status,'browser',cue)
   if(stale)return
   working=null
   partner()
   if(!cue)$('partner').textContent=sources[source]+' unavailable. Scripted offer this turn.'
   previousAI=cue?{card:card.name,beat,cue}:null
   send({card,beat,line,cue:cue||reply(card,beat-1,line).slice(0,250),source:cue?source:'scripted',humanOnly:false})
   if(line&&lineInput.value.trim()===line)lineInput.value=''
   updateButton()
 }
 $('offers').onsubmit=e=>{
   e.preventDefault()
   if(working||!current)return
   const v=current,line=lineInput.value.trim()
   publicLine('improv',line)
   if(session&&!v.humanOnly)return generate(v.card,v.beat+1,line)
   const cue=v.humanOnly?'':reply(v.card,v.beat,line).slice(0,250)
   send({card:v.card,beat:v.beat+1,line,cue,humanOnly:!!v.humanOnly})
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
   $('answer').textContent=v.cue?sources[v.source||'scripted']+' — '+v.cue:''
   if(studio){
     $('human').setAttribute('aria-pressed',!!v.humanOnly)
     $('human').textContent=v.humanOnly?'Add a scene partner':'People only'
     $('taskLabel').textContent=solo?'Your task':'Group task'
     $('respond').textContent=v.humanOnly?'Take turns acting it out.':'Respond out loud or act it out. Then tap Next cue.'
     $('line').textContent=v.line?'Last reply · '+v.line:''
     $('cueLabel').textContent=v.humanOnly?'Turn '+(v.beat+1):sources[v.source||'scripted']+' · '+v.beat
     $('answer').textContent=v.humanOnly?'Play the scene together.':v.cue
     $('speak').hidden=v.humanOnly
     updateButton()
   }
   prompt(c.name,$('task').textContent,v.beat?v.cue:'')
   if(audible)speak(!v.beat?$('task').textContent:v.humanOnly?v.line:v.cue)
 }
 return {
   open(){start(cards[0])},
   browse,resetModel,
   advance(){$('offers').requestSubmit()},
   change:shuffle,
   update(v,count=n,audible=true){
     if(!validCard(v))return
     n=count
     if(working&&v===current)return
     cancel()
     if(previousAI&&(v.card.name!==previousAI.card||v.beat!==previousAI.beat||v.cue!==previousAI.cue||v.source!==session))previousAI=null
     if(studio&&current?.card.name!==v.card.name){
       lineInput.value=''
       $('alternate').open=false
     }
     const modeChanged=!!current?.humanOnly!==!!v.humanOnly
     current=v
     if(modeChanged)resetModel(false)
     display(v,audible)
   },
   close(){alive=false;cancel();if(voice)speechSynthesis.cancel()}
 }
}
