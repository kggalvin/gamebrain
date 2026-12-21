// Optional, private voice routing. Browser selection is a short catalog ID.
// No supplied address, credential, model identifier or voice ID is forwarded.
import {readFileSync} from 'node:fs'
const api='https://api.elevenlabs.io/v1'
const valid=s=>typeof s==='string'&&/^[a-zA-Z0-9_.-]{1,64}$/.test(s)
const clean=s=>typeof s==='string'&&s.length<=240&&!!s.trim()&&!/[\u0000-\u001f\u007f]/.test(s)
const plain=(x,n)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===n

export function speechConfig(file){
  if(!file)return null
  try{
    const cfg=JSON.parse(readFileSync(file,'utf8'))
    if(!Array.isArray(cfg.voices)||cfg.voices.length>20)return null
    delete cfg.key
    if(cfg.keyFile)cfg.key=readFileSync(cfg.keyFile,'utf8').trim()
    else if(cfg.fromEnvironment===true)cfg.key=process.env.ELEVENLABS_API_KEY
    if(cfg.key&&!/^[!-~]{16,2048}$/.test(cfg.key))return null
    const ids=new Set()
    for(const v of cfg.voices){
      if(!valid(v.id)||ids.has(v.id)||!clean(v.label)||v.label.length>48||!valid(v.voice)||
         !['gateway','direct'].includes(v.route)||typeof v.model!=='string'||!v.model||v.model.length>180)return null
      ids.add(v.id)
    }
    return cfg
  }catch{return null}
}

const via=v=>v.route==='direct'?'ElevenLabs':'Gateway'
export function voiceRequest(config,method,body){
  const cfg=speechConfig(config.voiceConfig)
  const choices=(cfg?.voices||[]).filter(v=>v.route==='direct'?cfg.key:config.key)
  if(method==='/voices'&&plain(body,0)){
    return {data:{voices:choices.map(v=>({id:v.id,label:v.label,via:via(v)}))}}
  }
  if(!cfg)return null
  const direct=cfg.key&&{'xi-api-key':cfg.key}
  if(method==='/scribe'&&direct&&valid(cfg.scribe)&&plain(body,0)){
    return {url:api+'/single-use-token/realtime_scribe',headers:direct,body:{max_session_duration_seconds:60},scribe:cfg.scribe}
  }
  if(method==='/effect'&&direct&&cfg.effects===true&&plain(body,1)&&clean(body.text)){
    return {url:api+'/sound-generation',headers:direct,body:{text:body.text.trim(),duration_seconds:2}}
  }
  if(method!=='/speech'||!plain(body,2)||!clean(body.text))return null
  const v=choices.find(v=>v.id===body.voice)
  if(!v)return null
  return v.route==='direct'?
    {url:api+'/text-to-speech/'+encodeURIComponent(v.voice)+'?output_format=mp3_44100_128',
     headers:direct,body:{text:body.text.trim(),model_id:v.model}}:
    {url:config.base+'/audio/speech',headers:{Authorization:'Bearer '+config.key},
     body:{input:body.text.trim(),model:v.model,voice:v.voice,response_format:'mp3'}}
}

export async function synthesize(req,signal,send=fetch){
  const result=await send(req.url,{signal,method:'POST',redirect:'error',
    headers:{...req.headers,'Content-Type':'application/json'},body:JSON.stringify(req.body)})
  if(!result.ok){await result.body?.cancel().catch(()=>{});throw Error('Voice unavailable')}
  const parts=[]
  let size=0
  for await(const chunk of result.body){
    size+=chunk.length
    if(size>(req.scribe?8192:1800000))throw Error('Oversized response')
    parts.push(chunk)
  }
  const bytes=Buffer.concat(parts)
  if(req.scribe){
    const {token}=JSON.parse(bytes.toString('utf8'))
    if(typeof token!=='string'||!/^[!-~]{12,4096}$/.test(token)||token===req.headers['xi-api-key'])throw Error('Invalid voice ticket')
    return {data:{token,model:req.scribe}}
  }
  if(bytes.length<100||!(bytes.toString('ascii',0,3)==='ID3'||(bytes[0]===255&&(bytes[1]&224)===224)))throw Error('Invalid audio')
  return {audio:bytes}
}
