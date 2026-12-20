// Only a paired tab can request a remote answer. No audio or history is sent.
import {ask, configured} from '../playtest/ai.js'
import {beginAI} from '../playtest/interaction.js'
const roles = [
  'a witty theatre critic', 'a detective hunting for a lost shadow',
  'an inventor of strange cameras', 'an opera singer who lives backstage',
  'a dancer on a spinning stage', 'a gardener with a secret forest',
  'a poet who collects dreams', 'a time traveler visiting from tomorrow'
]
const silent = () => {}
async function loadModel() {
  const {Wllama} = await import('./speech/wllama-2.3.7.js')
  const model = new Wllama({
    'single-thread/wllama.wasm': new URL('./speech/wllama.wasm', import.meta.url).href
  }, {
    suppressNativeLog: true,
    logger: {debug: silent, log: silent, warn: silent, error: silent}
  })
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 120000)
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
    const length = end[0] < 55 && end[1] ? end[1] : end[0]
    return text.slice(0, length)
  }
  if (text.length <= 180) return text
  const short = text.slice(0, 180).replace(/[, ]+[^, ]*$/, '').trim()
  return (short || text.slice(0, 180)) + '…'
}

export class Conversation {
  queue = Promise.resolve()
  history = []

  cancel() {
    this.current?.abort()
    this.current = null
  }

  reset() {
    this.cancel()
    this.history = []
  }

  close() {
    this.reset()
    const model = this.model
    this.model = null
    this.queue.then(() => model?.exit()).catch(silent)
  }

  ask(role, text, status) {
    this.cancel()
    const turn = this.current = new AbortController()
    const generate = async () => {
      if (turn.signal.aborted) return
      if (configured()) {
        status('Asking the paired model…')
        const raw = await ask('agent', {role:roles[role] || roles[0], text})
        if (turn.signal.aborted) return
        if (raw && spokenLine(raw)) return spokenLine(raw)
      }
      if (!this.model) {
        status('Loading local chat · 94 MB…')
        const model = await loadModel()
        if (turn.signal.aborted) { await model.exit(); return }
        this.model = model
      }
      status('Thinking…')
      const user = {role: 'user', content: text}
      const system = 'You are ' + (roles[role] || roles[0]) +
        ' chatting at a party. Answer the person directly in one short sentence in English.'
      const finish = beginAI('agent')
      let answer
      try {
        const raw = await this.model.createChatCompletion([
          {role:'system', content:system}, ...this.history, user
        ], {
          nPredict: 56, useCache: false, abortSignal: turn.signal,
          sampling: {temp: .45, top_p: .91, penalty_repeat: 1.1}
        })
        answer = spokenLine(raw)
        finish(turn.signal.aborted ? 'cancelled' : answer ? 'ok' : 'empty', 'smollm2-135m-q4')
      } catch (error) {
        finish(turn.signal.aborted ? 'cancelled' : 'error', 'smollm2-135m-q4')
        throw error
      }
      if (turn.signal.aborted) return
      if (!answer) throw Error('Empty reply')
      this.history = [...this.history.slice(-2), user, {role:'assistant', content:answer}]
      return answer
    }
    // Never run two prompts concurrently against one llama.cpp context.
    const result = this.queue.then(generate)
    this.queue = result.catch(silent)
    return result
  }
}
