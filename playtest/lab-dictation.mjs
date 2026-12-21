import {connection} from './ai.js'
import {scribeSession} from './lab-scribe.mjs'
import {speechSession} from './semantic-speech.mjs'

// One user gesture, one turn. Interim text never enters the outgoing message.
export function installDictation(){
  const $=id=>document.getElementById(id)
  const box=$('dictation'),message=$('message'),send=$('send'),form=$('messageForm')
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
  const paired=!!connection()
  if((!Speech&&!paired)||window.isSecureContext===false){
    box.textContent='Dictation unavailable in this browser. Type your reply below.'
    return {stop(){}}
  }
  box.innerHTML=`
    <p id="dictationNotice">Your browser may send audio to its speech service. The lab saves no audio.</p>
    <div class="dictationBar">
      <button id="dictate" type="button" aria-describedby="dictationNotice">Dictate</button>
      <select id="dictationProvider" aria-label="Speech recognition" hidden>
        <option value="browser">Browser</option>
        <option value="live">ElevenLabs live</option>
      </select>
      <select id="dictationMode" aria-label="After dictation">
        <option value="edit">Edit first</option>
        <option value="send">Auto-send final</option>
      </select>
      <span id="dictationStats"></span>
    </div>
    <p id="dictationState" role="status" aria-atomic="true"></p>`
  const button=$('dictate'),mode=$('dictationMode'),stats=$('dictationStats'),state=$('dictationState')
  const provider=$('dictationProvider'),notice=$('dictationNotice')
  provider.hidden=!paired
  function disclosure(){
    const live=paired&&provider.value==='live'
    notice.textContent=live?'Dictate streams your microphone to ElevenLabs until a pause or Cancel. The lab saves no audio.':
      Speech?'Your browser may send audio to its speech service. The lab saves no audio.':
        'Browser dictation unavailable. Select ElevenLabs live or type your reply.'
    button.disabled=!live&&!Speech
  }
  provider.addEventListener('change',disclosure)
  disclosure()
  let active
  function stop(){
    active?.stop()
    state.textContent=''
  }
  function start(){
    if(active)return stop()
    if(send.disabled){
      state.textContent='Wait for the current reply before dictating.'
      return
    }
    const draft=message.value
    const auto=mode.value==='send'&&!draft.trim()
    let first=null,final=null,words=''
    const began=performance.now()
    const elapsed=()=>Math.round(performance.now()-began)
    const time=n=>n===null?'—':n+' ms'
    function timing(){
      stats.textContent='From tap · First partial '+time(first)+' · Final '+time(final)
    }
    function deliver(){
      if(draft!==message.value){
        state.textContent='Your text changed. Dictate again to add to it.'
        return
      }
      const full=draft.trimEnd()+(draft.trim()?' ':'')+words
      const clipped=full.length>message.maxLength
      message.value=full.slice(0,message.maxLength).replace(/[\uD800-\uDBFF]$/,'')
      if(auto&&!clipped&&!send.disabled){
        state.textContent=''
        form.requestSubmit(send)
      }else{
        state.textContent=clipped?'Reply shortened to '+message.maxLength+' characters. Review before sending.':
          'Edit your reply or press Send.'
        message.focus()
      }
    }
    const callbacks={
      live:false,
      state(text){state.textContent=text==='Dictating'?'Listening… Pause to finish.':text},
      preview(text){
        if(text&&first===null){first=elapsed();timing()}
        state.textContent=text||'Listening…'
      },
      final(text){
        words=text
        final=elapsed()
        timing()
      },
      finish(reason){
        if(session!==active)return
        clearTimeout(timeout)
        active=null
        button.textContent='Dictate'
        mode.disabled=provider.disabled=false
        if(words)deliver()
        else {
          stats.textContent=''
          state.textContent=reason||'No speech received. Try again or type your reply.'
        }
      }
    }
    const session=paired&&provider.value==='live'?scribeSession(callbacks):speechSession(Speech,callbacks)
    active=session
    button.textContent='Cancel'
    mode.disabled=provider.disabled=true
    timing()
    const timeout=setTimeout(()=>session.stop('Dictation timed out. Try again or type your reply.'),30000)
    window.dispatchEvent(new Event('lab-listening'))
    session.start()
  }

  button.addEventListener('click',start)
  form.addEventListener('submit',stop,true)
  message.addEventListener('input',stop)
  window.addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  document.addEventListener('keydown',event=>{if(event.key==='Escape')stop()})
  for(const id of ['portrait','version'])$(id)?.addEventListener('change',stop)
  return {stop}
}
