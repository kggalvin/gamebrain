// A paired turn sends the current line and at most one previous AI line.
// Audio, player history and the club’s chat log stay on the device.
import {ask, configured} from '../playtest/ai.js?v=character1'
import {beginAI} from '../playtest/interaction.js'
import {characters} from './characters.mjs'
const silent = () => {}
async function loadModel(signal) {
  signal.throwIfAborted()
  const {Wllama} = await import('./speech/wllama-2.3.7.js')
  signal.throwIfAborted()
  const model = new Wllama({
    'single-thread/wllama.wasm': new URL('./speech/wllama.wasm', import.meta.url).href
  }, {
    suppressNativeLog: true,
    logger: {debug: silent, log: silent, warn: silent, error: silent}
  })
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal.addEventListener('abort',abort,{once:true})
  const timer = setTimeout(abort, 120000)
  try {
    const url = new URL('./speech/smollm2-135m-q4.gguf', import.meta.url)
    const res = await fetch(url, {cache: 'force-cache', signal: controller.signal})
    if (!res.ok) throw Error('Chat model unavailable')
    const weights = await res.blob()
    if (weights.size !== 91893088) throw Error('Incomplete chat model')
    await model.loadModel([weights], {n_ctx: 1024, n_threads: 1, n_batch: 128})
    return model
  } catch (error) {
    await model.exit().catch(silent)
    throw error
  } finally {
    signal.removeEventListener('abort',abort)
    clearTimeout(timer)
  }
}

// Keep a short spoken exchange even when the model writes a long paragraph.
export function spokenLine(raw) {
  const text = raw.trim().split(/\n|<\||\b(?:User|Assistant):/i)[0]
    .replace(/[*#_`]/g, '').replace(/\s+/g, ' ').trim()
  if (!/[a-z]/i.test(text)) return ''
  const end = [...text.matchAll(/[.!?]+["”']?(?=\s|$)/g)]
    .map(m => m.index + m[0].length).filter(n => n <= 192)
  if (end.length) {
    // A short interjection can precede the actual invitation.
    return text.slice(0, end.at(-1))
  }
  if (text.length <= 180) return text
  const short = text.slice(0, 180).replace(/[, ]+[^, ]*$/, '').trim()
  return (short || text.slice(0, 180)) + '…'
}

export const localDirection=(seat,prior)=>characters[seat] +
  ' Answer your partner in one short spoken sentence in English.' +
  (prior ? ' Your last line was ' + JSON.stringify(prior.line) : '')

export class Conversation {
  queue = Promise.resolve()
  previous = null

  cancel() {
    this.current?.abort()
    this.current = null
  }

  reset() {
    this.cancel()
    this.previous = null
  }

  close() {
    this.reset()
    const model = this.model
    this.model = null
    this.queue.then(() => model?.exit()).catch(silent)
  }

  paired() { return configured() }

  ask(role, text, status = silent) {
    this.cancel()
    const turn = this.current = new AbortController()
    const {signal} = turn
    const seat = Number.isInteger(role) && characters[role] ? String(role) : '0'
    const line = text.trim().slice(0,1200)
    const moment = line ? 'reply' : 'opening'
    const prior = line && this.previous?.seat === seat ? this.previous : null
    const paired = this.paired()
    const generate = async () => {
      if (signal.aborted) return
      if (paired) {
        status('Asking the paired model…')
        // An answer generated locally before pairing also stays local.
        const previous = prior?.paired ? prior.line : ''
        const raw = await ask('character',{seat,moment,text:line,previous},{signal})
        if (signal.aborted) return
        const answer = raw && spokenLine(raw)
        if (answer) {
          this.previous = {seat,line:answer,paired:true}
          return answer
        }
      }
      // The recorded greeting is immediately available offline. A failed
      // opening should never make the player download the local chat model.
      if (!line) return ''
      if (!this.model) {
        status('Loading local chat · 94 MB…')
        const model = await loadModel(signal)
        if (signal.aborted) { await model.exit(); return }
        this.model = model
      }
      status('Thinking…')
      const system = localDirection(seat,prior)
      const finish = beginAI('agent')
      let answer
      try {
        const raw = await this.model.createChatCompletion([
          {role:'system', content:system}, {role:'user', content:line}
        ], {
          nPredict: 56, useCache: false, abortSignal: signal,
          sampling: {temp: .45, top_p: .91, penalty_repeat: 1.1}
        })
        answer = spokenLine(raw)
        finish(signal.aborted ? 'cancelled' : answer ? 'ok' : 'empty', 'smollm2-135m-q4')
      } catch (error) {
        finish(signal.aborted ? 'cancelled' : 'error', 'smollm2-135m-q4')
        throw error
      }
      if (signal.aborted) return
      if (!answer) throw Error('Empty reply')
      this.previous = {seat,line:answer,paired:false}
      return answer
    }
    // Never run two prompts concurrently against one llama.cpp context.
    const result = this.queue.then(generate).catch(error => {
      if (!signal.aborted) throw error
    })
    this.queue = result.catch(silent)
    return result
  }
}
