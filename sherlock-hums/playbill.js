import {wigs} from '../playtest/green-wear-hair.js?v=2'
import {scripts,programmeOrder} from './cinema.mjs?v=cr3'
import {btn,line,esc,guest,programme,renderBoard,renderFile} from './ui.js?v=fresh1'
import {stories,rooms} from './scenes.mjs?v=cr2'
import {exhibits,chosen,beats} from './overture.mjs'
import {props} from './room-objects.js'
const games=[
 ['murder','Midnight Murder','Find the killer'],
 ['shoulder','Over Your Shoulder','Catch a lie'],
 ['mystery','The Missing Hum','Truth or dare'],
 ['jam','Borrowed Voices','Trade voices'],
 ['radio','Pirate Choir','Copy four notes'],
 ['film','Cold Read','Stage a scene'],
 ['show','Just Between Us Chatbots','Improv in six acts']
]
const instructions={
 film:'Pick a scene and press Action. Read the big line and act out the italics. At a choice, tap your move. Back lets the director try another ending.',
 murder:'In the opening, tap an object to keep it or drag it around. The host starts the show. Listen for the chorus. After the lights come back, tap your claim to seal your alibi. The culprit must pick a false claim. Two players claim the same object. Open the witness letter, question the pair and vote. A tie lets the culprit escape. Hmmm signals suspicion to the room without casting a vote.',
 shoulder:'Choose a gift. When the agents return, mime it. Check the other player’s mime against your agent’s claim. Tap your agent to switch shoulders. Correct guess +2. Clear mime +1.',
 mystery:'Tell a truth, take a dare or pass. Each turn clears a suspect. Vote for the one left.',
 jam:'Enable the mix to hear effects. Trade controls, then let the AI take over. Your mic sends plain audio. Use headphones to monitor yourself.',
 radio:'Conduct four notes. Everyone else copies. A match scores one. A perfect group earns the conductor two.',
 show:'Improvise a line for each act. Vote in the fifth. Six scenes, then awards.'
}
export function help(format,nest=false,snapshots=false){
 if(snapshots&&!nest)return '<h4>Find the killer</h4><p>Take an object. After the scream, check your secret role. Share your film or, if you’re the killer, choose two guests to frame.</p><p>Make up two answers about the victim. Your object in a photo means you were there. A yes without your object or a no with it is a mismatch.</p><p>Each photo contradicts the killer and one different innocent guest. Vote for the guest who contradicts both photos. Most votes wins. A tie lets the killer escape.</p><p>Tap Hmmm to signal suspicion without voting.</p>'
 if(format==='ants')return '<p>You walk automatically. Turn around to change direction.</p><p>Switch on Mic. Voices fade as ants move apart. Bots are silent.</p><p>Carry sends a note to the next ant you pass. Chat reaches everyone.</p>'
 if(nest)return '<h4>The Queen Is Dead</h4><p>Switch on Mic to talk. Voices fade in as you approach each other along the tunnel. Turn around just after passing to walk and talk together. Leaving the nest restores room audio.</p><p>Find the poisoner. Every passing ant swaps a hint. Type a note and press Carry to send it privately at your next crossing. Turn around to change who you meet.</p><p>Choose an alibi, compare the props and open the witness clue. Vote together. A tie lets the poisoner escape.</p>'
 const items=games.filter(([k])=>!format||format===k)
 return items.map(([k,n])=>'<details '+(format?'open':'')+'><summary>'+n+'</summary><p>'+instructions[k]+'</p></details>').join('')+
   '<p class="micro">Mic and camera start off. Ask before recording.</p>'
}
export const gameTitle=s=>s.format==='ants'?'Ant Farm':s.format==='film'?'Cold Read':s.format==='murder'?(s.show?.story?.title||stories[s.setting]?.title||'Midnight Murder'):programme(s)
const title=s=>'<h3>'+esc(s)+'</h3>'
const sub=s=>'<p>'+esc(s)+'</p>'
const tag=s=>'<div class="mono">'+esc(s)+'</div>'
const pass=()=>btn('Pass','pass','link')
const next=(host,label='Next')=>host?line(btn(label+' →','cut','link'),btn('Pause','pause','textLink')):''
const choices=(arr,act='submit')=>arr.map((label,i)=>btn(label,act,'candidate',i)).join('')
const input=ph=>'<input id="answer" maxlength="220" placeholder="'+esc(ph)+'" aria-label="Optional answer">'
const files=(name,html)=>html?'<details><summary>'+esc(name)+'</summary>'+html+'</details>':''
const marks={
 key:'<circle cx="21" cy="20" r="12"/><circle cx="21" cy="20" r="7"/><path d="M27 30 53 56 57 52 51 46 56 41 52 37 47 42 42 37 46 33 42 29 38 33 31 26Z"/>',
 glove:'<path d="M22 54V44L8 26Q7 20 12 22L20 28V12Q22 5 26 12V26 7Q29 2 32 7V26 10Q36 5 39 10V27 17Q43 11 46 17V33L41 44V54ZM22 45H41M25 48V53M30 48V53M35 48V53"/>',
 rose:'<path d="M31 60Q39 42 30 27 8 27 13 10Q21 2 36 6 54 9 45 25L30 31M14 12Q40 30 38 12Q35 2 24 14Q37 17 30 11M36 42Q45 33 53 35L35 49M34 51Q17 53 13 35Q26 36 34 51"/>',
 cane:'<path d="M38 58V20C38 2 13 2 13 18A3 3 0 0 0 20 18C20 10 32 11 32 20L34 58ZM32 24H38M34 52H38M32 29H38"/>',
 watch:'<circle cx="32" cy="37" r="21"/><circle cx="32" cy="37" r="18"/><circle cx="32" cy="9" r="5"/><path d="M32 25V37L40 44M28 15H36M16 37h3M45 37h3"/>',
 fan:'<path d="M32 57 4 20Q30 -6 60 20ZM32 57 14 14M32 57 24 9M32 57V8M32 57 41 9M32 57 51 13M13 32Q33 16 51 32"/>',
 scarf:'<path d="M9 14Q41 -4 55 15L40 30 49 49 34 56 27 36 18 54 6 45 20 25ZM15 12L37 54M22 9L44 51M32 8L45 24M43 8L49 20M18 32L25 41M12 39L22 47"/>',
 ring:'<circle cx="32" cy="39" r="18"/><circle cx="32" cy="39" r="14"/><path d="M32 25 16 11 23 4H41L48 11ZM16 11H48M23 4L32 25 41 4"/>',
 midnight:'<circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="23"/><path d="M32 12V32L28 16M13 32h4M47 32h4M32 47v4M20 14l3 5M44 14l-3 5M20 50l3-5M44 50l-3-5"/>',
 verdict:'<path d="M20 13 36 29 47 18 31 2ZM16 16 33 33 36 29 20 13ZM31 3 47 19 50 16 34 0ZM6 50 27 27 31 31 10 54ZM24 54H55L58 60H21Z"/>'
}
export function prop(name){
 const key=Object.keys(exhibits).find(key=>exhibits[key][0]===name)
 if(!marks[name]&&key)return props[key].art.replace('<svg ','<svg class="stageProp" ')
 return '<svg class="stageProp" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(marks[name]||marks.midnight)+'</svg>'
}
// The spoken words also appear on muted screens. Only show one instruction
// at a time. The host starts the show even if guests are still exploring.
function opening(s,stage,host){
 const {scare,start,skin}=s.intro
 const mine=chosen(s,s.me)
 const without=s.players.filter(q=>!chosen(s,q.id))
 const count=s.players.length-without.length
 const collection=stage?'':mine?'<div class="held">'+props[mine].art+'<span>You have the <b>'+exhibits[mine][0]+'</b>.</span></div>':''
 const take=stage?'':line(btn(mine?'Switch object':'Choose from list','inventory','btn bordered'))
 const picking=collection+take
 if(s.phase==='lobby'){
   return (mine?title('You’re ready.'):title('Take an object.')+sub('Tap to keep one. After the scream, find the killer.'))+
     picking+(host?line(btn('Start the show','start')):sub('Waiting for the host to start.'))+
     '<p class="micro">Includes a scream and flickering stage lights.</p>'+
     (host?btn('Change room · '+rooms[skin][0],'roomSets','link'):'')
 }
 if(scare!==null){
   const dt=s.now-scare
   if(dt<beats.cry)return title('Hmmmmmm…')+sub('The room hums in a lower key.')
   if(dt<beats.reveal)return title('A scream!')+sub('The lights go out.')
   return title(rooms[skin][0])+sub(rooms[skin][1])
 }
 const t=s.now-start
 if(t<beats.melody)return title('Welcome to Sherlock Hmmms.')+collection
 if(t<beats.request)return title('Sherlock Hmmmmmms…')+collection
 const still=without.filter(p=>!p.bot).map(p=>p.name)
 return (s.phase==='welcome'?sub('If you have not already selected an object from the room, please do so at this time.'):
   title(mine||stage?'Waiting for objects':'Choose an object.'))+
   picking+(s.phase==='objects'&&still.length?sub('Still choosing · '+still.join(', ')):'')+
   (host&&s.phase==='objects'&&count<s.players.length?btn('Assign remaining objects','fillObjects','link'):'')
}
// Each guest has one object. Use the same seat numbers on the stage,
// the contact sheets, the ballot and the narrator's final roll call.
const objectName=key=>exhibits[key][0]
const printObject=key=>'<span class="impression" title="'+esc(objectName(key))+'">'+props[key].art+'</span>'
const sightings=[
 ['The pianist sold a wedding ring and bought two tickets to Paris.',
  'At eleven, the pianist hid one ticket under the piano lid. The other was torn in half.',
  'The second ticket bore the killer’s name.'],
 ['The magician bought a padlock and asked for two keys.',
  'At eleven, the magician locked an empty trunk. Someone knocked from inside.',
  'They found the spare key in the killer’s pocket.'],
 ['The tenor bought a jar of honey for his throat.',
  'At eleven, the tenor offered the understudy a spoonful. The understudy backed away.',
  'The killer had switched the spoons. Only one was poisoned.']
]
function conflicts(t,record){
 return t.objects.flatMap((key,i)=>record.photos.includes(key)!==record.answers[i]?[i+1]:[])
}
export function prints(s){
 const t=s.show
 if(!t?.snapshots||s.paused)return ''
 return t.records.map((record,i)=>{
   const {answers,photos}=record
   const roll=yes=>answers.flatMap((a,j)=>a===yes?[j+1]:[]).join(', ')||'—'
   const shots=photos.map(key=>{
     const seat=t.objects.indexOf(key)+1
     return '<span class="sighting" aria-label="'+esc('Guest '+seat+', '+objectName(key))+'">'+printObject(key)+'<b>'+seat+'</b></span>'
   }).join('')
   return '<section class="ledger"><h4>'+(i?'II · Backstage':'I · Market')+'</h4>'+
     '<div class="negative" aria-label="Guests on film">'+(shots||'<small>Nobody in frame</small>')+'</div>'+
     '<div class="reports"><div>Said yes</div><b>'+roll(true)+'</b><div>Said no</div><b>'+roll(false)+'</b></div>'+
     (t.finished?'<div class="disputed">Mismatch · '+conflicts(t,record).join(' & ')+'</div>':'')+'</section>'
 }).join('')
}
function snapshotBoard(s,stage,host){
 const t=s.show,m=stage?null:t.mine,story=sightings[s.intro.skin]
 if(t.finished){
   const credit=name=>(s.players.findIndex(p=>p.name===name)+1)+' · '+name
   const solved=t.solvers.length?'Solved by '+t.solvers.map(credit).join(', '):'No one solved it.'
   return title(credit(t.killer)+' did it.')+sub(story[2])+
     '<p class="solvers">'+esc(solved)+'</p>'+
     (host?line(btn('New show','cut')):'')+
     '<details class="tally"><summary>Votes</summary>'+t.votes.map(q=>'<div class="player"><span>'+esc(q.name)+'</span>→ '+esc(q.vote)+'</div>').join('')+'</details>'
 }
 const owner=(key,i,forge)=>{
   const own=s.players[i].id===s.me
   if(own&&forge)return ''
   const name=(i+1)+' · '+(own?'You':s.players[i].name)
   return '<button type="button" class="owner" data-do="'+(forge?'plant':'submit')+'" data-val="'+(forge?key:i)+'" '+
     (forge?'aria-pressed="false"':!m||m.submitted||own?'disabled':'')+' aria-label="'+esc(name+' · '+objectName(key))+'">'+
     printObject(key)+'<span>'+esc(name)+'</span></button>'
 }
 const tray=forge=>'<div class="owners">'+t.objects.map((key,i)=>owner(key,i,forge)).join('')+'</div>'
 if(s.phase==='alibi'){
   if(!m||m.submitted)return title('Collecting the film…')
   if(m.killer){
     return sub('Pick two guests to frame. One in each photo. Your own story will be false both times.')+tray(true)+
       '<button type="button" class="btn primary wide" data-do="submit" id="forge" disabled>Plant evidence</button>'
   }
   return title('Hand over your film.')+sub('The killer has altered two photos to frame two guests.')+
     '<button class="sharePrint btn primary wide" type="button" data-do="submit" data-val="0">Share film</button>'
 }
 if(s.phase==='market'||s.phase==='backstage'){
   const second=s.phase==='backstage'
   const prompt=second?'Did you see the victim backstage?':'Did you see the victim at the market yesterday?'
   const storyBeat=sub(story[second?1:0])+title(prompt)
   if(t.submittedCount===s.players.length)return storyBeat+sub('Developing the photograph…')
   if(!m||m.submitted)return storyBeat+sub(m?'You said '+(m.answer?'yes.':'no.')+' Waiting for the others…':'Waiting for the witnesses…')
   return storyBeat+'<div class="testimony">'+['Yes','No'].map((label,i)=>
     '<button type="button" class="btn bordered witnessChoice" data-do="submit" data-val="'+(1-i)+'">'+label+'</button>').join('')+'</div>'+
     '<p class="micro">'+(m.killer?'Whatever you say, the film will show the opposite.':second?'Your object in the photo means you were there.':'You decide what you saw. We’ll compare it to the film.')+'</p>'
 }
 if(m?.submitted)return title('Vote sealed.')
 return title('Who lied twice?')+sub(m?.killer?'Vote for someone else. A tie lets you escape.':
   'Each photo contradicts two guests. Look for a missing “yes” or a “no” on film. Vote for the guest who lied twice.')+tray(false)
}
function murder(s,stage,host){
 if(s.show.snapshots)return snapshotBoard(s,stage,host)
 const t=s.show,m=stage?null:t.mine
 const story=t.story,[guilty,clear]=story?.roles||['Killer','Innocent']
 if(t.finished){
   return tag(t.caught?'Caught':t.accused?'Wrong guest':'Tie · culprit escapes')+
    title(t.killer+' did it.')+(story?sub(t.caught?story.caught:story.escaped):'')+t.votes.map(q=>'<div class="player"><span>'+esc(q.name)+'</span>→ '+esc(q.vote)+'</div>').join('')+
    (host?s.intro?line(btn('New show','cut')):line(btn('Deal again','cut'),btn('Lobby','reset','btn bordered')):'')
 }
 if(s.phase==='alibi'){
   if(!m)return title('Seal your alibis')+sub(t.scene)
   const role=tag('Private · '+(m.killer?guilty:clear))
   if(m.submitted)return role+title('Alibi sealed.')+sub('Waiting for the others…')
   return role+title(m.killer?'Pick a false claim.':'Claim your object.')+sub(t.scene)+
     tag('Tap to seal your alibi')+choices(m.choices.map(q=>'I had the '+q+'.'))+(m.killer?pass():'')
 }
 const hint='Only one '+t.clue.prop+'. It was '+t.clue.detail+'.'
 return tag(m?.killer?guilty+' · divert suspicion':'Witness clue')+(s.props&&!stage?btn('Open the witness letter','witness','btn bordered'):title(hint))+
   (m&&!m.submitted?sub(story?.question||'Question the pair. Tap the killer.'):tag(m?'Vote sealed':'Discuss and vote'))+
   '<div class="suspects">'+t.claims.map((q,i)=>{
     const match=q.prop===t.clue.prop
     const disabled=!m||m.submitted||s.players[i].id===s.me
     return '<button class="candidate'+(match?' duplicate':'')+'" data-do="submit" data-val="'+i+'" '+(disabled?'disabled':'')+'>'+prop(q.prop)+'<b>'+esc(q.name)+'</b><span>'+esc(q.label)+'</span></button>'
   }).join('')+'</div>'+(m&&!m.submitted?pass():'')
}
function shoulder(s,stage,host){
 const t=s.show,m=stage?null:t.mine
 const who=t.partners.find(q=>q.id===s.me)?.name
 if(t.finished)return title(t.sub)+tag(t.foiled+' correct · '+t.fooled+' fooled')+
   (!stage?line(btn('Receipts ↓','credits','link'),host?btn('Lobby','reset'):''):'')
 if(s.phase==='huddle')return title('They’re conspiring.')+sub('At least one label is a lie.')+next(host,'Call back')
 if(s.phase==='unmask')return title('The truth')+t.receipts.map(q=>'<div class="receipt"><strong>+'+q.points+'</strong><b>'+esc(q.partner)+(q.actual===q.claim?' told the truth':' lied')+'</b><p>'+esc(q.sender+' → '+q.name+' · '+q.actual)+'</p></div>').join('')+next(host,t.bar===t.limit?'Scores':'Next')
 if(!m)return title(s.phase==='pack'?'Choose a gift':'Watch the mime')
 if(s.phase==='pack'){
   if(t.submitted)return title('Gift sealed')+sub(m.packed||'Your partner picked.')
   return title('Pick a secret gift.')+'<div class="gifts">'+t.choices.map((q,i)=>'<button class="candidate" data-do="submit" data-val="'+i+'">'+esc(q)+(i===m.suggestion?'<small>'+esc(who)+'’s pick</small>':'')+'</button>').join('')+'</div>'+btn('Let '+who+' pick','pass','link')
 }
 return tag('Mime for '+m.recipient)+title(m.packed)+
   tag('Watch '+m.sender)+(m.hint?sub(m.hint):sub('Watch their hands.'))+
   '<div class="claim"><b>'+esc(who)+'</b> “'+esc(m.claim)+'.”</div>'+
   (t.submitted?tag(m.vote||'Passed'):line(btn('Trust','submit','btn primary',0),btn('Bluff','submit','btn bordered',1))+pass())
}
export function scenePicker(id,selected){
 const groups=['Comedy','Studio','Drama']
 return '<select class="scenePicker" aria-label="Choose a scene" id="'+id+'">'+groups.map(group=>
   '<optgroup label="'+group+'">'+programmeOrder.filter(i=>scripts[i].section===group).map(i=>
     '<option value="'+i+'"'+(i===selected?' selected':'')+'>'+esc(scripts[i].title)+' · '+scripts[i].roles.length+' parts</option>'
   ).join('')+'</optgroup>').join('')+'</select>'
}
export function filmSource(t){
 const source=t.source?'<a target="_blank" rel="noopener noreferrer" href="'+esc(t.source)+'">'+esc(t.credit)+' ↗</a>':esc(t.credit)
 const report=t.set==='news'&&t.edition?'<br>'+esc(t.note):''
 return '<div class="filmSource">'+source+report+'</div>'
}
function hairPicker(s){
 const selection=s.show.hair?.[s.me]
 const choices=s.show.set==='news'?[{id:'',label:'My hair'}]:
   [{id:'',label:'Scene costume'},{id:'own',label:'My hair'}]
 return '<label class="shotPicker">Hair<select id="filmHair">'+choices.concat(wigs).map(w=>
   '<option value="'+w.id+'"'+(selection===w.id?' selected':'')+'>'+esc(w.label)+'</option>'
 ).join('')+'</select></label>'
}
function shotPicker(s){
 const t=s.show
 if(t.set!=='news')return ''
 return '<label class="shotPicker">Shot<select id="newsWindow"><option value="">Two anchors</option>'+
   t.roles.map(q=>'<option value="'+esc(q.id)+'"'+(t.window===q.id?' selected':'')+'>Inset · '+esc(guest(s,q.id).name)+' ('+esc(q.name)+')</option>').join('')+
   '</select></label>'
}
export function board(s,stage){
 const host=!stage&&s.host===s.me,t=s.show
 if(t?.ants)return ''
 if(s.paused)return title('Paused')+sub('Call still live.')+(host?btn('Resume','pause'):'')
 if(s.intro&&!t)return opening(s,stage,host)
 if(t?.film){
   const shot=(host?shotPicker(s):'')+(stage?'':hairPicker(s))
   const cast=t.roles.map((role,i)=>'<div class="player"><span>'+esc(role.name)+'</span><b>'+esc(role.id===s.me?'You':guest(s,role.id).name)+'</b></div>').join('')
   if(t.finished)return title(t.title)+filmSource(t)+(host?btn('Another take','film','btn primary','reset'):'')+cast
   if(s.phase==='casting'){
     const bulletin=t.set==='news'?
      (host?btn('Load news & weather','bulletin','btn bordered'):'')+
      '<p class="micro"><a target="_blank" rel="noopener" href="https://open-meteo.com/">Open-Meteo</a> · <a target="_blank" rel="noopener" href="https://spaceflightnewsapi.net/">Spaceflight News API</a></p>':''
     return (host?scenePicker('filmPick',t.script):title(t.title))+
       filmSource(t)+(t.set==='news'&&t.edition?'':sub(t.note))+shot+bulletin+
       (t.standIn?tag("One extra AI reader"):"")+cast+
       (host?line(btn('Recast','film','btn bordered','rotate'),btn('Action','film','btn primary','next')):sub('Waiting for action.'))
   }
   const mine=t.actor===s.me&&!stage,role=t.roles.find(q=>q.id===t.actor),next=t.index===t.count-1?'Cut':'Next line'
   const moves=t.choices&&(host||mine)?'<div class="forkMoves">'+t.choices.map((label,i)=>btn(label,'filmMove','btn primary',i)).join('')+'</div>':''
   return tag((t.index+1)+' / '+t.count+' · '+role.name)+title(mine?'Your line':guest(s,t.actor).name)+
    '<blockquote>'+esc(t.text)+'</blockquote><p><i>'+esc(t.direction)+'</i></p>'+
    (t.sound?tag('Sound · '+t.sound):'')+moves+
    line(host?btn('Back','film','btn bordered','back'):'',moves?'':host?btn(next,'film','btn primary','next'):mine?btn(next,'submit'):'')+
    shot+(host?btn('Change scene','film','link','reset'):'')+filmSource(t)
 }
 if(s.phase==='lobby'){
   if((s.format==='film')&&host)return title('Cast')+
    line(btn(s.players.length===1?'Play with AI':'Choose scene →','start'),s.standins?.length?btn('+ AI','bot','btn bordered'):'')+
    s.players.filter(q=>q.bot).map(q=>'<div class="player"><span>'+esc(q.name)+'</span>'+btn('Remove','remove','warning',q.id)+'</div>').join('')
   const lobbyVoice=s.format==='murder'&&stories[s.setting]?.set==='nest'?sub('Proximity voice starts when the ants move.'):''
   if(!host)return title('Waiting for the host')+sub(gameTitle(s))+lobbyVoice
   return title(gameTitle(s))+lobbyVoice+
    (s.format==='mystery'?'<select id="casePick" aria-label="Case">'+s.cases.map((c,i)=>'<option value="'+i+'" '+(s.case.index===i?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select>':'')+
    line(btn('Start →','start'),s.standins?.length?btn('+ AI','bot','btn bordered'):'')+
    (s.format==='murder'&&s.players.length<3?sub('AI fills empty seats.'):'')+
    s.players.filter(q=>q.bot).map(q=>'<div class="player"><span>'+esc(q.name)+'</span>'+btn('Remove','remove','warning',q.id)+'</div>').join('')
 }
 if(t?.murder)return (host&&s.props&&!s.intro?btn('Scene · '+(t.story?.title||'Change set')+' ↗','roomSets','link'):t.story?tag(t.story.title):'')+murder(s,stage,host)
 if(t?.shoulder)return shoulder(s,stage,host)
 if(t?.jam&&!t.finished)return tag(t.progression)+title(t.title)+sub(t.line)+next(host,s.phase==='duet'?'Finish':'Next')
 if(t?.music&&!t.finished){
   const heard=!!t.musicCue
   const cue=t.leak||(heard?t.submitted?'Conduct or echo the melody.':'Which shape?':t.submitted?'Follow the conductor.':'Choose a shape. Conduct it.')
   return tag(t.progression)+title(t.title)+sub(cue)+
     (heard?'<div class="pitchPlot">'+t.musicCue.map(n=>'<i style="bottom:'+((n-50)*4)+'%"></i>').join('')+'</div>'+(stage?'':btn('Replay','repeat','link')):'')+
     (!stage&&!t.submitted?choices(t.choices)+pass():'')+next(host)
 }
 if(t&&!t.finished){
   return tag(t.progression)+title(t.title)+sub(stage?t.sub:t.task)+
    (!stage&&!t.submitted?choices(t.choices)+input('Your line')+line(btn('Send','post'),pass()):'')+
    (t.answers||[]).map(q=>'<p><b>'+esc(q.name)+'</b> '+esc(q.line)+'</p>').join('')+next(host)
 }
 if(!t&&s.phase==='choose'){
   const mine=s.me===s.actor&&!stage
   return title(mine?'Your turn':guest(s,s.actor).name+'’s turn')+sub(s.case.intro)+
     (mine?line(btn('Truth','pick','btn primary','truth'),btn('Dare','pick','btn bordered','dare'))+pass():'')
 }
 if(!t&&s.phase==='act'){
   const mine=s.me===s.actor&&!stage,a=s.act
   return tag((mine?'Your':guest(s,s.actor).name+'’s')+' '+a.kind)+title(a.prompt)+sub([a.twist,a.extra].filter(Boolean).join(' '))+
     (mine&&s.secret?tag('Private clue')+sub(s.secret.body):'')+(a.response?sub(a.response):'')+
     (mine?input('Your line')+line(btn('Done','done'),pass()):stage?'':line(
       btn('Applaud · '+a.claps,'clap','btn primary','',a.clapped),
       s.config.autoTwist&&!a.extra?btn('Twist','twist','btn bordered'):''))
 }
 if(!t&&s.phase==='vote'){
   const me=guest(s,s.me)
   return tag('Vote · '+s.players.filter(q=>q.voted).length+' / '+s.players.length)+title(s.case.question)+
     (stage?'':me?.voted?sub('Vote sealed'):s.case.suspects.map((q,i)=>
     '<button class="candidate" data-do="ballot" data-val="'+i+'"><b>'+esc(q.name)+'</b><small>'+esc(q.alibi)+'</small></button>').join(''))+
     (host?btn('Close vote','reveal','link'):'')
 }
 return renderBoard(s,stage)
}
export function file(s,stage){
 const t=s.show
 if(!t&&(s.phase==='lobby'||s.intro))return ''
 if(t?.ants||t?.film||t?.murder)return ''
 if(t?.shoulder)return files('Scores',s.players.map(q=>'<div class="player">'+esc(q.name)+' + '+esc(t.partners.find(p=>p.id===q.id)?.name)+'<b>'+q.score+'</b></div>').join(''))
 if(t?.jam)return files('Channels',renderFile(s,stage))
 if(t?.music)return files('Scores',s.players.map(q=>'<div class="player">'+esc(q.name)+'<b>'+q.score+'</b></div>').join(''))
 if(t)return (s.phase==='choir'?'<div class="keyboard">'+['Do','Re','Mi','Sol','La'].map((c,j)=>btn(c,'note','smallbtn',[55,57,59,62,64][j])).join('')+'</div>':'')+files('Scene',sub(t.sub)+(t.leak?sub(t.leak):''))
 return s.phase==='vote'?renderFile(s,stage):files('Clues · '+s.evidence.length+' / 3',renderFile(s,stage))
}
