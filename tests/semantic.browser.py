"""Run with Python Playwright and Chrome. Speech, AI and room transport are simulated."""
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import mimetypes

root = Path(__file__).resolve().parents[1]


def route(r):
    uri = urlsplit(r.request.url)
    path = (root / uri.path.lstrip('/')).resolve()
    if uri.netloc != 'semantic.test' or root not in path.parents or not path.is_file():
        return r.abort()
    r.fulfill(path=path, content_type=mimetypes.guess_type(path.name)[0] or 'text/plain')


init="""
window.attempts=[]
window.modelRequests=[]
window.frames=[]
window.SpeechRecognition=class {
  start(){attempts.push(this);window.speech=this;this.onstart()}
  abort(){this.aborted=true;this.onend()}
  result(...items){this.onresult({results:items.map(([transcript,isFinal])=>({0:{transcript},isFinal}))})}
}
sessionStorage.setItem('gamebrain.gateway.v1',JSON.stringify({code:'demo',url:'https://mock.test',until:Date.now()+9999999}))
const original=window.fetch.bind(window)
window.fetch=(url,opts)=>{
  if(url==='https://mock.test/respond'){
    modelRequests.push(JSON.parse(opts.body))
    return new Promise(resolve=>{window.respond=()=>resolve(new Response(JSON.stringify({text:'{"tone":"anger","intent":"refuse","story":"conflict"}'})))})
  }
  return original(url,opts)
}
"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    ctx=browser.new_context()
    ctx.route('**/*',route)
    ctx.add_init_script(init)
    errors=[]
    for width,height in ((1300,860),(390,860),(320,760)):
        page=ctx.new_page()
        page.set_viewport_size({'width':width,'height':height})
        page.set_default_timeout(3000)
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto('https://semantic.test/playtest/semantic.html')
        click=lambda i: page.locator('#'+i).click()
        txt=lambda i:page.locator('#'+i).text_content()
        page.evaluate("""async()=>{
          const {Room}=await import('../sherlock-hums/lab/room.js?v=3')
          Room.prototype.open=function(){this.code='ABC';this.ids.push('2-2');queueMicrotask(()=>{this.ui.ready(this.code);this.ui.roster(this.ids)});window.room=this}
          Room.prototype.emit=(type,frame)=>{if(type==='frame')frames.push(frame)}
        }""")
        click('invite')
        click('speak')
        click('liveModel')
        click('live')
        page.evaluate("speech.result(['Where did we find the moon'])")
        assert txt('intent')=='ask' and txt('storyClue')=='“find”',txt('storyClue')
        assert page.evaluate("modelRequests.length===0&&frames.every(f=>!f.line)")
        page.evaluate("speech.result(['Where did we find the moon?',true])")
        page.evaluate("speech.result(['Where did we find the moon?',true])")
        assert page.evaluate('modelRequests.length===1&&frames.filter(f=>f.line).length===1')
        page.evaluate("respond()")
        page.wait_for_function("document.querySelector('#tone').textContent==='anger'")
        assert txt('toneClue')=='Local · wonder'
        assert page.locator('#history li').count()==1
        page.evaluate("speech.onend()")
        page.wait_for_function("attempts.length===2")
        page.evaluate("speech.result(['Welcome back to the luminous city',true]);speech.onerror({error:'no-speech'});speech.onend()")
        page.wait_for_function("attempts.length===3")
        page.evaluate("speech.result(['I am not afraid any more',true])")
        assert txt('toneClue')=='“not afraid”'
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
        click('speak')
        assert page.evaluate('speech.aborted')
        click('speak')
        assert not page.locator('#liveModel').is_checked()
        click('liveModel')
        click('live')
        page.evaluate("speech.result(['Hello',true])")
        click('speak')
        page.evaluate("respond()")
        page.wait_for_timeout(150)
        assert txt('tone')!='anger'
        click('speak')
        click('live')
        page.evaluate("speech.result(['Test',true]);speech.result(['Test',true],['Test two',true],['Test three',true],['Test four',true])")
        assert page.locator('#history li').count()==5
        assert page.evaluate('modelRequests.length===2')
        click('leave')
        assert page.evaluate('speech.aborted')
        assert page.locator('#history li').count()==0
        click('speak')
        click('once')
        page.evaluate("speech.result(['private phrase',true])")
        assert page.locator('#words').input_value()=='private phrase'
        assert page.locator('#history li').count()==0 and page.evaluate('modelRequests.length===2')
        assert not errors,errors
        print('PASS',width)
        page.close()
    browser.close()
