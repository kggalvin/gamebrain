// This conversation belongs only to the current Everyone floor. Nothing from
// a private line, including its history or unsent text, feeds the host.
import {Conversation} from './conversation.js?v=jam1'
import {dialogue} from '../playtest/character-profiles.mjs'
import {selectVoice,voiceBytes} from './paired-voice.js?v=jam1'

const $=id=>document.getElementById(id)
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))

export function roomChat({current,profiles,voice,voices,refreshMic,canListen,canPlay,notice}){
 const form=$('roomAsk'),agent=$('roomAgent'),input=$('roomText'),log=$('roomLog')
 const listen=$('roomListen'),status=$('roomStatus')
 const model=new Conversation()
 let floor=null,queue=Promise.resolve(),playback=Promise.resolve(),listening=false,deadline
 const seat=id=>current()?.state?.seats.find(q=>q.id===id)
 const number=id=>current().state.seats.findIndex(q=>q.id===id)+1
 const valid=(scope,q)=>floor===scope&&!scope.signal.aborted&&seat(q.agent)?.agent&&seat(q.from)
 function setListening(on){
   listening=on
   listen.setAttribute('aria-pressed',String(on))
   listen.textContent=on?'Cancel listening':'Ask by mic'
   agent.disabled=on
 }
 function reset(){
   floor?.abort()
   floor=null
   model.close()
   queue=playback=Promise.resolve()
   clearTimeout(deadline)
   setListening(false)
   input.value=status.textContent=''
   log.replaceChildren()
   agent.replaceChildren()
 }
 function render(s){
   const active=s.floor?.kind==='all'
   const agents=s.seats.filter(q=>q.agent)
   $('roomChat').hidden=!active||!agents.length
   if(!active)return
   if(!floor)floor=new AbortController()
   const before=agent.value
   if([...agent.options].map(o=>o.value).join()!==agents.map(q=>q.id).join()){
     agent.replaceChildren(...agents.map(q=>new Option('Seat '+number(q.id),q.id)))
     if(agents.some(q=>q.id===before))agent.value=before
     else setListening(false)
   }
   $('roomHelp').textContent='The room sees your question. The host’s AI replies to everyone.'
 }
 function ask(text){
   if(!floor||!text||!agent.value)return
   if(!current()?.askAgent(agent.value,text)){
     status.textContent='Wait a few seconds and try again.'
     return
   }
   input.value=''
   status.textContent='Waiting for seat '+number(agent.value)+'…'
   clearTimeout(deadline)
   deadline=setTimeout(()=>{status.textContent='No answer yet. Check that the host is still here.'},45000)
 }
 form.onsubmit=e=>{e.preventDefault();ask(input.value.trim())}
 listen.onclick=()=>{
   if(!floor)return
   if(!listening&&!canListen())return notice('Turn on Mic and share it with everyone first.')
   setListening(!listening)
   refreshMic()
 }
 function hear(text){
   if(!listening||!floor||!canListen())return
   setListening(false)
   refreshMic()
   ask(text)
 }
 function question(q){
   const scope=floor
   if(!scope)return
   queue=queue.then(async()=>{
     if(!valid(scope,q))return
     const who=seat(q.agent),s=current().state
     const useAdapter=s.floor.by===s.host&&model.paired()
     const feedback=line=>{if(valid(scope,q))status.textContent=line}
     try{
       await Promise.all([voices(),useAdapter?profiles.discover():null])
       if(!valid(scope,q))return
       const profile=profiles.get(who.portrait)
       const {talk,profile:tuning}=dialogue(profile)
       const scene={talk,shared:true,speaker:number(q.from),useAdapter}
       if(!useAdapter||profiles.supported)scene.profile={...tuning,words:Math.min(24,tuning.words)}
       const answer=await model.ask(who.portrait,q.text,feedback,scene)
       if(!answer||!valid(scope,q))return
       const text=answer.replace(/\s+/g,' ').trim().slice(0,220)
       const byAgent=$('agentVoice').value==='@cast'
       const choice=selectVoice(byAgent?profile.voice:$('agentVoice').value,byAgent?profile.settings:undefined)
       let audio=null
       // Only the jam's dedicated budget is available to the public table.
       if(choice?.link.jam){
         feedback('Preparing room voice…')
         try{audio=await voiceBytes(choice,text,scope.signal)}catch{}
       }
       if(!valid(scope,q))return
       if(!current().answerAgent({from:q.from,agent:q.agent,question:q.text,text,audio})){
         feedback('That turn expired. Ask again.')
       }
     }catch{feedback('The host could not generate a reply. Try again.')}
   }).catch(()=>{})
 }
 function turn(t){
   const scope=floor
   if(!scope||!valid(scope,t))return
   if(t.from===current().state.me)clearTimeout(deadline)
   status.textContent=''
   for(const [id,text] of [[t.from,t.question],[t.agent,t.text]]){
     const row=document.createElement('p'),name=document.createElement('b')
     name.textContent='Seat '+number(id)+'  '
     row.append(name,document.createTextNode(text))
     log.append(row)
   }
   while(log.childElementCount>12)log.firstChild.remove()
   log.scrollTop=log.scrollHeight
   if(!canPlay(t.agent))return
   playback=playback.then(async()=>{
     if(!valid(scope,t)||!canPlay(t.agent))return
     const ok=await voice.speak(t.agent,seat(t.agent).name,t.text,t.audio)
     if(!ok&&valid(scope,t))status.textContent='Turn on sound to hear the next reply.'
     const end=Date.now()+25000
     while(valid(scope,t)&&voice.playing?.id===t.agent&&Date.now()<end)await wait(80)
   }).catch(()=>{})
 }
 return {render,reset,question,turn,hear,get listening(){return listening},setListening}
}
