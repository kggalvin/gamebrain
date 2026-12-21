import {captureInput, getInput, setInput} from '../graphogram/inputs.js'

const launcher = document.getElementById('devices')
launcher.setAttribute('aria-haspopup', 'dialog')
launcher.addEventListener('click', openDevices)
if(location.hash==='#devices')openDevices()

function openDevices() {
  const media = navigator.mediaDevices
  const dialog = document.createElement('dialog')
  dialog.id = 'devicePicker'
  dialog.className = 'settings'
  dialog.setAttribute('aria-labelledby', 'devicesHeading')
  dialog.innerHTML = `<section>
    <div class="top">
      <h2 id="devicesHeading">Devices</h2>
      <button class="close" aria-label="Close devices">×</button>
    </div>
    <p>Choose inputs for the next time you turn them on. Current calls stay as they are.</p>
    <div class="deviceRow">
      <label for="audioInput">Microphone</label>
      <select id="audioInput"></select>
      <button id="testMic">Test mic</button>
      <meter hidden id="micLevel" aria-label="Microphone level" min="0" max="1" value="0"></meter>
      <small role="status" id="audioStatus"></small>
    </div>
    <div class="deviceRow">
      <label for="videoInput">Camera</label>
      <select id="videoInput"></select>
      <button id="testCamera">Test camera</button>
      <video hidden id="cameraPreview" aria-label="Camera preview" muted playsinline></video>
      <small role="status" id="videoStatus"></small>
    </div>
    <p class="muted" id="deviceHelp">Missing names? Test that input and allow browser access. Tests stay on this device.</p>
    <div class="bottom">
      <button id="refreshDevices">Refresh list</button>
      <button id="devicesDone">Done</button>
    </div>
  </section>`
  document.body.append(dialog)
  const find = selector => dialog.querySelector(selector)
  const mic = find('#micLevel'), preview = find('#cameraPreview')
  const inputs = [
    {kind:'audio', name:'Microphone', test:'mic', button:find('#testMic'), output:mic},
    {kind:'video', name:'Camera', test:'camera', button:find('#testCamera'), output:preview}
  ]

  function populate(input, devices) {
    const {select, kind, name, id} = input
    const options = [new Option('Browser default', '')]
    // Some browsers return a single unnamed device with no ID until permission.
    for (const device of devices) {
      if (device.kind !== kind + 'input' || !device.deviceId) continue
      if (device.deviceId === 'default' && id !== 'default') continue
      options.push(new Option(device.label || name + ' ' + options.length, device.deviceId))
    }
    if (id && !options.some(o => o.value === id)) {
      options.push(new Option('Saved ' + input.test + ' · check access or connection', id))
    }
    select.replaceChildren(...options)
    select.value = id
  }

  let listing = 0
  async function refresh() {
    if (!media?.enumerateDevices) return
    const turn = ++listing
    try {
      const devices = await media.enumerateDevices()
      if (turn === listing && dialog.open) {
        for (const input of inputs) populate(input, devices)
      }
    } catch {
      if (turn === listing) find('#deviceHelp').textContent = 'Could not list devices. Check browser permissions and refresh.'
    }
  }

  function stop(input, message = '') {
    input.run = null
    input.button.textContent = 'Test ' + input.test
    input.status.textContent = message
    input.stream?.getTracks().forEach(track => track.stop())
    input.stream = null
    input.output.hidden = true
    if (input.output === mic) {
      cancelAnimationFrame(input.frame)
      input.context?.close().catch(() => {})
      input.context = null
      mic.value = 0
    } else {
      preview.srcObject = null
    }
  }

  function meter(input, run) {
    const context = input.context
    const analyser = context.createAnalyser()
    // Read samples locally. Never connect the mic to the speakers.
    context.createMediaStreamSource(input.stream).connect(analyser)
    const samples = new Float32Array(1024)
    function update() {
      if (input.run !== run) return
      analyser.getFloatTimeDomainData(samples)
      let power = 0
      for (const s of samples) power += s * s
      const db = 10 * Math.log10(power / samples.length || 1e-6)
      mic.value = Math.max(0, Math.min(1, (db + 60) / 60))
      input.frame = requestAnimationFrame(update)
    }
    update()
  }

  async function test(input) {
    if (input.run) return stop(input)
    const run = input.run = {}
    const current = () => input.run === run && dialog.open
    input.button.textContent = 'Stop ' + input.test
    input.status.textContent = 'Waiting for access…'
    try {
      if (input.output === mic) {
        input.context = new (window.AudioContext || window.webkitAudioContext)()
        input.context.resume().catch(() => {})
      }
      const stream = await captureInput(input.kind, {}, input.id)
      // A permission prompt may resolve after close, Stop or a new selection.
      if (!current()) return stream.getTracks().forEach(track => track.stop())
      input.stream = stream
      refresh()
      const [track] = stream.getTracks()
      track.onended = () => { if (current()) stop(input, input.name + ' disconnected.') }
      input.output.hidden = false
      if (input.output === mic) meter(input, run)
      else {
        preview.srcObject = stream
        await preview.play()
      }
      if (current()) input.status.textContent = track.label || 'Testing ' + input.test
    } catch (error) {
      if (!current()) return
      stop(input, error.name === 'NotAllowedError'
        ? 'Allow ' + input.test + ' access in your browser to test it.'
        : input.name + ' unavailable. Try another input or refresh the list.')
    }
  }

  for (const input of inputs) {
    input.select = find('#' + input.kind + 'Input')
    input.status = find('#' + input.kind + 'Status')
    input.id = getInput(input.kind)
    populate(input, [])
    input.select.onchange = () => {
      input.id = input.select.value
      stop(input, setInput(input.kind, input.id) ? 'Saved in this browser.' : 'Could not save. Allow site storage to remember this input.')
    }
    input.button.disabled = !media?.getUserMedia
    input.button.onclick = () => test(input)
  }
  if (!media?.getUserMedia) find('#deviceHelp').textContent = 'Use HTTPS or localhost in a browser with camera and microphone support.'
  find('#refreshDevices').disabled = !media?.enumerateDevices
  find('#refreshDevices').onclick = refresh
  find('.close').onclick = find('#devicesDone').onclick = () => dialog.close()
  dialog.onclick = event => { if (event.target === dialog) dialog.close() }
  function cleanup() {
    for (const input of inputs) stop(input)
    media?.removeEventListener?.('devicechange', refresh)
    window.removeEventListener('pagehide', cleanup)
    dialog.remove()
  }
  dialog.onclose = cleanup
  window.addEventListener('pagehide', cleanup)
  media?.addEventListener?.('devicechange', refresh)
  dialog.showModal()
  refresh()
}
