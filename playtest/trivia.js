import {mount,$,text} from './party.js'
import {questions,asides} from './trivia-deck.js'

import {ask,configured} from './ai.js'

let voice=false,spoken,reading=''
function say(line) {
  reading=line
  if (!voice||!line||spoken===line) return
  spoken=line
  speechSynthesis.cancel()
  const call=new SpeechSynthesisUtterance(line)
  call.lang='en-US'
  call.pitch=.84
  call.rate=.97
  speechSynthesis.speak(call)
}
$('speak').disabled=!window.speechSynthesis
$('speak').onclick=()=>{
  voice=!voice
  $('speak').setAttribute('aria-pressed',voice)
  text('speak',voice?'Voice on':'Voice off')
  if (voice) {spoken=null;say(reading)}
  else speechSynthesis.cancel()
}
window.addEventListener('pagehide',()=>{if (voice) speechSynthesis.cancel()})

// Only a published question and its known answer ever reach the optional host.
// Neither the score nor advancing the room waits for the gateway.
async function afterReveal(card,set) {
  const fallback=()=>set(asides[Math.floor(Math.random()*asides.length)])
  try {
    if (!configured()) return fallback()
    const response=await Promise.race([
      ask('trivia',{question:card.prompt,answer:card.correct}),
      new Promise(resolve=>setTimeout(()=>resolve(null),4500))
    ])
    if (typeof response==='string'&&response.trim()) set(response.trim().slice(0,180))
    else fallback()
  } catch { fallback() }
}

function render(state,{seat,send}) {
  const idle=state.phase==='idle',ended=state.phase==='reveal',final=ended&&state.round===5
  text('round',idle?'Trivia · 1–5 players':'Question '+state.round+' / 5')
  text('prompt',idle?'Five questions. One point each.':state.prompt)
  text('rule',idle?'Play alone or invite friends. Pick one answer in 30 seconds.':
    ended?'':(state.pick!==undefined?'Locked in · ':'Choose one · ')+state.locked+' / '+state.seats.length+' answered')
  const correct=ended?state.options[state.correct]:''
  const line=idle?'My planet takes 165 years to go around the Sun. I’ll give you 30 seconds.':
    ended?state.aside||'Tuning in…':'Question '+state.round+' coming in from the outer planets.'
  text('aside',line)
  text('origin',ended&&state.aside?(asides.includes(state.aside)?'Scripted':'AI host'):'')
  if (idle) say('Alec Tribeck here, from Neptune. '+line)
  else if (!ended) say(state.prompt+' '+state.options.join('. ')+'.')
  else if (state.aside) say('The answer is '+correct+'. '+line)
  else if (voice) speechSynthesis.cancel()
  // Another player's pick updates the count. Preserve focus on unanswered options.
  const stamp=state.turn+'-'+state.pick+'-'+state.phase
  if ($('options').dataset.show!==stamp) {
    $('options').dataset.show=stamp
    paintOptions(state,ended,send)
  }
  let result=''
  if (ended) {
    result=state.correct===state.pick?'Correct. +1':(state.pick===undefined?'No answer. ':'Answer · ')+correct
    if (final) {
      const highest=Math.max(...state.seats.map(s=>s.points))
      const best=state.seats.filter(s=>s.points===highest).map(s=>seat(s.id))
      result+=state.seats.length===1?' · Score '+highest+'/5':
        ' · '+(best.length>1?'Tie · ':'Winner · ')+best.join(' + ')+' ('+highest+'/5)'
    }
  }
  text('result',result)
  const source=questions.find(q=>q.prompt===state.prompt)?.source
  $('source').hidden=!ended||!source
  if (ended&&source) $('source').href=source
}

function paintOptions(state,ended,send) {
  $('options').replaceChildren()
  for (const [i,value] of (state.options||[]).entries()) {
    const button=document.createElement('button')
    button.textContent=value
    button.dataset.letter='ABCD'[i]
    button.disabled=ended||state.pick!==undefined
    button.setAttribute('aria-pressed',state.pick===i)
    if (ended&&state.correct===i) button.classList.add('correct')
    button.onclick=()=>send('answer',i)
    $('options').append(button)
  }
}

mount({mode:'trivia',deck:questions,render,afterReveal})

