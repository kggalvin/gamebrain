"""Browser smoke test. Pass the Game Deck lobby URL as the only argument."""
import sys
from playwright.sync_api import sync_playwright

# Chrome must use a simulated stream. Never allow a test to turn on a real camera.
probe = """
window.testVideos = []
window.testCaptures = []
const media = navigator.mediaDevices
const capture = media.getUserMedia.bind(media)
media.getUserMedia = async request => {
    const stream = await capture(request)
    testCaptures.push(...stream.getVideoTracks())
    return stream
}
const create = document.createElement.bind(document)
document.createElement = function(tag, ...args) {
    const node = create(tag, ...args)
    if(tag === 'video') testVideos.push(node)
    return node
}
"""
def run(browser, url):
    page = browser.new_page()
    page.set_default_timeout(20000)
    page.add_init_script(probe)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    games = page.locator("tr.game a").evaluate_all("links => links.map(a => a.href)")
    assert len(games) == 19
    for link in games:
        game = link.split("/")[-1].removesuffix(".html")
        if game == "witches-brew":
            continue
        page.goto(link + ("?solo" if game == "graphogram" else ""))
        if game == "mafia":
            page.click("#start")
        elif page.locator("[data-do=demo]").count():
            page.locator("[data-do=demo]").first.click()
        camera = page.locator("#cam, #camera").first
        camera.wait_for()
        if not page.evaluate("testCaptures.length"):
            camera.click()
        page.wait_for_function("testCaptures.some(t => t.readyState === 'live' && t.enabled)")
        page.wait_for_function("""[...document.querySelectorAll('video'), ...testVideos]
            .some(v => v.videoWidth && v.currentTime > .08 && !v.paused)""")
        print("Camera frames received", game, flush=True)
        if game == "outta-body":
            page.locator("#plates a").first.click()
            for i in range(12):
                page.select_option("#game", str(i))
                page.select_option("#treatment", "night" if i % 2 else "collage")
                page.wait_for_function("""() => {
                    const v = document.querySelector('#people video')
                    return v && v.videoWidth && v.clientWidth && !v.paused
                        && v.srcObject.getVideoTracks()[0] === testCaptures[0]
                }""")
            assert page.evaluate("testCaptures.length") == 1
            print("All 12 experiments kept one camera stream", flush=True)
    page.close()
    assert not errors, errors

if __name__ == "__main__":
    with sync_playwright() as tools:
        chrome = tools.chromium.launch(channel="chrome", args=[
            "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"
        ])
        try:
            run(chrome, sys.argv[1])
        finally:
            chrome.close()
