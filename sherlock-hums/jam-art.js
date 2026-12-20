// This controller renders a score, never touches a microphone or creates an
// audio graph. Audio opt-in stays local even when a different player has the desk.
const shapes=[
 'M2 12H7L10 8L14 16L17 12H22',
 'M2 15L6 10L10 15M10 10L15 5L20 10M15 6V20',
 'M2 10L6 15L10 10M10 15L15 20L20 15M15 4V19',
 'M2 20V10Q12 -2 22 10V20M6 20V12Q12 4 18 12V20M10 20V14Q12 12 14 14V20',
 'M3 9H21V20H3ZM5 9L17 3M8 13V16M16 13V16',
 'M3 10V14M7 7Q12 12 7 17M12 5Q19 12 12 19M17 3Q26 12 17 21'
]
const tones=['#f8edcc','#ffd059','#c3a2fd','#71dcca','#ff8a71','#99ccff']
const names=['Dry','High','Low','Hall','Radio','Echo']
const legends=['Original sound','Up seven semitones','Down five semitones','Concert hall','Radio filter','Repeating echo']
const label=(el,value)=>{if(el.textContent!==value)el.textContent=value}
const pad=(preset,i)=>`<button type="button" class="jamPad" data-do="jamPreset" data-val="${i}" aria-pressed="false" title="${legends[i]}" style="--tone:${tones[i]}">
 <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[i]}"/></svg><b>${preset}</b>${i===1?'<small>+7</small>':i===2?'<small>−5</small>':''}
</button>`
function mount(grid,stage){
 if(!document.getElementById('jamStyle')){
   const link=document.createElement('link')
   link.id='jamStyle';link.rel='stylesheet';link.href=new URL('./jam-art.css?v=995bac9b348a',import.meta.url)
   document.head.append(link)
 }
 const el=document.createElement('section')
 el.id='jamDesk';el.setAttribute('aria-label','Borrowed Voices mixing desk')
 el.innerHTML=`<div class="jamTop">
  <div class="jamLead"><strong id="jamTarget"></strong><span id="jamFrom"></span></div>
  <div class="jamPulse" aria-hidden="true"><b>96 BPM</b><span><i></i><i></i><i></i><i></i></span></div>
 </div><div id="jamCue"></div>`+(stage?'':`
 <div class="jamButtons">
  <button type="button" id="jamPower" data-do="jamPower" aria-pressed="false">Enable the mix</button>
  <button type="button" id="jamMonitor" data-do="jamMonitor" aria-pressed="false" disabled>Hear myself</button>
  <button type="button" data-do="jamTest" disabled>Test sound</button>
 </div>
 <div class="jamPads" role="group" aria-label="Shared effects">${names.map(pad).join('')}</div>
 <div class="jamRail">
  <label for="jamWet">Wet mix</label>
  <input id="jamWet" type="range" min="0" max="100" value="0" step="1">
  <output id="jamAmount" for="jamWet">0%</output>
 </div>
 <div id="jamStatus" role="status">FX off. You hear the plain call.</div>
 <div class="jamNote">Use headphones before monitoring your own mic.</div>`)
 grid.after(el)
 return el
}

export class JamDesk {
 marks=new Map()
 set(s,grid,stage=false){
   const t=s.show
   if(!t?.jam||t.finished){this.close();return}
   if(!this.el){
     this.el=mount(grid,stage)
     this.dots=this.el.querySelectorAll('.jamPulse i')
     this.pads=this.el.querySelectorAll('.jamPad')
     this.wet=this.el.querySelector('#jamWet')
     this.wet?.addEventListener('input',()=>{
       this.keep=performance.now()+950
       this.level(this.wet.valueAsNumber)
     })
     this.wet?.addEventListener('pointerdown',()=>{this.dragging=true})
     for(const event of ['pointerup','pointercancel','lostpointercapture','blur'])
       this.wet?.addEventListener(event,()=>{this.dragging=false})
   }
   const actor=id=>s.players.find(p=>p.id===id)?.name||'AI'
   const self=t.strips.find(strip=>strip.id===s.me)
   const channel=t.strips.find(strip=>strip.id===t.target)||self
   const solo=t.target===s.me
   const effect=channel?.preset||0
   const agent=s.phase==='takeover'
   const duet=s.phase==='duet'
   const heading=stage?'The house mix':agent?'AI takeover':solo?'Mix your voice':'Mix '+actor(t.target)+'’s voice'
   const driver=s.players.find(p=>p.id===self?.controller)
   const by=self?.controller===s.me?'You':actor(self?.controller)+(driver?.bot?' (AI)':'')
   const chips=agent?'The agents control every channel.':duet?by+' on your effects · AI on levels':
     solo?'Choose an effect and set the amount.':by+' mixes your voice.'
   label(this.el.querySelector('#jamTarget'),heading)
   label(this.el.querySelector('#jamFrom'),stage?t.sub:chips)
   label(this.el.querySelector('#jamCue'),t.line||'')
   this.el.style.setProperty('--jamTone',tones[effect])
   this.syncBeat(s)
   if(!stage){
     const change=this.turn!==s.turn||this.phase!==s.phase||this.target!==t.target
     if(change||s.paused){this.keep=0;this.dragging=false}
     this.turn=s.turn;this.phase=s.phase;this.target=t.target
     this.pads.forEach((pad,i)=>{
        const pick=effect===i
        if(pad.getAttribute('aria-pressed')!==String(pick))pad.setAttribute('aria-pressed',String(pick))
        pad.disabled=s.paused||!t.canMix
     })
     this.wet.disabled=s.paused||!t.canLevel
     label(this.el.querySelector('.jamRail label'),t.canLevel?'Wet mix':'AI mix')
     if(!this.dragging&&(this.wet.disabled||performance.now()>this.keep))this.level(channel?.wet??0)
   }
   for(const tile of grid.querySelectorAll('[data-player]')){
     const strip=t.strips.find(q=>q.id===tile.dataset.player)
     if(!strip)continue
     let mark=this.marks.get(tile)
     if(!mark){
       mark=document.createElement('div')
       mark.className='jamFX';tile.append(mark)
       this.marks.set(tile,mark)
     }
     mark.style.setProperty('--jamTone',tones[strip.preset])
     mark.title='Mixed by '+actor(strip.controller)+(duet?' and AI':'')
     label(mark,names[strip.preset]+(strip.preset?' '+strip.wet+'%':''))
     tile.classList.toggle('jamFocus',!stage&&strip.id===t.target)
   }
 }
 level(value){
   this.wet.value=String(value)
   this.wet.style.setProperty('--amount',value+'%')
   label(this.el.querySelector('#jamAmount'),value+'%')
 }
 syncBeat(s){
   // Correct the local clock on every state projection, then move a quiet
   // pointer between four lights instead of flashing a screen or playing clicks.
   const step=60000/(s.show.bpm||96)
   const start=performance.now()-Math.max(0,(s.paused||s.now)-s.at)
   const pulse=()=>{
     const elapsed=performance.now()-start
     const beat=Math.floor(elapsed/step)%4
     this.dots.forEach((dot,i)=>dot.classList.toggle('now',beat===i))
     if(!s.paused&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
       this.tick=setTimeout(pulse,step-(elapsed%step)+1)
   }
   clearTimeout(this.tick)
   if(matchMedia('(prefers-reduced-motion: reduce)').matches||s.paused){
     this.dots.forEach(dot=>dot.classList.remove('now'))
   }else pulse()
 }
 close(){
   clearTimeout(this.tick)
   this.el?.remove()
   this.marks.forEach((mark,tile)=>{mark.remove();tile.classList.remove('jamFocus')})
   this.marks.clear()
   this.el=this.wet=this.dots=this.pads=null
   this.phase=this.turn=this.target=undefined
 }
}
