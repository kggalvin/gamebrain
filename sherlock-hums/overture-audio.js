import {beats} from './overture.mjs'

// Six voices share the same clock as the lights. Scores use Choir's mouth
// model: seconds, breath pressure, mouth opening, then six MIDI pitches.
const scores = [
  { // A bass pedal, interrupted twice before a grand minor cadence.
    scream:'fall', bell:73.42, room:.33,
    welcome:{slide:.15,score:[
      [0,0,0,38,50,57,62,45,69], [.22,.84,.5,38,50,57,62,45,69],
      [.66,.57,.07,38,50,57,62,45,69], [.85,.93,1.7,38,53,57,65,50,74],
      [1.27,.39,0,38,53,57,65,50,74], [1.49,.84,.9,34,50,58,65,46,70],
      [1.83,.42,.11,34,50,58,65,46,70], [2.05,.88,2,33,52,57,64,45,73],
      [2.58,.54,.14,33,52,57,64,45,73], [2.90,1,2.7,38,53,57,65,50,74],
      [3.32,.77,1.8,38,53,57,65,50,74], [3.76,1,.45,38,53,57,65,50,74],
      [4.58,0,0,38,53,57,65,50,74]
    ]},
    omen:{slide:1.3,score:[
      [0,0,0,38,53,57,65,50,74], [.51,.5,.04,38,53,57,65,50,74],
      [1.7,.65,.12,37,54,56,64,49,75], [2.17,.34,0,37,54,56,64,49,75],
      [3.27,1,2.65,34,56,56.4,63,46,79], [3.5,0,0,34,56,56.4,63,46,79]
    ]}
  },
  { // Low, clipped triple meter with a crooked last beat.
    scream:'vault', bell:58.27, room:.21,
    welcome:{slide:.11,score:[
      [0,0,0,34,50,58,65,46,70], [.14,1,1.32,34,50,58,65,46,70],
      [.52,.19,0,34,50,58,65,46,70], [.65,.8,.24,41,53,57,60,48,69],
      [.94,.21,0,41,53,57,60,48,69], [1.1,.76,.24,41,53,57,63,48,69],
      [1.3,.12,0,41,53,57,63,48,69], [1.45,.94,1.63,36,51,55,63,48,67],
      [1.88,.27,.04,36,51,55,63,48,67], [2.06,.77,.25,41,53,57,60,48,69],
      [2.34,.18,0,41,53,57,60,48,69], [2.49,.81,.19,41,53,57,63,48,69],
      [2.73,.08,0,41,53,57,63,48,69], [3.13,1,2.41,34,50,58,65,46,70],
      [3.86,.82,.18,34,50,58,65,46,70], [4.59,0,0,34,50,58,65,46,70]
    ]},
    omen:{slide:.21,score:[
      [0,0,0,34,50,58,65,46,70], [.32,.68,.33,34,50,58,65,46,70],
      [.85,.07,0,34,50,58,65,46,70], [1.10,.81,.75,35,50,59,65,47,71],
      [1.54,.06,0,35,50,59,65,47,71], [1.76,.86,.85,36,51,60,66,48,72],
      [2.09,.07,0,36,51,60,66,48,72], [2.41,.99,1.63,37,52,61,67,49,73],
      [2.69,.13,.08,37,52,61,67,49,73], [3.24,1,2.34,38,53,62,68,50,74],
      [3.46,0,0,38,53,62,68,50,74]
    ]}
  },
  { // High parallel harmonies sliding apart like a glass harmonica.
    scream:'glass', bell:98, room:.44,
    welcome:{slide:.45,score:[
      [0,0,0,43,59,62,69,50,78], [.47,.71,.23,43,59,62,69,50,78],
      [.9,.83,1.75,43,57,62,67,50,76], [1.22,.52,.04,43,57,62,67,50,76],
      [1.71,.82,.36,41,57,60,67,48,76], [2.06,.61,.07,41,57,60,67,48,76],
      [2.46,.93,1.66,39,55,58,65,46,74], [2.88,.32,0,39,55,58,65,46,74],
      [3.49,1,2.07,38,54,57,64,45,73], [3.9,.87,.35,38,54,57,64,45,73],
      [4.56,0,0,38,54,57,64,45,73]
    ]},
    omen:{slide:.96,score:[
      [0,0,0,38,54,57,64,45,73], [.59,.59,.24,38,54,57,64,45,73],
      [1.48,.74,.85,43,56,59,62,48,71], [2.23,.46,.12,47,58,61,61,50,69],
      [3.14,.98,2.45,48,61.2,61,60.9,49,73], [3.43,0,0,48,61.2,61,60.9,49,73]
    ]}
  }
]

// Keep the first breath under the narrator. Once a question ends, the
// voices drift apart, breathe faster and finally crowd into a tight cluster.
// Each figure ends in silence so the guests can talk for as long as they like.
const investigation={
  alibi:{slide:1.13,amount:.19,score:[
    [0,0,0,38,50,57,62,45,69], [.85,.14,0,38,50,57,62,45,69],
    [3.15,.12,.03,38,50,57,62,45,69], [4.35,.66,.23,38,50,56.7,62.2,45,69],
    [5.5,.44,.07,38,50,56,63,45,68], [6.85,0,0,38,50,56,63,45,68]
  ]},
  market:{slide:.66,amount:.22,score:[
    [0,0,0,38,50,56,63,45,68], [1,.13,.03,38,50,56,63,45,68],
    [3,.1,.08,38,50,56,63,45,68], [3.7,.72,.56,38,51,56,63.4,44,69],
    [4.22,.25,.02,38,51,56,63.4,44,69], [5.03,.76,.45,37,51,57,64,44,69],
    [6.14,0,0,37,51,57,64,44,69]
  ]},
  backstage:{slide:.41,amount:.26,score:[
    [0,0,0,37,51,57,64,44,69], [.83,.12,.12,37,51,57,64,44,69],
    [2,.05,0,38,51,56,64,45,68], [3.5,.1,.07,38,52,55,63,45,68],
    [3.97,.85,.76,39,52,55,62,45,67], [4.24,.23,.01,39,52,55,62,45,67],
    [4.64,.81,.54,40,53,54,61,46,66], [4.92,.21,.01,40,53,54,61,46,66],
    [5.32,.86,.98,41,53,54,60,46,65], [6.16,0,0,41,53,54,60,46,65]
  ]},
  accuse:{slide:.2,amount:.3,score:[
    [0,0,0,41,53,54,60,46,65], [.72,.09,.1,41,53,54,60,46,65],
    [1.64,.08,.03,41,53,54,60,46,65], [2,.89,.77,40,53,54,59,46,64],
    [2.25,.19,0,40,53,54,59,46,64], [2.48,.94,1.2,39,54,55,58,45,63],
    [2.7,.18,0,39,54,55,58,45,63], [2.91,.98,1.6,38,55,56,57,44,62],
    [3.12,.26,0,38,55,56,57,44,62], [3.56,1,1.88,37,56,56.3,56.7,45,61],
    [4.6,0,0,37,56,56.3,56.7,45,61]
  ]},
  verdict:{slide:.52,amount:.35,score:[
    [0,0,0,37,56,56.3,56.7,45,61], [.48,.67,.4,37,56,56.3,56.7,45,61],
    [.85,.54,.11,33,52,55,61,45,69], [1.44,.99,2.2,38,54,57,62,50,69],
    [2.18,.73,.56,38,54,57,62,50,69], [3.5,0,0,38,54,57,62,50,69]
  ]}
}
// Return to the tonic of each room's overture (D, B-flat or G).
const music=[0,-4,5].map(shift=>Object.fromEntries(
  Object.entries(investigation).map(([phase,piece])=>[phase,{
    ...piece,score:piece.score.map(([t,level,vowel,...notes])=>
      [t,level,vowel,...notes.map(n=>n+shift)])
  }])
))
const questions={alibi:'reveal',market:'market',backstage:'backstage',accuse:'vote'}
const numbers=Array.from({length:8},(_,i)=>'n'+(i+1))
const narration=['welcome','select',...Object.values(questions),'guilty','solved','unsolved',...numbers]

function verdict(s){
  // Use only the final, public ballot. Map display names to fixed clips in
  // cast order, so neither a player's name nor a private role becomes a URL.
  const {killer,solvers,finished}=s.show
  if(!finished||!Array.isArray(solvers))return
  const culprit=numbers[s.players.findIndex(p=>p.name===killer)]
  if(!culprit)return
  const winners=s.players.flatMap((p,i)=>p.name!==killer&&solvers.includes(p.name)?[numbers[i]]:[])
  // Each entry is the clip's measured length plus the following breath, in
  // milliseconds. A missing or late decode must not shift anyone else's cue.
  return [['guilty',1360], [culprit,600+280], ...(winners.length?
    [['solved',980],...winners.map(n=>[n,600+80])]:[['unsolved',1120]])]
}

function gong(choir, group, start, skip, fundamental) {
  const ctx=choir.ctx
  for(const [i,ratio] of [1,1.49,2.02,3.51,5.71,8.13].entries()){
    const osc=ctx.createOscillator(),gain=ctx.createGain()
    const t=group.t+start,duration=1.97-skip
    if(duration<.06)return
    const f=fundamental*ratio, peak=.205/(1+i*.53),decay=2.8+i*1.7
    osc.frequency.setValueAtTime(f*(1+.17*Math.exp(-skip*11)),t)
    osc.frequency.exponentialRampToValueAtTime(f,t+.27)
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(peak*Math.exp(-skip*decay),t+.014)
    gain.gain.exponentialRampToValueAtTime(.000001,t+duration)
    osc.connect(gain).connect(group.input)
    group.play(osc,start,duration)
  }
}

// The fetched clips are short, static, and local to the game. Decode them
// during object selection. No provider, speech queue, mic or second audio
// context is used. Each cue belongs to the show's existing mute/fade groups.
export class OvertureAudio {
  clips=new Map()
  started=new Map()

  load(name,ctx){
    if(this.clips.has(name))return
    this.clips.set(name,null)
    const clips=this.clips
    fetch(new URL('./overture/'+name+'.mp3?v=witness1',import.meta.url))
      .then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
      .then(data=>ctx.decodeAudioData(data))
      .then(buffer=>clips.set(name,buffer))
      .catch(()=>{}) // Captions and live choir remain available offline.
  }

  stop(key){
    if(this.started.delete(key))this.choir._fade('overture-'+key)
  }

  close(){
    for(const key of this.started.keys())this.stop(key)
    this.choir=null
    this.clips=new Map()
  }

  update(s,choir,voicesEnabled=true){
    const intro=s?.intro, ctx=choir?.ctx, skin=scores[intro?.skin]
    if(!skin||!ctx||choir.closed||this.choir!==choir){
      if(this.choir)this.close()
      if(!skin||!ctx||choir.closed)return
      this.choir=choir
    }
    if(!choir.enabled||s.paused||ctx.state!=='running'){
      for(const key of this.started.keys())this.stop(key)
      return
    }
    const {start,scare}=intro
    this.load(skin.scream,ctx)
    if(voicesEnabled)for(const clip of narration)this.load(clip,ctx)
    const current=new Set()
    const speed=[.96,1.02,1][intro.skin]
    const cue=(key,clock,delay,clip,piece)=>{
      const speech=clip&&key!=='scream'
      if(clock==null||speech&&!voicesEnabled)return
      current.add(key)
      const at=clock+delay
      const serial=intro.skin+'-'+at
      if(this.started.get(key)===serial)return
      this.stop(key)
      const buffer=this.clips.get(clip)
      if(clip&&!buffer)return
      const rate=speech?speed:1
      const duration=clip?buffer.duration/rate:piece?piece.score.at(-1)[0]:1.97
      const age=(s.now-at)/1000
      if(age>duration-.06)return
      const lead=Math.max(0,-age),skip=Math.max(0,age),left=duration-skip
      const group=choir._group('overture-'+key,left+lead,speech?.08:skin.room)
      if(!group)return
      this.started.set(key,serial)
      if(buffer){
        const src=ctx.createBufferSource()
        src.buffer=buffer
        src.playbackRate.value=rate
        src.connect(group.input)
        group.sources.push(src)
        src.start(group.t+lead,skip*rate)
      }else if(piece){
        const part={input:group.input,t:group.t+lead,seconds:left,play:src=>group.play(src,lead,left)}
        for(let i=0;i<6;i++)choir._voice(part,piece,i,piece.amount??.39,skip)
      }else gong(choir,group,lead,skip,skin.bell)
    }
    if(!s.show?.snapshots){
      cue('welcome',start,0,'welcome')
      cue('melody',start,beats.melody,null,skin.welcome)
      cue('select',start,beats.request,'select')
      cue('omen',scare,0,null,skin.omen)
      cue('scream',scare,beats.cry,skin.scream)
      cue('bell',scare,beats.reveal)
    }else{
      // A short lead lets the same frame reach guests and the TV before
      // the first syllable. Schedule the entire verdict in Web Audio once.
      const phase=s.phase,score=music[intro.skin][phase]
      const lead=380
      if(phase==='verdict'){
        const sequence=verdict(s)
        if(sequence){
          let delay=lead
          for(const [clip,span] of sequence){
            cue(clip,s.at,delay,clip)
            delay+=span/speed
          }
          cue('resolution',s.at,delay+180,null,score)
        }
      }else if(score){
        cue(questions[phase],s.at,lead,questions[phase])
        cue('hum-'+phase,s.at,0,null,score)
      }
    }
    for(const key of this.started.keys())if(!current.has(key))this.stop(key)
  }
}
