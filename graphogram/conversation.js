// Only an explicit opt-in adds remembered turns to the current line,
// public situation and prior AI response. Audio stays on this device.
import {ask, configured} from '../playtest/ai.js?v=lab2'
import {beginAI} from '../playtest/interaction.js'
import {defaultTalk,parseTalk,chatStyles,chatContext,fitReply,toneDirection} from './talk.mjs?v=profile1'
import {freshLine} from '../playtest/fresh.js'
const silent = () => {}
export async function loadModel(signal) {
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
export function spokenLine(raw, limit = 192) {
  const text = raw.trim().split(/\n|<\||\b(?:User|Assistant):/i)[0]
    .replace(/[*#_`]/g, '').replace(/\s+/g, ' ').trim()
  if (!/[a-z]/i.test(text)) return ''
  const end = [...text.matchAll(/[.!?]+["”']?(?=\s|$)/g)]
    .map(m => m.index + m[0].length).filter(n => n <= limit)
  if (end.length) {
    // A short interjection can precede the actual invitation.
    return text.slice(0, end.at(-1))
  }
  const cap = limit === 192 ? 180 : limit - 1
  if (text.length <= cap) return text
  const short = text.slice(0, cap).replace(/[, ]+[^, ]*$/, '').trim()
  return (short || text.slice(0, cap)) + '…'
}

// Legacy dramatic direction for reproducing past rehearsal scores.
// Only public spatial facts and the type of action reach the model. The
// snapshot never contains room IDs, player names, messages or puzzle answers.
export function stageDirection(scene,opening,attempt,seed) {
  if (scene.shared) return 'You are at a table with several people. Seat '+scene.speaker+
    ' is asking you a question everyone will hear. Answer them directly in one short conversational sentence.'
  const {count,angle,multiple,returning,step,change,hum,gesture}=scene
  const spacing=angle<55?'side by side':angle>135?'opposite each other':'a quarter turn apart'
  const circle=Number.isInteger(count)&&count>=2&&count<=8 ? count+' seats. You sit '+spacing+'. ' : ''
  const audio=multiple?'Several lines can be open. Speak only to this partner. ':'One private line. '
  const action=hum?'Your partner has just held a note. Give the sound a consequence. ':
    gesture?'Your partner moved without speaking. Let the new distance change your last offer. ':
    opening?returning?'Reconnected. Change tactics and let this return cost you something. ':
      'First contact. Give the player an immediate choice they can answer by moving or speaking. ':
    'Respond to the player’s actual intent. Let their choice alter your plan. '
  const progress=change==='nearer'?'Your seats moved closer. ':change==='farther'?'Your seats moved apart. ':
    change==='joined'?'Someone joined the circle. ':change==='left'?'A seat just emptied. ':''
  const puzzle=['move','moved','offer','guess','solved'].includes(step)?
    'Blind Spot is in its '+step+' phase. Help without naming a symbol or judging the answer. ':''
  const offers=[
    'Make a small turn around the ring change who holds the advantage.',
    'Let your partner decide how close is too close for your plan.',
    'Offer a trade that can be sealed by a pause or a sound.',
    'Risk giving up something your character needs to earn a favor.',
    'Put two incompatible uses for this private connection in play.',
    'Let one deliberate gesture reverse the power between these seats.'
  ]
  return (circle+audio+action+progress+puzzle+(opening?offers[(seed+attempt)%offers.length]:'')+
    (attempt?' Start from a new verb and image.':'')).slice(0,420)
}

export const localDirection=(seat,prior,context='',tuning=parseTalk(defaultTalk))=>[
  'Chat casually in English.',chatStyles[seat],
  ...(tuning.tone ? [toneDirection(tuning.tone)] : []),
  'Answer directly in one complete sentence of '+tuning.words+' words or less.',
  ['Stick to their point.','Stay close to their topic.','Try an unexpected related idea.'][tuning.range-1],
  context, prior ? 'Your last line was '+JSON.stringify(prior.line) : ''
].join(' ').trim()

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

  ask(role, text, status = silent, scene = {}, memory = null) {
    this.cancel()
    const turn = this.current = new AbortController()
    const {signal} = turn
    const seat = Number.isInteger(role) && chatStyles[role] ? String(role) : '0'
    const line = text.trim().slice(0,1200)
    const moment = line ? 'reply' : scene.gesture || scene.hum ? 'gesture' : 'opening'
    const prior = moment !== 'opening' && this.previous?.seat === seat ? this.previous : null
    const talk = parseTalk(scene.talk) ? scene.talk : defaultTalk
    const tuning = parseTalk(talk,scene.profile) || parseTalk(talk)
    const profile = tuning.tone && scene.profile
    const limit = profile ? 520 : 192
    let modelId
    const paired = this.paired() && (!scene.shared || scene.useAdapter === true)
    const snapshot = memory?.snapshot() || ''
    const seed = Math.floor(Math.random()*10000)
    let remote = paired
    const generate = async attempt => {
      const context = chatContext(scene,moment==='opening',attempt,seed)
      if (remote) {
        status('Asking the paired model…')
        // A previous local answer only travels as part of opted-in memory.
        const previous = prior?.paired ? prior.line.slice(0,limit) : ''
        const input = {seat,moment,text:line,previous,context,talk}
        if (profile) input.profile = profile
        if (snapshot) input.memory = snapshot
        const raw = await ask('character',input,{signal,onModel:id=>{modelId=id}})
        if (signal.aborted) return
        const answer = raw && fitReply(spokenLine(raw,limit),tuning.words)
        if (answer || attempt) return answer
        if(profile && !['quick','balanced','deliberate'].includes(profile.model))throw Error('Selected model unavailable')
        remote = false
      }
      // Only a player's own question can start a local model download.
      if (!line) return ''
      if (!this.model) {
        status('Loading local chat · 94 MB…')
        const model = await loadModel(signal)
        if (signal.aborted) { await model.exit(); return }
        this.model = model
      }
      status('Thinking…')
      const system = localDirection(seat,prior,context,tuning)
      // Keep the small on-device context short. Remembered dialogue stays
      // in user content, never in the character's system directions.
      const content = snapshot ? 'Earlier exchange: '+JSON.stringify(JSON.parse(snapshot).turns.slice(-1))+
        '\nCurrent line: '+line : line
      const finish = beginAI('agent')
      let answer
      try {
        const raw = await this.model.createChatCompletion([
          {role:'system', content:system}, {role:'user', content}
        ], {
          // Reuse only the matching prompt prefix on consecutive local turns.
          // Wllama drops all tokens after the first difference before decoding.
          nPredict: tuning.tokens, useCache: !!prior && !prior.paired, abortSignal: signal,
          sampling: {temp: attempt ? .82 : .61, top_p: .91, penalty_repeat: 1.1}
        })
        answer = fitReply(spokenLine(raw,limit),tuning.words)
        finish(signal.aborted ? 'cancelled' : answer ? 'ok' : 'empty', 'browser')
      } catch (error) {
        finish(signal.aborted ? 'cancelled' : 'error', 'browser')
        throw error
      }
      if (signal.aborted) return
      if (!answer) throw Error('Empty reply')
      return answer
    }
    // Never run two prompts concurrently against one llama.cpp context.
    const result = this.queue.then(async () => {
      const answer = await freshLine('graphogram',generate,signal)
      if (signal.aborted) return
      if (answer) {
        this.previous = {seat,line:answer,paired:remote}
        if(profile)this.previous.model = remote ? modelId : 'On device'
        if (memory) {
          const event=scene.hum?'Held a note':scene.step?'Blind Spot':
            scene.change==='nearer'?'Moved closer':scene.change==='farther'?'Moved apart':
            line?'Exchange':scene.returning?'Reconnected':'First contact'
          memory.record(line,answer,event)
        }
      }
      return answer
    }).catch(error => {
      if (!signal.aborted) throw error
    })
    this.queue = result.catch(silent)
    return result
  }
}
