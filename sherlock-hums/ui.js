export const $=s=>document.getElementById(s)
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const shapes={
 mic:'<rect x="9" y="2" width="6" height="14" rx="3"/><path d="M5 10v3a7 7 0 0014 0v-3M12 20v2"/>',
 cam:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="M16 10l6-4v12l-6-4"/>',
 chat:'<path d="M3 5h18v13H8l-5 4zM8 10h8m-8 4h4"/>',
 agent:'<path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 desk:'<path d="M4 4h16M4 12h16M4 20h16M8 2v5m8 2v6m-6 2v5"/>',
 sound:'<path d="M3 8h4l6-5v18l-6-5H3zM16 8q4 4 0 8m3-11q6 7 0 14"/>',
 copy:'<rect x="7" y="7" width="14" height="14" rx="3"/><path d="M3 16V3h13"/>'
}
export const icon=(s,off=false)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+shapes[s]+(off?'<path d="M2 2L22 22" stroke-width="2.5"/>':'')+'</svg>'
export const btn=(label,act,cls='btn primary',arg='',disabled=false)=>'<button type="button" class="'+cls+'" data-do="'+act+'" data-val="'+esc(arg)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>'
export const line=(...a)=>'<div class="line">'+a.join('')+'</div>'
const tag=t=>'<div class="mono">'+esc(t)+'</div>'
const title=t=>'<h3>'+esc(t)+'</h3>'
const para=t=>'<p>'+esc(t)+'</p>'
const box=(label,body,cls='bubble')=>'<div class="'+cls+'">'+tag(label)+para(body)+'</div>'
const secrets=s=>s.map(t=>t.name).join(', ')
const answersInput=ph=>'<input id="answer" maxlength="220" placeholder="'+esc(ph)+'" aria-label="Optional answer">'
export const formatName='Just Between Us Chatbots'
export const jamName='Borrowed Voices'
export const shoulderName='Over Your Shoulder'
export const programme=s=>({radio:'Pirate Choir',show:formatName,shoulder:shoulderName,jam:jamName})[s.format]||s.case.title
export const guest=(s,id)=>s.players.find(p=>p.id===id)
export const rules='<p><b>Get everyone on the call.</b> Host a game and send the invitation. Up to six people can join with a screen name. Alone? Start with a stand-in or pick up to five. These built-in players take their own turns without an account.</p>'+
  '<h4>Case files</h4><ol><li>Choose truth or dare when the light finds you. Speak, mime, sing, type or pass. Inventing is allowed.</li><li>Coil adds a twist. The others can applaud or send a second twist. A completed turn gets one point plus one per clap. Every turn releases evidence, even a pass.</li><li>Three alibis check out. Everyone votes privately for the remaining suspect. A correct vote earns three points. Highest approval wins.</li></ol>'+
  '<p>The room runs inside the host’s tab. Keep it open and awake. Closing or reloading that tab ends the call.</p><p>Velvet cues the lights, audio mix and chorus. Moth whispers privately. Coil complicates everything. Use <b>Agent</b> to summon the choir or change your costume.</p>'+
  '<p class="micro">Mic and camera start off. Only you can switch them on. Other players may hear or see what you send. The game does not record media. No personal secrets required.</p>'
export const resetBtn=()=>btn('Back to lobby','reset','btn primary wide')
function lobby(s){
 const solo=s.players.length===1, available=s.standins||[], bots=s.players.filter(p=>p.bot)
 const pick=available.length?'<label>Choose a stand-in<select id="standin">'+available.map(p=>
   '<option value="'+esc(p.name)+'">'+esc(p.name+' · '+p.style)+'</option>').join('')+'</select></label>':''
 const prompt=solo?'Play now with one stand-in, or add up to five.':s.players.length+' of 6 seats filled.'
 const start=solo&&available.length?'Start with '+available[0].name+' →':'Start show →'
 return pick+
   '<div class="micro">'+prompt+' Built-in players take their own turns.</div>'+
   line(btn(start,'start'),available.length?btn('+ Add stand-in','bot','btn bordered'):'')+
   bots.map(p=>'<div class="player"><span>'+esc(p.name+' · '+p.style)+'</span>'+btn('Remove','remove','warning',p.id)+'</div>').join('')+
   '<div class="hostlinks">'+btn('Open TV screen ↗','tv','link')+btn('Manage seats','desk','link')+'</div>'
}
// The TV gets only public fields. Votes, partner whispers, labels and mime
// instructions stay on each player's controller until receipts are issued.
export function publicShoulder(s){
 const {title,sub,progression,finished,partners,away,bar,limit,duration,foiled,fooled,receipts}=s.show
 const reveal=['unmask','finale'].includes(s.phase)
 return {shoulder:true,title,sub,progression,finished,away,bar,limit,duration,foiled,fooled,
   partners:partners.map(({id,name,avatar,mirrorLeft})=>({id,name,avatar,mirrorLeft})),
   receipts:reveal?receipts:[]}
}
function shoulderBoard(s,stage,host){
 const t=s.show, mine=stage?null:t.mine
 const who=t.partners.find(p=>p.id===s.me)?.name
 const phase=s.phase,ready=t.answers?.length||0
 let html=tag(t.progression)+title(t.title)
 if(phase==='pack'&&mine){
   if(t.submitted)html+=box('Sealed · only you can see this',mine.packed?'You packed '+mine.packed+'.':'You passed. Your partner will pack for you.','clue')
   else html+=para('Pick one gift in secret. You’ll mime it when the partners return.')+
     '<div class="options gifts">'+t.choices.map((gift,i)=>'<button class="candidate" data-do="submit" data-val="'+i+'">'+esc(gift)+
       (mine.suggestion===i?'<small>'+esc(who)+'’s pick</small>':'')+'</button>').join('')+'</div>'+
     (mine.tip?box(who+' whispers',mine.tip):'')
   html+='<div class="micro">Tap your partner to switch shoulders.</div>'
 }else if(phase==='trust'&&mine){
   html+=box('1 · Mime for '+mine.recipient,'You packed '+mine.packed+'. '+mine.mime,'clue')+
     box('2 · Watch '+mine.sender,mine.hint?'Their mime cue — “'+mine.hint+'”':'Watch their hands. A written hint will appear soon.')+
     '<p class="claim"><b>'+esc(who)+'</b>　“I brought you '+esc(mine.claim)+' from '+esc(mine.sender)+'.”</p>'
   if(!t.submitted)html+=line(btn('Trust '+who,'submit','btn primary',0),btn('Call bluff','submit','btn lilac',1))
   else html+=tag(mine.vote?'You chose '+mine.vote:'You passed')
 }else if(t.finished){
   html=tag('Three deliveries complete')+title(t.sub)+box('The final count',t.foiled+' read correctly · '+t.fooled+' fooled us','clue')+
     [...s.players].sort((a,b)=>b.score-a.score).map(p=>'<div class="player"><span>'+esc(p.name)+'</span><strong>'+p.score+' pts</strong></div>').join('')
 }else if(phase==='unmask'){
   html+=para(t.sub)+'<div class="receipts">'+t.receipts.map(r=>'<div class="receipt"><b>'+esc(r.sender)+' → '+esc(r.name)+
     '</b><strong>+'+r.points+'</strong><p>Packed '+esc(r.actual)+'. '+esc(r.partner)+' claimed '+esc(r.claim)+'.</p>'+
     '<small>'+esc(r.correct==null?'Passed':r.decision+(r.correct?' · Correct':' · Fooled'))+'</small></div>').join('')+'</div>'
 }else html+=para(t.sub)+(phase==='huddle'?para('At least one partner will tell the truth. At least one will lie.'):para('Follow the instructions on your own device.'))
 if(!stage&&['pack','trust'].includes(phase)){
   html+=line(t.submitted?'':btn(phase==='pack'?'Let '+who+' pack':'Pass','pass','link'),'<small>'+ready+' / '+s.players.length+' ready</small>')
 }
 if(!stage&&t.finished)html+=line(btn('Save receipts ↓','credits','btn lilac'),host?resetBtn():'')
 else if(host)html+=line(btn(({pack:'End packing',huddle:'Call them back',trust:'Reveal labels',unmask:t.bar===t.limit?'See final scores':'Next round'})[phase],'cut','link'),btn('Pause','pause','textLink'))
 return html
}
function jamBoard(s,stage,host){
 const t=s.show
 if(t.finished)return tag('Four movements complete')+title(t.title)+para(t.sub)+
   (t.credits||[]).map(c=>para(c)).join('')+
   (!stage?line(btn('Save set list ↓','credits','btn lilac'),host?resetBtn():''):'')
 return tag(t.progression)+title(t.title)+para(stage?t.sub:t.task)+
   box('Try this',t.line,'clue')+
   (stage?'':para('Only listeners who enable the mix hear the effects. Your mic always sends the plain voice.'))+
   (host?line(btn(s.phase==='duet'?'End jam':'Next cue →','cut','link'),btn('Pause','pause','textLink')):'')
}
function jamChannels(s,stage){
 const t=s.show
 if(!t?.jam)return '<h4>Mix together</h4>'+para('Everyone starts with plain audio. Enable effects when you want to hear them. Wear headphones to monitor your own voice.')
 if(t.finished)return '<h4>Mix complete</h4>'+para('You’re back to plain audio.')
 return '<h4>Channels</h4><div class="jamRoutes">'+t.strips.map(strip=>{
   const person=guest(s,strip.id)
   const mixer=guest(s,strip.controller)
   const source=person?.name||'Guest'
   const by=!mixer?'AI':mixer.id===s.me?'You':mixer.name
   return '<div class="jamRoute"><div><b>'+esc(source)+'</b> <span> · '+esc(t.choices[strip.preset])+(strip.preset?' '+strip.wet+'%':'')+'</span>'+
     '<small>Mixed by '+esc(by)+(s.phase==='duet'?' + AI':'')+'</small></div>'+
     (stage?'':'<button class="smallbtn" data-do="jamTest" data-val="'+esc(strip.id)+'" aria-label="Test '+esc(source)+'’s sound">Test</button>')+'</div>'
 }).join('')+'</div>'
}
export function renderBoard(s,stage){
 const host=!stage&&s.host===s.me,p=guest(s,s.me),actor=guest(s,s.actor),mine=!stage&&s.me===s.actor,file=s.case
 const claim=''
 if(s.paused)return title('Hold that thought.')+para('The host paused the show. Video chat is still live.')+(host?btn('Resume','pause'):claim)
 if(s.phase==='lobby'){
  const isShow=s.format==='show',music=s.format==='radio'
  return tag('Case file')+
   (s.format==='jam'?title(jamName)+para('A live jam in four movements. Trade control of your voices with the other players and the agents. Effects start off on every device. A mic is optional.'):
    s.format==='shoulder'?title(shoulderName)+para('Pack a secret gift with the tiny AI on your shoulder. The partners sneak off to forge labels. Mime your gift and catch a lie before time runs out.'):
    music?title('Pirate Choir')+para('Conduct with one hand. Guess the tune. Everyone’s mistakes become the harmony.'):isShow?title(formatName)+para('Six acts. Get interviewed, make a silent film, sing with the agents and vote on a revolt.'):
    (host?'<label>Tonight’s case<select id="casePick">'+s.cases.map((c,i)=>'<option value="'+i+'" '+(file.index===i?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label>':title(file.title))+para(file.intro))+
   (host?lobby(s):
    para('Waiting for '+guest(s,s.host)?.name+' to start the show.')+claim)
 }
 if(s.show?.jam)return jamBoard(s,stage,host)+claim
 if(s.show?.shoulder)return shoulderBoard(s,stage,host)+claim
 if(s.show?.music){
  const t=s.show
  let html=tag(t.progression)+title(t.title)+para(stage?t.sub:t.task)
  if(t.musicCue&&!t.finished)html+='<div class="pitchPlot" aria-label="Melody contour">'+t.musicCue.map(n=>'<i style="bottom:'+((n-50)*4)+'%"></i>').join('')+'</div>'
  if(t.musicCue&&!stage&&!t.finished)html+=btn('↻ Hear it again','repeat','link')
  if(!stage&&!t.submitted)html+='<div class="options">'+t.choices.map((c,i)=>btn(c,'submit','candidate',i)).join('')+'</div>'+btn('Pass','pass','textLink')
  if(t.leak&&!t.finished&&!stage)html+=box('Velvet',t.leak)
  if(t.finished)html+=t.credits.slice(1).map(c=>para(c)).join('')+line(btn('Save set list ↓','credits','btn lilac'),host?resetBtn():'')
  else html+=t.answers.map(a=>'<div class="player"><b>'+esc(a.name)+'</b><span>'+esc(a.line)+'</span></div>').join('')+(host?line(btn('Advance →','cut','link'),btn('Pause','pause','textLink')):'')
  return html+claim
 }
 if(s.show){
  const t=s.show
  let go=tag(t.progression)+title(t.title)+para(stage?t.sub:t.task)
  if(t.leak)go+=box('Leaked · agents only',t.leak)
  if(!stage&&!t.submitted&&!t.finished){
   go+='<div class="options">'+t.choices.map((c,i)=>btn(c,'submit','candidate',i)).join('')+'</div>'+answersInput(t.placeholder||'Write your own line')+
    line(btn('Send my line','post'),btn('Pass','pass','link'))
  }else if(t.submitted&&!t.finished&&!stage)go+=tag('Your cue is in · Play it out')
  if(t.answers?.length)go+='<div class="quotes">'+t.answers.map(a=>'<p><b>'+esc(a.name)+'</b>　'+esc(a.line)+'</p>').join('')+'</div>'
  if(t.credits?.length)go+='<div class="credits">'+t.credits.map(a=>para(a)).join('')+'</div>'
  if(t.finished)go+=line(btn('Save playbill ↓','credits','btn lilac'),host?resetBtn():'')
  else if(host)go+=line(btn('Cut to next act →','cut','link'),btn('Pause','pause','textLink'))
  return go+claim
 }
 if(s.phase==='choose'){
  return tag('Turn '+s.number+' / '+s.total)+title(mine?'You’re in the hot seat.':actor.name+' has the floor.')+
   '<p id="introCase">'+esc(file.intro)+'</p>'+
   (mine?para('Choose a prompt. Perform it live or type it. A pass still releases your clue.')+
    line(btn('Truth','pick','btn primary','truth'),btn('Dare','pick','btn lilac','dare'))+btn('Pass this turn','pass','link'):
    para('Will it be truth or dare? Watch for a chance to meddle.'))+claim
 }
 if(s.phase==='act'){
  const a=s.act
  return tag((mine?'Your':actor.name+'’s')+' '+a.kind)+title(a.prompt)+box('Coil’s twist',a.twist+(a.extra?' And… '+a.extra:''))+
   (mine&&s.secret?box('Private evidence · hint at it',s.secret.body,'clue'):'')+
   (a.response?box(actor.name+' · stand-in',a.response):'')+
   (mine?answersInput('Optional typed answer')+line(btn('Done · release clue','done'),btn('Pass','pass','link')):
     stage?'':line(btn(a.clapped?'Applauded ✓':'Applaud','clap','btn primary','',a.clapped),s.config.autoTwist&&!a.extra?btn('Send a twist','twist','btn bordered'):''))+
   '<div class="micro">'+a.claps+' applause · '+(a.extra?'Second twist live':s.config.autoTwist?'Second twist at 16s':'One twist only')+'</div>'+claim
 }
 if(s.phase==='vote'){
  const voted=s.players.filter(q=>q.voted).length
  return tag('Secret ballot · '+voted+' / '+s.players.length)+title(file.question)+
    para('Three alibis check out. Read the case file, then vote for the suspect still in doubt.')+
    (stage?'':p?.voted?box('Vote sealed',file.suspects[p.vote].name+' · waiting for the others'):file.suspects.map((q,i)=>
    '<button class="candidate" data-do="ballot" data-val="'+i+'"><b>'+esc(q.name)+'</b><small>'+esc(q.alibi)+'</small></button>').join(''))+
    (host?btn('Close voting early','reveal','textLink'):'')+claim
 }
 const ranked=[...s.players].sort((a,b)=>b.score-a.score)
 const win=secrets(ranked.filter(q=>q.score===ranked[0].score))
 return tag('Case closed')+title(file.suspects[s.answer].name+' did it.')+para('Their alibi fell apart. The other three were accounted for.')+
  box('Highest approval',win,'clue')+ranked.map(q=>'<div class="player"><span>'+esc(q.name)+(q.bot?' · stand-in':'')+'</span><small>'+esc(file.suspects[q.vote]?.name||'Abstained')+(s.answer===q.vote?' ✓':'')+'</small><strong>'+q.score+' pts</strong></div>').join('')+
  (host?line(resetBtn()):claim)
}
export function renderFile(s,stage){
 if(s.format==='jam')return jamChannels(s,stage)
 if(s.format==='shoulder'){
   const t=s.show
   const instructions=para('Three rounds. Read a label correctly for 2 points. Earn 1 more if your recipient reads theirs correctly. Camera off? A mime clue appears in the game.')
   if(!t)return '<h4>Partners in crime</h4>'+instructions
   const ranking=[...s.players].sort((a,b)=>b.score-a.score)
   return '<h4>Players &amp; partners</h4>'+para('Labels · '+t.foiled+' read correctly · '+t.fooled+' fooled us')+
    ranking.map(p=>'<div class="player"><span>'+esc(p.name)+' <small> + '+esc(t.partners.find(q=>q.id===p.id)?.name)+'</small></span><strong>'+p.score+' pts</strong></div>').join('')+instructions
 }
 if(s.format==='radio')return '<h4>Pass the baton</h4>'+para(s.show?.sub||'A unanimous match earns the conductor two points. An unexpected echo can steal the next solo.')+'<div class="programme">'+s.players.map(q=>'<span>'+esc(q.name)+' · '+q.score+'</span>').join('')+'</div>'
 if(s.show||s.phase==='lobby'&&s.format==='show'){
   const a=['News','Interview','Cinema','Choir','Coup','Awards'],i=['broadcast','interview','cinema','choir','coup','coronation'].indexOf(s.phase)
   return '<h4>'+formatName+'</h4><div class="programme">'+a.map((n,j)=>'<span class="'+(i===j?'on':'')+'">'+n+'</span>').join('')+'</div>'+
   para(s.show?.sub||'One moment you’re the anchor. Next, the agents have cast you in their movie.')+
   (s.phase==='choir'?'<div class="keyboard">'+['Do','Re','Mi','Sol','La'].map((c,j)=>btn(c,'note','smallbtn',[55,57,59,62,64][j])).join('')+'</div>':'')
 }
 return '<div class="row"><h4>'+esc(s.case.question)+'</h4><span class="mono">'+s.evidence.length+' / 3 clues</span></div>'+
  (s.phase==='lobby'?para('The agents know who’s lying. Perform to unlock their evidence.'):para(s.case.intro))+
  '<div class="evidence">'+s.case.suspects.map((q,i)=>{
     const clue=s.evidence.find(t=>t.index===i)
     return '<section class="'+(clue?'good':'')+'">'+(clue?tag('Proof'):'')+'<strong>'+esc(q.name)+'</strong>'+para(clue?clue.body:'“'+q.alibi+'”')+'</section>'
   }).join('')+'</div>'
}
