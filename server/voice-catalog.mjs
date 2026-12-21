// Private setup helper. The SDK reads ELEVENLABS_API_KEY from the process
// environment. Only built-in, explicitly selected voices enter the catalog.
import {ElevenLabsClient} from '@elevenlabs/elevenlabs-js'
import {writeFileSync} from 'node:fs'
import {isAbsolute} from 'node:path'
const file=process.env.GAMEBRAIN_VOICE_CONFIG
try{
  if(!file||!isAbsolute(file)||!process.env.ELEVENLABS_API_KEY||
    !process.env.GAMEBRAIN_SPEECH_MODEL||!process.env.GAMEBRAIN_SCRIBE_MODEL)throw Error()
  const client=new ElevenLabsClient({maxRetries:0})
  const {voices}=await client.voices.getAll()
  const wanted=['George','Sarah','Daniel','Lily','Alice','River','Roger','Matilda']
  const catalog=wanted.flatMap(name=>{
    const match=voices.find(v=>v.category==='premade'&&v.name.split(' - ')[0]===name)
    if(!match?.voiceId)return []
    return [{id:name.toLowerCase(),label:name,voice:match.voiceId,route:'direct',model:process.env.GAMEBRAIN_SPEECH_MODEL}]
  })
  if(!catalog.length)throw Error()
  const config={voices:catalog,fromEnvironment:true,scribe:process.env.GAMEBRAIN_SCRIBE_MODEL,effects:true}
  writeFileSync(file,JSON.stringify(config,null,2)+'\n',{flag:'wx',mode:0o600})
  console.log('Saved '+catalog.length+' stock voices. No credentials were copied.')
}catch{
  console.error('Check voice listing permission, the private model settings and a new absolute catalog filename.')
  process.exitCode=1
}
