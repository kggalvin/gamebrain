import {connection,configured,ask} from './ai.js'
import {aiReading} from './semantic-scene.mjs'

export function installBooth(beforePlay){
  const $=id=>document.getElementById(id)
  const player=$('sample'),note=$('effectStatus'),reading=$('reading')
  let link,request,analysis
  const quiet=()=>player.pause()
  function clearReading(){
    analysis?.abort()
    analysis=null
    reading.textContent=''
    $('intent').disabled=false
  }
  function reset(){
    clearReading()
    request?.abort()
    request=null
    $('generate').disabled=false
    quiet()
    if(link)URL.revokeObjectURL(link)
    link=null
    player.hidden=true
    $('saveEffect').hidden=true
    $('saveEffect').removeAttribute('href')
    player.removeAttribute('src')
    player.load()
    note.textContent=''
  }
  $('message').addEventListener('input',clearReading)
  $('intent').onclick=async()=>{
    const text=$('message').value.trim()
    if(!text){reading.textContent='Type or dictate a line in Your reply.';return}
    if(!configured()){reading.textContent='Pair AI in Game Deck for a reading.';return}
    const job=analysis=new AbortController(),start=performance.now()
    $('intent').disabled=true
    reading.textContent='Reading the draft…'
    try{
      const raw=await ask('semantic',{text},{signal:job.signal})
      if(job.signal.aborted)return
      if($('message').value.trim()!==text){clearReading();return}
      const result=raw&&aiReading(raw,text)
      if(!result)throw Error()
      reading.textContent=[result.intent+' · '+result.tone+' · '+result.story+' · '+((performance.now()-start)/1000).toFixed(2)+' s',
        result.evidence&&'“'+result.evidence+'”',result.subtext,result.direction].filter(Boolean).join('\n')
    }catch{if(!job.signal.aborted)reading.textContent='No reading available. You can still send the line.'}
    finally{if(job===analysis)$('intent').disabled=false}
  }
  player.addEventListener('play',beforePlay)
  $('generate').onclick=async()=>{
    const paired=connection(),text=$('effect').value.trim()
    if(!text){note.textContent='Describe the sound first.';return}
    if(!paired){note.textContent='Pair a server with effects enabled in Game Deck.';return}
    const job=request=new AbortController()
    $('generate').disabled=true
    note.textContent='Making the cue…'
    try{
      const r=await fetch(paired.url.replace(/\/+$/,'')+'/effect',{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
        headers:{Authorization:'Bearer '+paired.code,'Content-Type':'application/json'},
        body:JSON.stringify({text}),signal:AbortSignal.any([job.signal,AbortSignal.timeout(14500)])})
      if(!r.ok||!r.headers.get('content-type')?.startsWith('audio/mpeg'))throw Error()
      const clip=await r.blob()
      if(job.signal.aborted||connection()?.code!==paired.code)return
      if(!clip.size||clip.size>1800000)throw Error()
      if(link)URL.revokeObjectURL(link)
      link=URL.createObjectURL(clip)
      player.src=link
      player.hidden=false
      $('saveEffect').href=link
      $('saveEffect').hidden=false
      note.textContent='Ready to play.'
    }catch{if(!job.signal.aborted)note.textContent='Cue unavailable. Check pairing and the sound effects permission.'}
    finally{if(request===job)$('generate').disabled=false}
  }
  window.addEventListener('lab-listening',quiet)
  window.addEventListener('pagehide',reset)
  return {reset,quiet,clearReading}
}
