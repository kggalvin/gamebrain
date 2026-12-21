import {Room} from './room.js?v=3'
import {CameraMasks} from './camera-masks.js'
import {act,deal,departed,tick,view} from './mafia.mjs?v=2'

const masks=new CameraMasks()
const $=id=>document.getElementById(id)
const text=(id,value)=>{ if($(id).textContent!==value)$(id).textContent=value }
const notice=value=>text('notice',value)
const count=()=>Number($('size').value)
let room,server=null,state=null,connected=false,busy=false
const feeds=new Map()

function lobby(){
  $('print').append($('eye'))
  $('eye').setAttribute('viewBox',matchMedia('(max-width:700px)').matches?'0 38 570 322':'0 0 570 620')
  $('table').hidden=true
  $('people').replaceChildren()
  $('home').hidden=false
  document.body.dataset.phase='home'
  $('start').hidden=!room.host
  $('start').disabled=busy
  $('size').disabled=!room.host||busy
  $('host').hidden=$('join').hidden=busy||connected
  $('waiting').hidden=!connected
  $('leave').hidden=!connected&&!busy
  $('devices').hidden=!connected
  $('intro').hidden=connected
  text('start',connected?'Deal roles':'Play solo')
  const bots=count()-room.ids.length
  text('cast',`${bots} bot${bots===1?'':'s'} · ${count()>=7?2:1} Mafia`)
  text('code',room.code||'')
  text('lobbyNote',room.host?'Deal when everyone is here.':'Waiting for the host to deal.')
  $('lobby').replaceChildren(...room.ids.map((id,i)=>{
    const tile=document.createElement('div')
    const tag=document.createElement('span')
    tag.textContent=(id===room.id?'You':'Player '+(i+1))+(i===0?' · Host':'')
    tile.innerHTML=portrait(i)
    tile.append(tag)
    place(tile,id)
    return tile
  }))
}

function place(tile,id){
  const feed=feeds.get(id)
  if(!feed)return
  tile.append(feed,masks.sync(feed))
  tile.classList.toggle('camera',!feed.hidden)
  feed.play().catch(error=>{
    if(error.name!=='AbortError'&&feed.isConnected&&feed.srcObject&&!feed.muted)$('listen').hidden=false
  })
}

function stream(id,source){
  const video=feeds.get(id)||document.createElement('video')
  video.autoplay=video.playsInline=true
  video.muted=id===room.id
  video.srcObject=source
  video.hidden=!source?.getVideoTracks().length
  if(source)feeds.set(id,video)
  else{masks.remove(video);feeds.delete(id);video.remove()}
  const tile=state?$('people').children[state.people.findIndex(p=>p.id===id)]:$('lobby').children[room.ids.indexOf(id)]
  if(tile){
    tile.classList.toggle('camera',!video.hidden)
    if(source)place(tile,id)
  }
}

function setup(){
  state=server=null
  connected=busy=false
  $('listen').hidden=true
  for(const feed of feeds.values())feed.srcObject=null
  masks.close()
  feeds.clear()
  room=new Room({
    stream,
    media({mic,cam,busy,error}){
      for(const [id,on,title] of [['mic',mic,'Mic'],['cam',cam,'Camera']]){
        $(id).disabled=busy
        $(id).setAttribute('aria-pressed',String(on))
        text(id,title+(on?' on':' off'))
      }
      if(error)notice(error)
    },
    status:notice,
    ready(){
      busy=false
      connected=true
      notice('')
      if(!state)lobby()
    },
    admit:()=>!server&&confirm('Let a player join? They will see and hear any camera or mic you have turned on.'),
    roster(ids){
      for(const [id,v] of feeds)if(!ids.includes(id)){masks.remove(v);v.srcObject=null;feeds.delete(id)}
      if(room.host){
        if(server)departed(server,ids)
        publish()
      }else if(!state)lobby()
    },
    receive(type,data,from){
      // Accept actions only from the channel that the host bound to each seat.
      if(room.host&&type==='action'&&server&&act(server,from,data))publish()
      if(!room.host&&type==='frame'&&from===room.ids[0]&&data){
        if(data.lobby&&[5,6,7,8].includes(data.lobby)){
          state=null
          $('size').value=data.lobby
          lobby()
        }else if(data.people?.[data.me]?.id===room.id)show(data)
      }
    },
    end(reason){
      setup()
      notice(reason)
    }
  },'gamebrain-mafia-v2')
  masks.install(room)
  lobby()
}

// Every frame is private to its recipient. Never broadcast the host's view.
function publish(){
  if(!room.host)return
  for(const id of room.ids.slice(1)){
    const frame=server?view(server,id):{lobby:count()}
    if(frame)room.emit('frame',frame,id)
  }
  if(server)show(view(server,room.id))
  else {state=null;lobby()}
}

function send(type,target=null,body=''){
  if(!state)return
  const data={game:state.game,turn:state.turn,type,target,text:body}
  if(room.host){
    if(act(server,room.id,data))publish()
  }else room.emit('action',data)
}

function begin(){
  if(!room.host||busy)return
  server=deal(room.ids,count())
  publish()
}

function home(){
  if(!room.host)return
  if(!connected)return room.close('Back in the lobby · devices off')
  server=null
  publish()
}

// Angular portraits printed through strips of wire mesh. Faces belong to seats,
// never to roles. The drawings remain the same as the day turns to night.
function portrait(i){
  const x=[3,-6,6,0,10,-4,-9,7][i]
  const brow=[2,-3,1,-5,5,-1,4,0][i]
  const shape=[17,26,8,23,12,21,26,14][i]
  const direction=i%2?-1:1
  const angle=[-4,11,2,-14,0,6,16,-9][i]
  const silhouette=[
    'M-55 -24L-37 -63L32 -75L48 -32L74 -25L-69 -12Z',
    'M-60 46L-55 -44L-23 -71L34 -56L53 -42L59 56L35 45L31 -28L-4 -50L-39 -25L-35 36Z',
    'M-47 -39L-38 -56L11 -71L48 -57L54 3L39 -27L-23 -12L-34 -27L-34 17L-52 7Z',
    'M-60 74L-55 -50L-24 -68L32 -61L54 -31L44 59L24 63L40 -25L7 -41L-17 4L-27 24L-24 45Z',
    'M-63 -48L0 -78L35 -62L60 -24L34 -17L-15 -41L-44 8Z',
    'M-59 32L-49 -46L6 -77L38 -57L53 -9L31 -38L8 -30L-2 -47L-38 -27L-25 19Z',
    'M-52 -8L-68 -44L-17 -84L47 -65L57 -30L-26 -27Z',
    'M-66 -10L-48 -57L8 -70L50 -45L58 23L34 42L36 -27L-16 -33L-21 2L-52 -6Z'
  ][i]
  const glasses=[
    '<path d="M-45 -34L44 -44L45 -40L-44 -28Z" fill="#f6eed9"/>',
    '<path d="M-39 -3L-28 15L-9 12L-4 -5L4 -6L10 10L31 5L37 -12Z" fill="none" stroke="#f6eed9" stroke-width="3"/>',
    '<path d="M-43 -7L-31 14L-8 13L-6 -10Z" fill="#101112" stroke="#f6eed9" stroke-width="1.8"/>',
    '',
    '<path d="M-25 23L3 29L28 17L15 42L-15 40Z" fill="#101112"/>',
    '<g fill="none" stroke="#f6eed9" stroke-width="3"><circle cx="-19" cy="3" r="13"/><circle cx="18" cy="-2" r="14"/></g>',
    '<path d="M-53 -14L53 -20L16 -4Z" fill="#101112"/>',
    '<path fill="#101112" d="M-37 -11H4L2 5L-21 18L-32 8ZM7 -11L44 -21L33 9L12 12Z"/><path fill="#f6eed9" d="M-30 3L-17 -7H-14L-28 6ZM20 9L39 -13L31 7Z"/>'
  ][i]
  return `<svg class="portrait" viewBox="0 0 160 142" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
   <defs><pattern id="h${i}" width="4" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(${-16+i*5})"><rect width="2.2" height="6" fill="#101112"/></pattern></defs>
   <path fill="#101112" d="M0 142L${52+x} 114V76H${108+x}V112L160 142Z"/>
   <g transform="translate(${80+x} 66) scale(${direction} 1) rotate(${angle})">
    <path fill="#101112" d="M-51 -28L-36 -55L${10+x} -69L${42-brow} -46L52 -13L39 38L${shape} 62L-17 57L-46 20Z"/>
    <path fill="#f6eed9" d="M-33 -35L8 -55L39 -37L31 36L${shape} 54L-8 45L-25 20Z"/>
    <path fill="url(#h${i})" d="M-28 -34L17 -56L${brow} 11L23 49L-12 47L-45 15Z"/>
    <path fill="#101112" d="M-47 4L-7 -5L-5 14L-26 32L-42 10ZM-4 -1L38 -13L31 0L8 11L12 23L-5 24ZM-39 -9L-34 -22L8 -17L42 -27L44 -14L5 -9Z"/>
    <path fill="#f6eed9" d="M-31 2L-15 -1L-12 3L-19 6ZM8 -1L28 -7L24 -1L12 3Z"/>
    <path fill="#101112" d="M-23 -3h6v9h-6zM17 -7h6v8h-6zM-12 34L25 ${32+brow}L6 38Z"/>
    <path fill="#101112" d="${silhouette}"/>${glasses}
   </g>
   <path fill="#101112" d="M0 57L160 33V43L0 63ZM0 89L160 68V73L0 93Z"/>
  </svg>`
}

function seats(fresh){
  const deck=$('people')
  if(fresh){
    deck.replaceChildren()
    deck.dataset.seats=state.people.length
    state.people.forEach((p,i)=>{
      const tile=document.createElement('button')
      tile.innerHTML=portrait(i)+'<span class="marker"></span><span class="name"></span><span class="tag"></span>'
      tile.onclick=()=>send(state.phase==='discuss'?'accuse':'choose',i)
      deck.append(tile)
      if(p.id)place(tile,p.id)
    })
  }
  const s=state
  s.people.forEach((p,i)=>{
    const tile=deck.children[i],me=i===s.me,seen=s.seen.includes(i)
    tile.disabled=!s.choices.includes(i)||s.phase==='discuss'&&s.accused!==null
    tile.classList.toggle('out',!p.alive)
    tile.classList.toggle('human',Boolean(p.id))
    tile.classList.toggle('mine',me)
    tile.classList.toggle('marked',s.accused===i)
    tile.querySelector('.name').textContent=p.name
    tile.querySelector('.tag').textContent=[me?'You':p.id?'Live':'Bot',p.role].filter(Boolean).join(' · ')
    tile.querySelector('.marker').textContent=!p.alive?'Out':seen?'Seen':s.accused===i?'Accused':''
  })
}

function instructions(s,mine){
  if(s.winner)return s.winner==='Mafia'?'The town has lost its majority.':'Every member of the Mafia is out.'
  if(!mine.alive)return 'You’re out. Watch in silence until the last vote.'
  if(s.chosen)return 'Locked in. Waiting for the others.'
  if(s.phase==='night')return {
    Town:'Sleep until dawn. Then find the Mafia.',
    Mafia:'Choose a target to eliminate tonight.',
    Doctor:'Protect one player tonight. Never the same person twice in a row.',
    Detective:'Investigate a player. Only you will see their side.'
  }[s.role]
  if(s.phase==='discuss')return s.accused===null?'Make your case. Tap one suspect to sway the bots.':'You accused '+s.people[s.accused].name+'. Hear the others out.'
  return 'Tap a player to vote them out. Ballots are public after the count.'
}

function entries(id,values){
  $(id).replaceChildren(...values.map(value=>{
    const li=document.createElement('li')
    li.textContent=value
    return li
  }))
}

function show(s){
  const fresh=state?.game!==s.game
  if(fresh||state?.turn!==s.turn){
    $('say').value=''
    $('record').open=false
  }
  if(fresh){
    $('lobby').replaceChildren()
    $('crop').append($('eye'))
    $('eye').setAttribute('viewBox','0 90 570 190')
  }
  state=s
  const mine=s.people[s.me],end=Boolean(s.winner)
  const day=s.phase==='discuss',night=s.phase==='night'
  document.body.dataset.phase=s.phase
  $('home').hidden=true
  $('table').hidden=false
  $('devices').hidden=false
  $('leave').hidden=false
  text('player',mine.name+' · '+s.role+(mine.alive?'':' · Out'))
  text('phase',end?s.winner+' win':(night?'Night ':day?'Day ':'Vote ')+s.day)
  text('direction',instructions(s,mine))
  const latest=s.log.findLast(row=>!row.startsWith('Seen ·')&&!row.includes('left ·'))
  text('result',latest||'')
  text('clue',s.seen.length&&!end?'At least one marked “Seen” is Mafia.':'')
  text('case',s.notes.join(' '))
  const advance=!s.chosen&&mine.alive&&(day||night&&s.role==='Town')
  $('next').hidden=!(advance||end&&room.host)
  text('next',end?'Play again':night?'Sleep':'Ready to vote')
  $('return').hidden=!end||!room.host
  $('debate').hidden=!day&&s.phase!=='vote'
  $('message').hidden=!day||!mine.alive||!s.canChat
  entries('lines',s.discussion.slice().reverse())
  $('record').hidden=!s.log.length
  entries('log',s.log.slice().reverse())
  seats(fresh)
  timeLeft()
}

function timeLeft(){
  if(!state)return
  const left=state.deadline?Math.max(0,Math.ceil((state.deadline-Date.now())/1000))+'s':''
  text('clock',left||(!state.winner?'Round '+state.day:'Final'))
}
function openRoom(code){
  busy=true
  room.open(code)
  lobby()
}

$('size').onchange=publish
$('start').onclick=begin
$('return').onclick=home
$('next').onclick=()=>state?.winner?begin():send('choose')
$('message').onsubmit=e=>{
  e.preventDefault()
  const input=$('say')
  if(input.value.trim())send('chat',null,input.value)
  input.value=''
}
$('rules').onclick=()=>$('how').showModal()
$('cam').onclick=()=>room.mesh.toggleCam()
$('mic').onclick=()=>room.mesh.toggleMic()
$('listen').onclick=()=>{
  $('listen').hidden=true
  for(const feed of feeds.values())feed.play().catch(()=>{$('listen').hidden=false})
}
$('host').onclick=()=>openRoom()
$('leave').onclick=()=>{
  if(state&&!state.winner&&!confirm(room.host&&connected?'End this game for everyone?':'Leave this game?'))return
  room.close('Left game · devices off')
}
$('join').onclick=()=>$('door').showModal()
$('cancel').onclick=()=>$('door').close()
$('enter').onsubmit=e=>{
  e.preventDefault()
  $('door').close()
  openRoom($('address').value.toUpperCase())
}
$('copy').onclick=async()=>{
  const link=new URL('mafia.html',location.href)
  link.searchParams.set('join',room.code)
  try{await navigator.clipboard.writeText(link.href);notice('Invite copied')}
  catch{notice('Share room code '+room.code)}
}

setup()
const initial=new URLSearchParams(location.search).get('join')
if(/^[a-z]{3}$/i.test(initial||'')){
  $('address').value=initial.toUpperCase()
  $('door').showModal()
}
setInterval(()=>{
  if(server&&tick(server))publish()
  timeLeft()
},300)
window.addEventListener('pagehide',()=>{room.close();masks.close()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
