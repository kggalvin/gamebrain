import {speeds,voiceDefaults} from './character-profiles.mjs'

const title=s=>s[0].toUpperCase()+s.slice(1)
const percent=n=>Math.round(n*100)+'%'
const dials=[
  ['speed','Response speed',1,3,1,n=>title(speeds[n-1])],
  ['words','Reply length',8,80,1,n=>'Up to '+n+' words'],
  ['range','Topic range',1,3,1,n=>['Stay on topic','Related','Explore'][n-1]],
  ['tone','Tone',1,5,1,n=>['Serious','Sincere','Natural','Playful','Funny'][n-1]]
]
const sound=[
  ['speed','Speaking speed',.7,1.2,.01,n=>n.toFixed(2)+'×'],
  ['stability','Stability',0,1,.01,percent],
  ['similarity_boost','Similarity',0,1,.01,percent],
  ['style','Style exaggeration',0,1,.01,percent]
]

// Open in either game. Editing is a draft until the player chooses Apply.
// All server-provided labels go through textContent or native option text.
export function editProfiles({store,ids,names,seats=[],selected=0,enabled,jam=false,voiceSettings=false,onApply}){
  const draft=store.draft(ids)
  const many=ids.length>1
  const dialog=document.createElement('dialog')
  dialog.className='profileEditor'
  dialog.setAttribute('aria-labelledby','profileHeading')
  dialog.innerHTML=`
    <header><h2 id="profileHeading">Character Lab</h2>
      <button type="button" class="peClose" aria-label="Cancel">×</button></header>
    <div class="peBody">
      <div class="peRoster"><div class="pePeople" role="group" aria-label="Characters"></div>
        <button type="button" id="shuffleVoices">Shuffle voices</button>
        <p class="peHint" id="swapHint"></p>
      </div>
      <div class="peOptions">
        <div class="peTitle"><h3 id="peCharacter"></h3><button type="button" id="peReset">Reset settings</button></div>
        <div class="peSelects">
          <label>Voice<select id="peVoice"></select></label>
          <label>Chat model<select id="peModel"></select></label>
        </div>
        <div id="peFilter">
          <input type="search" id="peSearch" placeholder="Filter models" aria-label="Filter chat models" autocomplete="off">
          <span class="peHint" id="peCount" role="status"></span>
        </div>
        <p class="peHint" id="peRoute"></p>
        <div class="peGrid" id="peDialogue"></div>
        <details id="peSound"><summary>ElevenLabs voice settings</summary>
          <div class="peGrid" id="peDelivery"></div>
          <label class="peCheck"><input type="checkbox" id="peBoost">Speaker boost</label>
          <p class="peHint">Lower stability adds variation. Higher style exaggerates the voice’s usual delivery.</p>
        </details>
        <p class="peHint" id="peStatus" role="status"></p>
      </div>
    </div>
    <footer><div><label class="peCheck"><input type="checkbox" id="peEnable">Read replies in assigned voices</label>
      <p class="peHint" id="peCost">Paired speech sends lines to the voice provider and uses credits.</p></div>
      <button type="button" id="peApply">Apply</button></footer>`
  document.body.append(dialog)
  const el=id=>dialog.querySelector('#'+id)
  const voice=el('peVoice'),model=el('peModel'),enable=el('peEnable')
  const profile=()=>draft.profiles[selected]
  const paired=!!store.link
  const advanced=store.supported
  const voices=store.voices
  if(jam)el('peCost').textContent='ElevenLabs speech is available to all players during the jam.'
  else if(!paired&&voices.length)el('peCost').textContent='Installed voices run on this device. Pair this tab for ElevenLabs.'
  enable.checked=enabled&&!!voices.length
  if(!voices.length){
    voice.add(new Option('On device',''))
    voice.disabled=true
    enable.parentElement.hidden=true
    el('peCost').textContent=paired?'No paired voices available.':'Pair AI in Game Deck for voices and chat models.'
  }
  for(const v of voices)voice.add(new Option(v.via+' · '+v.label,v.id))
  model.add(new Option('Follow response speed',''))
  const group=document.createElement('optgroup')
  group.label='Pin one model'
  const search=el('peSearch')
  el('peFilter').hidden=store.models.length<10
  function filter(){
    const needle=search.value.trim().toLowerCase()
    const results=store.models.filter(id=>id.toLowerCase().includes(needle))
    const chosen=profile().model
    group.replaceChildren()
    el('peCount').textContent=results.length===1?'1 match':results.length+(needle?' matches':' models')
    if(chosen&&!results.includes(chosen)){
      const prefix=store.models.includes(chosen)?'Pinned':'Unavailable'
      group.append(new Option(prefix+' · '+chosen,chosen))
    }
    for(const id of results)group.append(new Option(id,id))
    if(group.childElementCount)model.append(group)
    else group.remove()
    model.disabled=!group.childElementCount
    model.value=chosen
  }
  search.oninput=filter
  search.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();model.focus()}
    if(e.key==='Escape'&&search.value){e.preventDefault();search.value='';filter()}
  }
  el('shuffleVoices').hidden=!many||voices.length<2
  el('swapHint').textContent=!voices.length?'':voices.length>=8?
    'Choosing a voice in use swaps the two assignments.':'Some agents share a voice.'
  dialog.querySelector('.peRoster').hidden=!many
  const people=dialog.querySelector('.pePeople')
  const options=names.map((name,i)=>{
    const button=document.createElement('button')
    button.type='button'
    const who=document.createElement('b'),detail=document.createElement('span')
    who.textContent=name
    button.append(who,detail)
    button.onclick=()=>{search.value='';selected=i;show()}
    people.append(button)
    return button
  })
  function route(){
    const p=profile(),speed=speeds[p.speed-1]
    const first=store.presets[speed]
    el('peRoute').textContent=!paired||store.link.voiceOnly?'Dialogue runs on this device.':
      !advanced?'Update the paired server to unlock model choice and extended settings.':
      p.model?'Pinned to '+p.model+'. Speed still affects microphone pauses in Graphogram.':
      first?title(speed)+' tries '+first+' first. A fallback may use another provider.':
      'No chat models available. Check the pairing.'
  }
  const draw=[]
  function slider(parent,[field,label,min,max,step,format],audio){
    const row=document.createElement('div')
    const tag=document.createElement('label'),out=document.createElement('output'),input=document.createElement('input')
    input.id=parent+'-'+field
    Object.assign(input,{type:'range',min,max,step})
    tag.htmlFor=input.id
    tag.textContent=label
    out.setAttribute('for',input.id)
    const update=()=>{
      const text=format(+input.value)
      out.value=text
      input.setAttribute('aria-valuetext',text)
    }
    input.oninput=()=>{
      if(audio)profile().settings[field]=+input.value
      else profile()[field]=+input.value
      update()
      if(!audio&&field==='speed')route()
    }
    draw.push(()=>{
      input.value=audio?(profile().settings[field]??voiceDefaults[field]):profile()[field]
      update()
    })
    row.append(tag,out,input)
    el(parent).append(row)
  }
  for(const d of dials)slider('peDialogue',d,false)
  for(const d of sound)slider('peDelivery',d,true)
  el('peBoost').onchange=()=>{profile().settings.use_speaker_boost=el('peBoost').checked}
  function show(){
    const p=profile()
    options.forEach((button,i)=>{
      button.setAttribute('aria-pressed',i===selected)
      button.lastChild.textContent=voices.find(v=>v.id===draft.profiles[i].voice)?.label||'On device'
    })
    el('peCharacter').textContent=names[selected]+(seats[selected]?' · Seat '+seats[selected]:'')
    voice.value=p.voice
    if(!p.voice&&voices.length){if(!voice.querySelector('option[value=""]'))voice.add(new Option('Choose a voice',''),0);voice.value=''}
    filter()
    el('peSound').hidden=!(advanced||voiceSettings)||voices.find(v=>v.id===p.voice)?.via!=='ElevenLabs'
    el('peBoost').checked=p.settings.use_speaker_boost??voiceDefaults.use_speaker_boost
    for(const fn of draw)fn()
    route()
  }
  voice.onchange=()=>{
    if(!voice.value)return show()
    draft.assign(selected,voice.value)
    enable.checked=true
    show()
  }
  el('shuffleVoices').onclick=()=>{
    draft.shuffle()
    enable.checked=true
    show()
    el('peStatus').textContent='Voices shuffled. Conversation settings stay with each agent.'
  }
  el('peReset').onclick=()=>{draft.reset(selected);show()}
  model.onchange=()=>{profile().model=model.value;search.value='';filter();route()}
  el('peApply').onclick=()=>{
    const before=store.link
    store.refresh()
    if(store.link!==before){
      el('peStatus').textContent='Pairing changed. Close this window and reopen Character Lab.'
      return
    }
    if(enable.checked&&draft.profiles.some(p=>!p.voice)){
      el('peStatus').textContent='Choose a voice to read replies aloud.'
      return
    }
    const stored=draft.save()
    dialog.close()
    onApply({read:enable.checked&&!!voices.length,stored,selected})
  }
  dialog.querySelector('.peClose').onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  show()
  dialog.showModal()
}
