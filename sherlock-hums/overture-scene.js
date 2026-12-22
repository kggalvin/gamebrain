import {beats} from './overture.mjs'
import {architecture,tableau} from './overture-plates.js'

// Offsets in the conductor's clock (ms). The two dips during the scream
// never exceed ordinary stage brightness. The body arrives under blackout.
const {cry,reveal}=beats
const lightCues=[
  [0,0],[cry,.33],[cry+330,.88],[cry+760,.42],[cry+1090,.94],[cry+1320,.65],[reveal-410,1],
  [reveal,1],[reveal+870,0]
]
function shade(time){
  for(let i=1;i<lightCues.length;i++){
    const [end,b]=lightCues[i]
    if(time>end)continue
    const [start,a]=lightCues[i-1]
    const t=Math.max(0,(time-start)/(end-start))
    return a+(b-a)*t*t*(3-2*t)
  }
  return 0
}

const descriptions=[
  'The pianist lies across the sheet music, a dagger in his coat.',
  'The magician lies among scattered playing cards, his cape pierced by a blade.',
  'The tenor has fallen beside an overturned goblet.'
]
function layer(grid,name){
  const el=document.createElement('div')
  el.className=name
  el.setAttribute('aria-hidden','true')
  grid.append(el)
  return el
}

export class OvertureScene {
  constructor(grid){
    this.grid=grid
  }

  update(s){
    const cue=s.intro
    if(!cue){if(this.trim)this.close();return}
    const {skin,scare}=cue
    if(this.skin!==skin||!this.trim?.isConnected){
      this.close()
      this.skin=skin
      this.trim=layer(this.grid,'houseTrim')
      this.trim.innerHTML=architecture(skin)
      this.veil=layer(this.grid,'houseBlackout')
      this.body=layer(this.grid,'houseTableau')
      this.body.hidden=true
      this.body.setAttribute('role','img')
      this.body.setAttribute('aria-label',descriptions[skin])
      this.body.innerHTML=tableau(skin)
    }
    cancelAnimationFrame(this.frame)
    if(scare==null){
      this.veil.style.opacity=0
      this.display(false)
      return
    }
    const elapsed=s.now-scare
    // Catch up on late joins and tab restores, never replay a missed cue.
    // Resync on each room snapshot, interpolating only between updates.
    const received=performance.now()
    const run=time=>{
      const now=elapsed+Math.max(0,time-received)
      this.veil.style.opacity=s.config?.lights===false?0:shade(now)
      this.display(now>=reveal)
      if(!s.paused&&now<lightCues.at(-1)[0])this.frame=requestAnimationFrame(run)
    }
    run(received)
  }

  display(visible){
    if(this.body.hidden===!visible)return
    this.body.hidden=!visible
    this.body.setAttribute('aria-hidden',String(!visible))
  }

  close(){
    cancelAnimationFrame(this.frame)
    this.trim?.remove()
    this.veil?.remove()
    this.body?.remove()
    this.trim=this.veil=this.body=null
  }
}
