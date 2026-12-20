// Loaded before the front page renders. The trailer is a native user gesture,
// even on a slow connection where the game modules are still downloading.
{
  let pending
  const onEarlyClick=event=>{
    const button=event.target.closest('button[data-do]')
    if(!button||button.id==='playClip')return
    event.stopImmediatePropagation()
    pending?.removeAttribute('aria-busy')
    pending=button
    pending.setAttribute('aria-busy','true')
  }
  document.addEventListener('click',onEarlyClick,true)
  document.addEventListener('sherlock-ready',()=>{
    document.removeEventListener('click',onEarlyClick,true)
    pending?.removeAttribute('aria-busy')
    pending?.click()
  },{once:true})

  document.addEventListener('click',event=>{
    const button=event.target.closest('#playClip')
    if(!button)return
    event.stopImmediatePropagation()
    const clip=document.getElementById('teaser')
    if(!clip.onplay){
      const label=button.innerHTML
      clip.onplay=()=>button.textContent='Ⅱ  Pause the chorus'
      clip.onpause=()=>button.innerHTML=label
    }
    if(!clip.paused){clip.pause();return}
    clip.play().catch(err=>{
      if(err.name!=='AbortError')button.textContent='Try the audio again'
    })
  },true)
}
