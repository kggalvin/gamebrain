"""Run with Python Playwright and Chrome installed. No camera, microphone or server required."""
from pathlib import Path
from playwright.sync_api import sync_playwright

source = Path(__file__).resolve().parents[1] / 'playtest/recorder.js'
fixture = """<!doctype html><main></main><script type="module">
import {mountRecorder} from './recorder.js'
const root = document.querySelector('main').attachShadow({mode:'open'})
window.events = []
window.requests = []
window.devices = navigator.mediaDevices
window.mode = 'browser'
devices.getUserMedia = () => { throw Error('unexpected mic request') }
devices.getDisplayMedia = async options => {
  requests.push(options)
  if (mode === 'denied') throw new DOMException('cancel','NotAllowedError')
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 180
  const ctx = canvas.getContext('2d')
  const stream = canvas.captureStream(20)
  const video = stream.getVideoTracks()[0]
  const surface = mode
  video.getSettings = () => ({displaySurface:surface})
  const timer = setInterval(() => {
    ctx.fillStyle = 'hsl('+ Date.now()%360 +' 60% 40%)'
    ctx.fillRect(0,0,320,180)
    if (video.readyState === 'ended') clearInterval(timer)
  },50)
  // Offer audio even when the request excludes it to verify the recorder drops it.
  const audio = new AudioContext()
  const out = audio.createMediaStreamDestination()
  const tone = audio.createOscillator()
  tone.connect(out)
  tone.start()
  stream.addTrack(out.stream.getAudioTracks()[0])
  window.tracks = stream.getTracks()
  window.surfaceEnd = () => { video.stop(); video.dispatchEvent(new Event('ended')) }
  if (mode === 'pending') await new Promise(resolve => { window.allow = resolve })
  return stream
}
window.mount = () => { window.panel = mountRecorder(root, e => events.push(e)) }
window.warns = () => !dispatchEvent(new Event('beforeunload',{cancelable:true}))
mount()
</script>"""


def check(page):
    errors, requests = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: requests.append(request.url))
    page.route('https://record.test/', lambda route: route.fulfill(content_type='text/html', body=fixture))
    page.route('https://record.test/recorder.js',
               lambda route: route.fulfill(content_type='text/javascript', body=source.read_text()))
    page.goto('https://record.test/')
    button = page.get_by_role('button')
    checkbox = page.get_by_role('checkbox')
    button.wait_for()
    assert page.evaluate('requests.length === 0 && !warns()')
    assert not checkbox.is_checked()
    page.evaluate("mode = 'denied'")
    button.click()
    assert page.get_by_role('status').inner_text() == 'No recording started.'
    assert page.evaluate('events.length === 0 && !panel.active')

    def record(mode, audio, stop):
        page.evaluate('value => { window.mode = value }', mode)
        if audio:
            checkbox.check()
        button.click()
        page.wait_for_function('panel.active')
        assert button.inner_text() == 'Stop recording'
        assert page.evaluate('warns()')
        assert page.evaluate('requests.at(-1).audio') == audio
        if mode == 'browser' and not audio:
            page.get_by_text('0:01', exact=True).wait_for()
        else:
            page.wait_for_timeout(350)
        with page.expect_download() as download:
            if stop:
                page.evaluate(stop)
            else:
                button.click()
        name = download.value.suggested_filename
        assert name.startswith('playtest-') and name.endswith(('.webm', '.mp4'))
        data = download.value.path().read_bytes()
        assert len(data) > 300
        if name.endswith('.webm'):
            assert data.startswith(b'\x1aE\xdf\xa3')
            assert (b'A_OPUS' in data) == (audio and mode == 'browser')
        assert page.evaluate("tracks.every(t => t.readyState === 'ended') && !warns() && !panel.active")
        start, end = page.evaluate('events.slice(-2)')
        assert start['action'] == 'started' and end['action'] == 'stopped'
        assert start['at'] <= end['at'] and end['seconds'] >= 0
        assert end['audio'] == (audio and mode == 'browser')
        assert set(end) == {'type','action','at','seconds','audio'}
        if not stop:
            assert end['seconds'] >= 1
            assert page.evaluate("""async () => {
              const video = document.createElement('video')
              video.src = document.querySelector('main').shadowRoot.firstChild.shadowRoot.querySelector('a').href
              return new Promise(resolve => {
                video.onloadedmetadata = () => resolve(video.videoWidth === 320 && video.videoHeight === 180)
                video.onerror = () => resolve(false)
              })
            }""")

    record('browser', False, None)
    record('browser', True, 'surfaceEnd()')
    assert not checkbox.is_checked()
    record('window', True, 'panel.close()')
    assert page.evaluate('events.length === 6 && requests.length === 4')
    page.evaluate("mount(); mode = 'pending'")
    button.click()
    page.wait_for_function('window.allow !== undefined')
    page.evaluate('panel.close(); allow()')
    page.wait_for_function("tracks.every(t => t.readyState === 'ended')")
    assert page.evaluate('events.length === 6')
    page.evaluate('devices.getDisplayMedia = undefined; mount()')
    assert button.count() == 0
    assert page.get_by_text('Screen recording unavailable', exact=False).is_visible()
    assert requests == ['https://record.test/', 'https://record.test/recorder.js'], requests
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        tab = browser.new_page(viewport={'width':320, 'height':460}, accept_downloads=True)
        tab.set_default_timeout(6000)
        check(tab)
        browser.close()
        print('Local recording and cleanup passed.')
