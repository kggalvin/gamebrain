"""Test local game rooms with simulated media and local signaling. See docs/new-games.md."""
from playwright.sync_api import sync_playwright, TimeoutError
import json, re, sys, traceback, pathlib
origin='http://localhost:18742'
broker={}
errors=[]
MOCK_PEER="""
class Emitter{
  constructor(){this.h={}}
  on(type,cb){(this.h[type]??=[]).push(cb)}
  fire(type,data){for(const cb of (this.h[type]||[]))cb(data)}
}
class Link extends Emitter{
  constructor(peer,to,label){
    super();this.peer=peer;this.to=to;this.label=label;this.open=true
    this.dataChannel={bufferedAmount:0};peer.links.set(to,this)
  }
  send(raw){
    const m=JSON.parse(raw)
    if(m.type==='action')window.actions.push(m.data)
    if(m.type==='frame'){window.lastFrame=m.data;window.sentFrames++;window.maxFrame=Math.max(window.maxFrame,raw.length)}
    this.peer.tell(this.to,'message',{raw})
  }
  close(remote=false){
    if(!this.open)return
    this.open=false
    if(!remote)this.peer.tell(this.to,'close')
    this.peer.links.delete(this.to);this.fire('close')
  }
}
export class Peer extends Emitter{
  constructor(id){
    super()
    this.id=typeof id==='string'?id:'guest-'+crypto.randomUUID()
    this.links=new Map()
    const socket=this.socket=new WebSocket('ws://localhost:18742/mock/'+this.id)
    socket.onopen=()=>this.fire('open')
    socket.onmessage=e=>{
      const m=JSON.parse(e.data)
      const l=this.links.get(m.from)
      if(m.type==='connect'){
        const c=new Link(this,m.from,m.label)
        this.fire('connection',c)
        if(c.open){c.fire('open');this.tell(m.from,'ready')}
      }else if(m.type==='ready'){l.fire('open')}
      else if(m.type==='message'){
        const msg=JSON.parse(m.raw)
        if(msg.type==='frame'){window.received=msg.data;window.gotFrames++}
        if(msg.type==='action')window.receivedActions.push(msg.data)
        l?.fire('data',m.raw)
      }
      else if(m.type==='close')l?.close(true)
      else if(m.type==='error')this.fire('error',{type:'unavailable-peer'})
    }
  }
  tell(to,type,data={}){this.socket.send(JSON.stringify({from:this.id,to,type,...data}))}
  connect(target,{label}){
    const c=new Link(this,target,label)
    this.tell(target,'connect',{label})
    return c
  }
  destroy(){for(const c of this.links.values())c.close();setTimeout(()=>this.socket.close(),100)}
}
"""
INIT="""
window.actions=[];window.receivedActions=[];window.sentFrames=window.maxFrame=window.gotFrames=0
window.tracks=[]
window.RTCPeerConnection=class extends RTCPeerConnection{
 constructor(opts){super({...opts,iceServers:[]})}
}
window.SelfieSegmentation=class {
 setOptions(){} onResults(fn){this.output=fn}
 async initialize(){}
 async send({image}){const mask=document.createElement('canvas');const d=mask.width=mask.height=image.width
 const g=mask.getContext('2d');g.beginPath();g.arc(d*.6,d*.5,d*.35,0,Math.PI*2);g.fill();this.output({segmentationMask:mask})}
 async close(){}
}
const native=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
navigator.mediaDevices.getUserMedia=async opts=>{
 const s=await native(opts);tracks.push(...s.getTracks());return s
}
window.stats=()=>({
 room:room.textContent,role:role.textContent,notice:notice.textContent,
 status:document.getElementById('status').textContent,
 got:gotFrames,sent:sentFrames,max:maxFrame,
 live:tracks.filter(t=>t.readyState==='live').map(t=>t.kind),
 vids:[...document.querySelectorAll('figure')].map(t=>{const v=t.querySelector('video');return {
 self:t.classList.contains('self'),paused:v.paused,time:v.currentTime,
 mask:t.querySelector('canvas')?.dataset.matte,muted:v.muted,
 tracks:v.srcObject?.getTracks().map(t=>t.kind+'.'+t.muted)}})
})
"""
def ws_route(socket):
    name=socket.url.split('/')[-1]
    broker[name]=socket
    def forward(raw):
        data=json.loads(raw);to=data['to']
        if to in broker: broker[to].send(raw)
        elif data['type']=='connect':
            socket.send(json.dumps({'type':'error','from':to}))
    def closed(*args):
        if broker.get(name) is socket: del broker[name]
    socket.on_message(forward)
    socket.on_close(closed)

def route(req):
    if '/sherlock-hums/peer.js?' in req.request.url:
        req.fulfill(body=MOCK_PEER,content_type='application/javascript')
    elif req.request.url.startswith(origin+'/'): req.continue_()
    else: req.abort()

def ctx(browser,width):
    c=browser.new_context(viewport={'width':width,'height':810})
    c.route('**/*',route)
    c.route_web_socket('**/mock/*',ws_route)
    c.add_init_script(INIT)
    p=c.new_page();p.set_default_timeout(6500)
    p.on('pageerror',lambda e: errors.append((p.url,str(e))))
    p.on('dialog',lambda d:d.accept())
    return p
def check(line,test):
    if not test:errors.append(line)
    print('OK' if test else 'ISSUE',line,flush=True)
def test(name,host,guest,deep=False):
    url=origin+'/playtest/'+name+'.html'
    print(name,flush=True)
    host.goto(url)
    host.wait_for_selector('#crew figure',state='attached')
    if deep:
        host.click('#cam');host.click('#mic')
        host.wait_for_selector('#crew .cameraCutout[data-matte=active]')
        host.click('#body')
    host.click('#invite')
    host.wait_for_selector('#copy')
    code=host.inner_text('#copy').split(' ')[0]
    assert re.fullmatch('[A-Z]{3}',code),code
    guest.goto(url+'?join='+code)
    guest.wait_for_selector('#door[open]')
    assert guest.input_value('#code')==code
    guest.click('#enter button:first-of-type')
    guest.wait_for_function('()=>gotFrames>=1 && stats().role.includes("Seat 2")')
    assert guest.is_hidden('#start') and guest.inner_text('#room')=='2 / 8'
    if deep:
        guest.wait_for_selector('#crew figure:not(.self) .cameraCutout[data-matte=active]')
        guest.click('#cam');guest.click('#mic')
        for p in (host,guest):
            p.wait_for_function("""()=>stats().vids.length===2 && stats().vids.every(v=>v.time>.12&&!v.paused&&v.mask==='active'&&v.tracks?.includes('audio.false'))""")
            print(p.evaluate('stats()'),flush=True)
        guest.click('#cam')
        host.wait_for_function("""()=>stats().vids[1].mask==='off'&&stats().vids[1].tracks.includes('audio.false')""")
        guest.click('#cam')
        host.wait_for_function("""()=>stats().vids[1].mask==='active'""")
        guest.click('#mic')
        host.wait_for_function("""()=>stats().vids[1].tracks.length===1&&stats().vids[1].mask==='active'""")
        guest.click('#mic')
        guest.click('#board')
    host.click('#start')
    guest.wait_for_function("()=>received.phase==='playing'&&received.tick>3")
    if deep:
        check('guest waiting click is discarded',not guest.evaluate('actions.some(a=>a.tap)'))
    if name in ['life-raft','velvet-rope','face-value','horse-trade']: host.locator('#actions button').last.click()
    guest.click('#board')
    host.wait_for_function('()=>receivedActions.some(a=>a.tap)')
    if guest.locator('#actions button').count():
        guest.locator('#actions button').first.click()
        host.wait_for_function('()=>receivedActions.some(a=>a.action===0)')
    expected={
      'borrowed-eyes': 'received.state.bearing>=0 && received.state.from===1 && received.state.goal',
      'life-raft': 'received.state.choice[1]===0 && received.state.choice[0]===-1',
      'velvet-rope': 'received.state.choice[1]===0 && received.state.choice[0]===-1',
      'face-value': 'received.state.choice[1]===1 && received.state.choice[0]===-1',
      'blot-test': 'received.state.mine===0 && !("vote" in received.state)',
      'horse-trade': 'received.state.send[1]===0 && received.state.send[0]===-1',
    }
    guest.wait_for_function('()=>'+expected.get(name, 'Math.abs(received.players[1].x-.5)<.02'), timeout=2000)
    guest.wait_for_function("()=>gotFrames>=6")
    assert host.evaluate("maxFrame < 50000")
    if deep:
        if name=='borrowed-eyes':
            check('crew-restricted target and private input',guest.evaluate("!!received.state.goal&&received.players.every(p=>!('x' in p))&&received.state.bearing>=0"))
        guest.click('#leave')
        guest.wait_for_function("()=>stats().room==='Solo'&&stats().live.length===0")
        host.wait_for_function("()=>stats().room==='Solo'&&stats().vids.length===1")
        check('host keeps devices after guest leaves', host.evaluate("stats().live.length===2&&!stats().vids[0].paused"))
        guest.click('#join')
        guest.fill('#code',code.lower())
        guest.click('#enter button:first-of-type')
        guest.wait_for_function("()=>/Watching|Spectator/.test(stats().role)")
        print('Watch',guest.evaluate('stats()'),flush=True)
        guest.wait_for_function("()=>stats().vids[0].mask==='active' && stats().vids[0].tracks.includes('audio.false')")
        check('watcher does not inherit seat label', 'PILOT YOU' not in guest.evaluate('stats().status').upper())
        if name=='borrowed-eyes':check('watcher cannot see target',guest.evaluate("!received.state.goal"))
        before=guest.evaluate('actions.length')
        guest.click('#board')
        guest.wait_for_timeout(100)
        check('no action while watching',before==guest.evaluate('actions.length'))
        guest.click('#cam');guest.click('#mic')
        host.wait_for_function("()=>stats().vids[1].mask==='active'&&stats().vids[1].tracks.includes('audio.false')")
        host.click('#start')
        guest.wait_for_function("()=>stats().role.includes('Seat 2')&&received.tick>3")
        check('no previously queued tap after restart',not guest.evaluate('actions.slice('+str(before)+').some(a=>a.tap)'))
        check('restart keeps media both ways',all(p.evaluate("stats().vids.every(v=>!v.paused&&v.mask==='active'&&v.tracks?.includes('audio.false'))") for p in (host,guest)))
    host.click('#leave')
    guest.wait_for_function("()=>stats().room==='Solo'&&stats().live.length===0&&stats().vids.length===1")
    if deep:
        check('host close ends all tracks',all(p.evaluate('stats().live.length===0') for p in (host,guest)))
    assert not guest.is_hidden('#invite')
    assert not host.is_hidden('#invite')

with sync_playwright() as tools:
    b=tools.chromium.launch(channel='chrome',args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required'])
    h=ctx(b,1350);g=ctx(b,390)
    names=sys.argv[1:] or ['borrowed-eyes']
    if names==['all']:
        names=[p.stem for p in pathlib.Path('playtest').glob('*.html') if 'data-collection=' in p.read_text()]
    for i,n in enumerate(names):
        try:test(n,h,g,deep=(len(names)<6))
        except Exception as e:
            traceback.print_exc()
            for p in [h,g]:
                try:print(p.evaluate('stats()'))
                except:pass
            errors.append((n,str(e)))
            break
    print('issues',errors,flush=True)
    b.close()
    assert not errors
