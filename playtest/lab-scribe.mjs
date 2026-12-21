import {connection} from './ai.js'
import {captureInput,inputError} from '../graphogram/inputs.js'

const unavailable='ElevenLabs live unavailable. Choose browser dictation or type a reply.'
const endpoint='wss://api.elevenlabs.io/v1/speech-to-text/realtime'

async function sessionURL(link,signal){
  const response=await fetch(link.url.replace(/\/+$/,'')+'/scribe',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+link.code},
    body:'{}',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal
  })
  if(!response.ok)throw Error()
  const {token,model}=await response.json()
  if(typeof token!=='string'||!token||token.length>8192||
    typeof model!=='string'||!/^scribe_[a-z0-9_]{1,60}$/.test(model))throw Error()
  return endpoint+'?'+new URLSearchParams({token,model_id:model,audio_format:'pcm_16000',
    commit_strategy:'vad',vad_silence_threshold_secs:'1.0'})
}

// One VAD commit per explicit press. Browser recognition never runs in parallel.
// Keep auth, audio and drafts scoped to this session. Never relay a provider error
// verbatim, since it can include the socket URL with its temporary credential.
export function scribeSession({state,preview,final,finish}){
  const controller=new AbortController()
  const {signal}=controller
  let context,socket,stream,source,node,timeout,link,ready=false

  function stop(reason=''){
    if(signal.aborted)return
    controller.abort()
    clearTimeout(timeout)
    stream?.getTracks().forEach(track=>track.stop())
    if(node){node.port.onmessage=null;node.disconnect()}
    source?.disconnect()
    try{socket?.close()}catch{}
    context?.close().catch(()=>{})
    finish(reason)
  }
  const fail=()=>stop(unavailable)
  function paired(){
    const current=connection()
    return !!current&&current.code===link.code&&current.url===link.url
  }

  async function listen(){
    state('Starting microphone…')
    let captured
    try{
      captured=await captureInput('audio',{channelCount:1,echoCancellation:true,noiseSuppression:true})
    }catch(error){return stop(inputError('Microphone',error))}
    if(signal.aborted){captured.getTracks().forEach(track=>track.stop());return}
    stream=captured
    if(!paired())return fail()
    for(const track of stream.getTracks())track.addEventListener('ended',fail,{once:true})
    source=context.createMediaStreamSource(stream)
    node=new AudioWorkletNode(context,'lab-scribe-pcm',{channelCount:1,channelCountMode:'explicit'})
    node.onprocessorerror=fail
    node.port.onmessage=({data})=>{
      if(signal.aborted)return
      if(!paired()||socket.readyState!==1||socket.bufferedAmount>64000)return fail()
      try{
        const audio_base_64=btoa(String.fromCharCode(...new Uint8Array(data)))
        socket.send(JSON.stringify({message_type:'input_audio_chunk',audio_base_64,sample_rate:16000}))
      }catch{fail()}
    }
    source.connect(node)
    node.connect(context.destination)
    ready=true
    state('Listening… Pause to finish.')
  }

  async function start(){
    if(context||signal.aborted)return
    link=connection()
    if(!link)return fail()
    state('Connecting to ElevenLabs…')
    timeout=setTimeout(fail,9000)
    try{
      context=new AudioContext({sampleRate:16000})
      if(context.sampleRate!==16000)return fail()
      const [url]=await Promise.all([sessionURL(link,signal),context.resume(),
        context.audioWorklet.addModule(new URL('./lab-scribe-pcm.mjs',import.meta.url))])
      if(signal.aborted||!paired())return fail()
      socket=new WebSocket(url)
      socket.onerror=socket.onclose=fail
      socket.onmessage=event=>{
        if(signal.aborted)return
        let data
        try{data=JSON.parse(event.data)}catch{return fail()}
        if(!paired()||!data||typeof data.message_type!=='string')return fail()
        const type=data.message_type
        if(type==='session_started'){
          if(!timeout)return
          clearTimeout(timeout)
          timeout=null
          listen().catch(fail)
          return
        }
        if(type!=='partial_transcript'&&type!=='committed_transcript')return fail()
        if(!ready||typeof data.text!=='string')return fail()
        const text=data.text.trim()
        if(type==='partial_transcript')return preview(text)
        if(text)final(text)
        stop()
      }
    }catch{fail()}
  }
  return {start,stop}
}
