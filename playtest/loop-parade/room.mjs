// The host owns the roster and game channel. Each pair shares one two-way
// media call. The caller owns the local tracks, including the silent mix.
import {Peer} from '../../graphogram/peer.js?v=995bac9b348a'

// V2 carries a portrait and its matte on one video track. An older tab
// would display the two halves side by side and send unmasked video back.
const label='loop-parade-v2'
const address=code=>label+'-'+code
const guestId=id=>typeof id==='string'&&/^lp-player-[A-Z]{16}$/.test(id)
const letters='ABCDEFGHJKLMNPQRSTUVWXYZ'
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>letters[b%letters.length]).join('')
const clean=(s,n)=>typeof s==='string'?s.slice(0,n*2).replace(/[<>\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/g,' ').trim().slice(0,n):''
const number=(n,max)=>Number.isFinite(n)?Math.min(max,Math.max(0,n)):0
const noop=()=>{}
const encoder=new TextEncoder()
function validGame(data){
  try{
    const json=JSON.stringify(data,(_,x)=>{
      if(typeof x==='number'&&!Number.isFinite(x)||['function','undefined','symbol'].includes(typeof x))throw Error()
      return x
    })
    return json.length<=2048&&encoder.encode(json).length<=2048
  }catch{return false}
}
const sounds=['Hum','Ooh','Ahh','Sigh','Huff','Scream','Listening']
const treatments=['Chorus','Slapback','Echo','Flutter','—']
const starts=new WeakMap()
function face(raw,previous){
  const muted=raw?.muted===true
  const samples=!muted&&typeof raw?.levels==='string'?raw.levels.slice(0,96):''
  const result={
    sound:sounds.includes(raw?.sound)?raw.sound:'Listening',
    fx:treatments.includes(raw?.fx)?raw.fx:'—',muted,
    phrase:Math.floor(number(raw?.phrase,1e9)),
    levels:/^[0-9a-f]*$/.test(samples)?samples:'',
    offset:Math.floor(number(raw?.offset,3200))
  }
  // Keep the start local. Other roster updates must not restart a phrase
  // when someone joins partway through its 30 fps amplitude timeline.
  if(result.levels){
    const same=previous?.phrase===result.phrase&&previous.levels===result.levels
    const start=Date.now()-result.offset
    starts.set(result,same?Math.min(starts.get(previous)??start,start):start)
  }
  return result
}
function snapshot(p){
  return {...p,fx:[...p.fx],faces:p.faces.map(f=>({...f,
    offset:f.levels?number(Date.now()-starts.get(f),3200):f.offset}))}
}
function player(id,p,name=clean(p?.name,24)||'Player',previous){
  return {id,name,mic:p?.mic===true,camera:p?.camera===true,
    fx:Array.isArray(p?.fx)?p.fx.slice(0,8).map(x=>clean(x,24)).filter(Boolean):[],
    faces:Array.isArray(p?.faces)?Array.from(p.faces.slice(0,4),(f,i)=>face(f,previous?.faces[i])):[],
    agents:Math.floor(number(p?.agents,4)),
    pad:Math.floor(number(p?.pad,48)),strike:Math.floor(number(p?.strike,1e9)),
    loops:Math.floor(number(p?.loops,64)),hit:clean(p?.hit,32),level:number(p?.level,1),
    rev:Math.floor(number(p?.rev,1000000))}
}
function tracks(stream){
  const audio=stream?.getAudioTracks?.(),video=stream?.getVideoTracks?.()
  return audio?.length===1&&video?.length<=1?[audio[0],video[0]]:null
}
function send(conn,data){
  if(!conn?.open)return false
  try{conn.send(data);return true}catch{return false}
}

export class JamRoom {
  constructor({onState=noop,onStream=noop,onError=noop,onAction=noop,onGame=noop,PeerClass=Peer}={}){
    Object.assign(this,{onState,onStream,onError,onAction,onGame,PeerClass})
    this.links=new Map()
    this.calls=new Map()
    this.early=new Map()
    this.phase='offline'
    this.code=''
    this.isHost=false
    this.players=[]
    this.self=player('',{})
  }
  get state(){
    return {phase:this.phase,code:this.code,host:this.isHost,me:this.self.id,
      players:this.players.map(snapshot)}
  }
  host(name,stream){this._start(random(6),name,stream,true)}
  join(code,name,stream){
    code=clean(code,16).toUpperCase().replace(/[ -]/g,'')
    if(!/^[A-Z]{6}$/.test(code))return this.onError('Enter the six letters of the room code.')
    this._start(code,name,stream,false)
  }
  _start(code,name,stream,host,attempt=0){
    if(!tracks(stream))return this.onError('Start your audio mix first.')
    if(this.phase!=='offline')this.leave()
    this.isHost=host
    this.phase='connecting'
    this.code=code
    this.stream=stream
    this.tracks=tracks(stream)
    const id=host?address(code):'lp-player-'+random(16)
    this.self=player(id,{...this.self,name,camera:!!this.tracks[1],rev:0},undefined,this.self)
    this.players=[this.self]
    this.onState(this.state)
    let peer
    try{
      peer=this.peer=new this.PeerClass(id,{secure:true,debug:0,
        config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}]}})
    }catch{return this._fail('Rooms need WebRTC and HTTPS or localhost.')}
    this.deadline=Date.now()+16000
    this.clock=setInterval(()=>this._tick(),2000)
    peer.on('open',()=>{
      if(this.peer!==peer)return
      if(host){this.phase='live';this._publish()}
      else if(!this.links.size){
        const conn=peer.connect(address(code),{label,serialization:'json',reliable:true})
        if(!conn)return this._fail('Could not reach the room.')
        this._link(conn)
      }
    })
    peer.on('connection',conn=>{
      if(this.peer!==peer||!host||conn.label!==label||conn.serialization!=='json'||
         !guestId(conn.peer)||this.links.has(conn.peer)||this.links.size>=10)return conn.close()
      this._link(conn)
    })
    peer.on('call',call=>{
      if(this.peer!==peer)return call.close()
      this._answer(call)
    })
    peer.on('error',err=>{
      if(this.peer!==peer)return
      if(host&&this.phase==='connecting'&&err.type==='unavailable-id'&&attempt<3){
        const previous=this.self
        this.leave()
        this.self=previous
        return this._start(random(6),name,stream,true,attempt+1)
      }
      if(this.phase==='connecting'||err.type==='unavailable-id')
        this._fail('Room unavailable. Check the code and make sure everyone has refreshed Singy Songy.')
    })
    peer.on('close',()=>{if(this.peer===peer)this._fail('The room closed. Open a room or join again.')})
  }
  _fail(message){this.leave();this.onError(message)}
  leave(){
    const peer=this.peer
    this.peer=null
    clearTimeout(this.pending)
    clearInterval(this.clock)
    this.pending=null
    this.links.clear()
    for(const {timer,call} of this.early.values()){clearTimeout(timer);call.close()}
    this.early.clear()
    for(const id of this.calls.keys())this._drop(id)
    peer?.destroy()
    this.stream=this.tracks=null
    this.code=''
    this.isHost=false
    this.players=[]
    this.self=player('',{})
    this.phase='offline'
    this.onState(this.state)
  }
  update(patch){
    const p=player(this.self.id,{...this.self,...patch,camera:!!this.tracks?.[1],rev:this.self.rev},this.self.name,this.self)
    if(JSON.stringify(p)===JSON.stringify(this.self))return
    Object.assign(this.self,p)
    this._queue()
  }
  updateStream(stream){
    const next=tracks(stream)
    if(!next)return this.onError('Keep one audio track in the mix.')
    this.stream=stream
    if(next.every((t,i)=>t===this.tracks?.[i]))return
    this.tracks=next
    this.self.camera=!!next[1]
    this.self.rev++
    this._publish()
  }

  send(data){
    return !this.isHost&&this.phase==='live'&&validGame(data)&&
      send(this.links.get(address(this.code))?.conn,{type:'action',data})
  }
  broadcast(data){
    if(!this.isHost||this.phase!=='live'||!validGame(data))return false
    let sent=true
    for(const {conn,ready} of this.links.values())if(ready&&!send(conn,{type:'game',data}))sent=false
    return sent
  }
  _queue(){
    if(this.phase==='live'&&!this.pending)this.pending=setTimeout(()=>this._publish(),80)
  }
  _publish(){
    clearTimeout(this.pending)
    this.pending=null
    if(this.phase!=='live')return
    if(this.isHost){
      const players=this.players.map(snapshot)
      for(const {conn,ready} of this.links.values())if(ready)send(conn,{type:'roster',players})
    }else send(this.links.get(address(this.code))?.conn,{type:'update',player:snapshot(this.self)})
    this._mesh()
    this.onState(this.state)
  }
  _link(conn){
    const id=conn.peer
    const link={conn,last:Date.now(),ready:false,count:0,since:Date.now()}
    this.links.set(id,link)
    const lost=link.lost=()=>{
      if(this.links.get(id)!==link)return
      this.links.delete(id)
      conn.close()
      if(!this.isHost)return this._fail('Host disconnected. Rejoin with the room code.')
      if(link.ready){
        this.players=this.players.filter(p=>p.id!==id)
        this._publish()
      }
    }
    conn.on('close',lost)
    conn.on('error',lost)
    conn.on('open',()=>{
      if(this.links.get(id)===link&&!this.isHost)send(conn,{type:'join',player:snapshot(this.self)})
    })
    conn.on('data',m=>{
      if(this.links.get(id)!==link||!conn.open)return
      const now=Date.now()
      if(now-link.since>=1000){link.since=now;link.count=0;link.changes=0}
      if(++link.count>60||!m||typeof m!=='object')return lost()
      link.last=now
      if(!this.isHost){
        if(m.type==='full')return this._fail('This room already has six players.')
        if(m.type==='ping')return send(conn,{type:'pong'})
        if(m.type==='game'&&link.ready&&validGame(m.data))return this.onGame(m.data)
        if(m.type!=='roster'||!Array.isArray(m.players)||m.players.length>6||
           m.players[0]?.id!==id||!m.players.slice(1).every(p=>guestId(p?.id))||
           new Set(m.players.map(p=>p.id)).size!==m.players.length||
           !m.players.some(p=>p.id===this.self.id))return lost()
        link.ack=m.players.find(p=>p.id===this.self.id).rev
        this.players=m.players.map(p=>p.id===this.self.id?this.self:player(p.id,p))
        this.phase='live'
        const joined=!link.ready
        link.ready=true
        if(joined)send(conn,{type:'update',player:snapshot(this.self)})
        this._mesh()
        return this.onState(this.state)
      }
      if(!link.ready){
        if(m.type!=='join'||!m.player)return lost()
        if(this.players.length>=6){
          send(conn,{type:'full'})
          setTimeout(lost,350)
          return
        }
        link.ready=true
        link.player=player(id,m.player)
        this.players.push(link.player)
        return this._publish()
      }
      if(m.type==='pong')return
      if(m.type==='action'&&validGame(m.data))return this.onAction(id,m.data)
      if(m.type!=='update'||!m.player)return lost()
      const p=player(id,m.player,link.player.name,link.player)
      const changed=p.rev!==link.player.rev||p.camera!==link.player.camera
      if(changed){
        link.changes=(link.changes||0)+1
        if(link.changes>8)return lost()
      }
      Object.assign(link.player,p)
      if(changed)this._publish()
      else this._queue()
    })
  }
  _tick(){
    const now=Date.now()
    if(this.phase==='connecting'&&now>=this.deadline)return this._fail('Connection timed out. Try joining again.')
    // PeerJS signalling can reconnect without tearing down open media.
    if(this.peer?.disconnected&&!this.peer.destroyed){
      try{this.peer.reconnect()}catch{}
    }
    for(const link of this.links.values()){
      if(now-link.last>(link.ready?20000:12000))link.lost()
      else if(this.isHost&&link.ready)send(link.conn,{type:'ping'})
    }
    if(this.phase==='live')this._mesh()
  }

  // If just one person has video, their offer must include that video
  // transceiver. Otherwise the later arrival calls the earlier one.
  _dialer(p){
    return this.self.camera!==p.camera?this.self.camera:this.players.indexOf(this.self)>this.players.indexOf(p)
  }
  _mesh(){
    for(const [id,line] of this.calls){
      const p=this.players.find(p=>p.id===id)
      if(!p||line.local!==this.self.rev||line.remote!==p.rev||line.camera!==p.camera||
         (!line.stream&&Date.now()>line.deadline))this._drop(id)
    }
    for(const [id,{call,timer}] of this.early){
      if(!this.players.some(p=>p.id===id&&p.rev>=call.metadata.from))continue
      clearTimeout(timer)
      this.early.delete(id)
      this._answer(call,false)
    }
    // Wait until the host has announced our new media version. Peers
    // otherwise receive a video offer while expecting an audio-only call.
    if(!this.isHost&&this.links.get(address(this.code))?.ack!==this.self.rev)return
    for(const p of this.players){
      if(p===this.self||!this._dialer(p)||this.calls.has(p.id)||!this.peer?.open)continue
      const metadata={label,from:this.self.rev,to:p.rev}
      const call=this.peer.call(p.id,this.stream,{metadata})
      if(call)this._watch(call,p)
    }
  }
  _answer(call,wait=true){
    const p=this.players.find(p=>p.id===call.peer),m=call.metadata
    if(this.phase==='offline'||p===this.self||m?.label!==label||m.to!==this.self.rev||
       !Number.isSafeInteger(m.from)||m.from<0||m.from>1000000)return call.close()
    // Signalling and the roster travel over different connections. Hold one
    // early offer per peer briefly, without sending any media before admission.
    if(!p||m.from>p.rev){
      if(!wait||this.early.size>=6||this.early.has(call.peer)||
         (!guestId(call.peer)&&call.peer!==address(this.code)))return call.close()
      const timer=setTimeout(()=>{
        this.early.delete(call.peer)
        this._answer(call,false)
      },600)
      this.early.set(call.peer,{timer,call})
      return
    }
    if(this.phase!=='live'||this._dialer(p)||m.from!==p.rev)return call.close()
    this._drop(p.id)
    this._watch(call,p)
    call.answer(this.stream)
  }
  _watch(call,p){
    const id=p.id
    const line={call,local:this.self.rev,remote:p.rev,camera:p.camera,deadline:Date.now()+10000}
    this.calls.set(id,line)
    const lost=()=>{if(this.calls.get(id)===line)this._drop(id)}
    call.on('error',lost)
    call.on('close',lost)
    call.on('stream',stream=>{
      if(this.calls.get(id)!==line||line.stream===stream)return
      if(!tracks(stream)||(!line.camera&&stream.getVideoTracks().length))return lost()
      line.stream=stream
      this.onStream(id,stream)
    })
  }
  _drop(id){
    const line=this.calls.get(id)
    if(!line)return
    this.calls.delete(id)
    line.call.close()
    if(line.stream)this.onStream(id,null)
  }
}
