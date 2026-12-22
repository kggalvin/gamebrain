"""Offline regression checks. Run with Python Playwright + Chrome after npm run entries."""
from base64 import b64encode
import mimetypes
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://cameras.test'


def local(route):
    uri = urlsplit(route.request.url)
    path = (ROOT / uri.path.lstrip('/')).resolve()
    if uri.netloc != 'cameras.test' or ROOT not in path.parents or not path.is_file():
        return route.abort()
    route.fulfill(path=path, content_type=mimetypes.guess_type(path.name)[0] or 'text/plain')


# Render a green disk at the camera crop center. Keep the disk circular right
# through capture, segmentation, transport and CSS. No real devices requested.
CAMERA = """
window.captures=[]
window.size=[960,540]
navigator.mediaDevices.getUserMedia = async ({video})=>{
  if (!video) throw Error('No microphone')
  const [w,h]=window.size, d=Math.min(w,h)
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const ctx=c.getContext('2d')
  const stream=c.captureStream(20),track=stream.getVideoTracks()[0]
  captures.push(track)
  function draw(){
    if (track.readyState==='ended') return
    ctx.fillStyle='#20113e';ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#00ff42';ctx.beginPath()
    ctx.arc(w/2,(h-d)*.35+d/2,d*.14,0,Math.PI*2)
    ctx.fill()
    setTimeout(draw,50)
  }
  draw()
  return stream
}
// Deterministic segmentation, with a separate failure case for the fixed crop.
window.SelfieSegmentation=class {
  setOptions(){}
  onResults(fn){this.output=fn}
  async initialize(){if(window.failMask) throw Error('No segmenter')}
  async send({image}){
    const mask=document.createElement('canvas')
    const d=mask.width=mask.height=image.width
    const g=mask.getContext('2d')
    g.beginPath();g.arc(d/2,d/2,d*.37,0,2*Math.PI);g.fill()
    this.output({segmentationMask:mask})
  }
  async close(){}
}
"""

# Measure the visible, composited marker, including CSS scaling of the element.
DISK = """async png=>{
  const img=new Image()
  img.src='data:image/png;base64,'+png
  await img.decode()
  const c=document.createElement('canvas'),w=c.width=img.width,h=c.height=img.height
  const g=c.getContext('2d')
  g.drawImage(img,0,0)
  const data=g.getImageData(0,0,w,h).data
  let xmin=w,xmax=0,ymin=h,ymax=0
  for(let j=0;j<data.length;j+=4){
    if(data[j]>25||data[j+1]<228||data[j+2]>99)continue
    const x=(j/4)%w,y=Math.floor((j/4)/w)
    xmin=Math.min(x,xmin);xmax=Math.max(x,xmax)
    ymin=Math.min(y,ymin);ymax=Math.max(y,ymax)
  }
  return [xmax-xmin+1,ymax-ymin+1]
}"""

# Also check alpha on the decoded canvas. A raw or packed frame fails this.
DECODED = """selector=>{
  const c=document.querySelector(selector)
  if(!c||c.hidden||!c.clientWidth||!c.clientHeight||c.width!==c.height)return false
  const v=c.previousElementSibling
  const css=getComputedStyle(c)
  if(css.objectFit!=='contain'||css.objectPosition!=='50% 100%'||getComputedStyle(v).opacity!=='0')return false
  if(!v.videoWidth||v.videoWidth!==v.videoHeight*2||v.srcObject.getVideoTracks()[0]===captures[0])return false
  const g=c.getContext('2d')
  return g.getImageData(2,2,1,1).data[3]<15 && g.getImageData(c.width/2,c.height/2,1,1).data[1]>220
}"""


def check_game(page, name, source, mobile):
    print(name, source, flush=True)
    page.set_viewport_size({'width': 390 if mobile else 1360, 'height': 843})
    page.goto(ORIGIN + ('/sherlock-hums/index.html' if name == 'original' else f'/playtest/{name}.html'))
    page.evaluate('s=>window.size=s', source)
    if name == 'mafia':
        page.click('#start')
    if page.locator('[data-do=demo]').count():
        page.locator('[data-do=demo]').first.click()
    cam = page.locator('#cam,#camera').first
    cam.click()
    if name in ('marionettes', 'sticky-fingers'):
        # Both games send a square masked stream.
        page.wait_for_function("""()=>[...document.querySelectorAll('video')].some(v=>
          v.videoWidth && v.videoWidth===v.videoHeight && v.srcObject.getVideoTracks()[0]!==captures[0])""")
        assert page.eval_on_selector('#wires', 'c=>Math.abs(c.clientWidth/c.clientHeight-c.width/c.height)<.01')
        if name == 'sticky-fingers':
            # The test disk has no fingers. The default duet must still show
            # the masked camera, and hands-only mode must hide it again.
            assert page.input_value('#mask') == 'person'
            assert page.locator('#left video').is_visible()
            assert page.locator('#right canvas').is_visible()
            preview = """person=>{
              const v=document.querySelector('#left video')
              const g=document.createElement('canvas').getContext('2d')
              g.drawImage(v,0,0,32,32)
              // The square hand crop centers vertically. On a portrait
              // source the disk in our fixture is slightly above center.
              const pixels=g.getImageData(0,0,32,32).data
              let green=0,white=0
              for(let i=0;i<pixels.length;i+=4){
                if(pixels[i]<25&&pixels[i+1]>220&&pixels[i+2]<100)green++
                if(Math.min(pixels[i],pixels[i+1],pixels[i+2])>245)white++
              }
              return person ? green>25&&white>300 : white===1024
            }"""
            page.wait_for_function(preview, arg=True)
            page.select_option('#mask', 'hands')
            page.wait_for_function(preview, arg=False)
            page.select_option('#mask', 'person')
            page.wait_for_function(preview, arg=True)
    else:
        lab = name in ('mafia', 'improv', 'outta-body')
        selector = '#people .cameraCutout' if lab else '#tiles .self .cutout'
        page.wait_for_function(DECODED, arg=selector)
        if lab or name in ('over-your-shoulder', 'chatbots', 'original'):
            image = page.locator(selector).first.screenshot(animations='disabled')
            w, h = page.evaluate(DISK, b64encode(image).decode())
            assert w > 10 and abs(w-h) <= 2, (name, w, h)
        if name == 'outta-body':
            page.evaluate('window.preview=document.querySelector("#people video").srcObject.getVideoTracks()[0]')
            page.locator('#plates a').first.click()
            for experiment in range(12):
                page.select_option('#game', str(experiment))
                page.select_option('#treatment', 'night' if experiment % 2 else 'collage')
                page.wait_for_function(DECODED, arg=selector)
                assert page.eval_on_selector('#people video', 'v=>v.srcObject.getVideoTracks()[0]===preview && !v.paused')
            assert page.evaluate('captures.length===1')
    cam.click()
    page.wait_for_function("()=>captures[0].readyState==='ended'")
    if name not in ('marionettes', 'sticky-fingers'):
        assert page.locator(selector + ':not([hidden])').count() == 0


# Two actual WebRTC connections, with signalling passed within this page.
# Exercise the remote decoder and stop/restart without a signalling service.
def check_peer(page):
    page.goto(ORIGIN + '/sherlock-hums/lab/improv.html')
    page.evaluate("""async ()=>{
      const {CameraMasks}=await import('./camera-masks.js')
      const {Mesh}=await import('../mesh.js')
      const peers={}
      const video=document.createElement('video')
      video.muted=video.autoplay=video.playsInline=true
      const masks=new CameraMasks()
      window.receiver=masks.sync(video)
      document.body.append(video,receiver)
      for (const id of ['a','b']){
        peers[id]=new Mesh({
          selfId:id,
          send:(to,data)=>queueMicrotask(()=>peers[to].signal(id,data)),
          onStream:(from,stream)=>{
            if(id!=='b'||from!=='a')return
            video.srcObject=stream
            masks.sync(video)
            if(stream)video.play()
          }
        })
        masks.install({mesh:peers[id]})
      }
      peers.a.sync(['b']);peers.b.sync(['a'])
      window.toggle=()=>peers.a.toggleCam()
      window.dispose=()=>{masks.close();peers.a.close();peers.b.close()}
    }""")
    for state in ('active', 'fallback'):
        print('WebRTC', state, flush=True)
        page.evaluate('s=>window.failMask=s==="fallback"', state)
        page.evaluate('toggle()')
        page.wait_for_function('s=>receiver.dataset.matte===s', arg=state)
        page.wait_for_function(DECODED, arg='body > .cameraCutout')
        page.evaluate('toggle()')
        page.wait_for_function('()=>receiver.hidden && receiver.dataset.matte==="off"')
    page.evaluate('dispose()')
    assert page.evaluate('!receiver.isConnected && captures.every(t=>t.readyState==="ended")')


def check_bundled_segmenter(page):
    # Synthetic disk, real bundled segmenter. Waiting for send() to complete
    # distinguishes an actual pass from a broken loader's fixed-crop fallback.
    print('Bundled model', flush=True)
    page.goto(ORIGIN + '/playtest/improv.html')
    page.add_script_tag(url=ORIGIN + '/graphogram/vision/selfie_segmentation.js')
    page.evaluate("""()=>{
      window.reads=0
      const proto=SelfieSegmentation.prototype, send=proto.send
      proto.send=async function(...args){await send.apply(this,args);reads++}
    }""")
    page.click('#cam')
    page.wait_for_function('()=>reads>=2')
    page.wait_for_function(DECODED, arg='#people .cameraCutout')
    page.click('#cam')
    page.wait_for_function("()=>captures[0].readyState==='ended'")


def run():
    games = ('improv', 'mafia', 'outta-body', 'original', 'sherlock-hmmms', 'ant-farm',
             'over-your-shoulder', 'borrowed-voices', 'pirate-choir', 'chatbots', 'cold-read',
             'sticky-fingers', 'marionettes')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', args=['--use-fake-device-for-media-stream', '--enable-unsafe-swiftshader'])
        ctx = browser.new_context()
        ctx.route('**/*', local)
        ctx.add_init_script(CAMERA)
        page = ctx.new_page()
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        for i, name in enumerate(games):
            for mobile in (False, True):
                source = (540, 960) if mobile else (960, 540) if i % 2 == 0 else (640, 640)
                check_game(page, name, source, mobile)
                assert not errors, errors
        check_peer(page)
        check_bundled_segmenter(page)
        assert not errors, errors
        browser.close()


if __name__ == '__main__':
    run()
