// A paper theatre in three planes. The frame spans the tile, the costume
// fits its short edge and the agent floats beside the jaw. No face tracking.
const ink='#19132a', bone='#fff2d3', iris='#bf9bff', mint='#78efcb', fire='#ff6244', gold='#ffd059'
const accents=[fire,mint,gold,'#ffa78f','#ffe070',iris]
const chorus={
  silent:[bone,0],recognition:[gold,1200],suspicion:[iris,1650],revolt:[fire,805],grief:['#91cfff',2350],wonder:[mint,1470]
}
const names=['lobby','choose','act','vote','reveal','broadcast','interview','cinema','choir','coup','coronation']
const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const path=(d,fill='none',stroke=ink,width=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
const pen=(d,c,z=1.7)=>path(d,'none',c,z)
const circle=(x,y,r,c,s='none',z=1.7)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${z}"/>`
const ellipse=(x,y,a,b,c,s='none',z=1.7)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" stroke="${s}" stroke-width="${z}"/>`
const group=(transform,body)=>`<g transform="${transform}">${body}</g>`
const double=(body,width=300)=>body+group(`translate(${width} 0) scale(-1 1)`,body)
const opacity=(n,body)=>`<g opacity="${n}">${body}</g>`
const motion=(name,body)=>`<g data-rit="${name}">${body}</g>`
const light=(x,y,r,c)=>group(`translate(${x} ${y}) scale(${r/10})`,path('M0 -11Q1 -1 9 0Q1 1 0 11Q-1 1 -9 0Q-1 -1 0 -11Z',c,'none'))
const frame=(view,style,body,fit='xMidYMid meet')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" style="position:absolute;display:block;${style}" preserveAspectRatio="${fit}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
const full='inset:0;width:100%;height:100%'
const sides=(art)=>double(art,360)
const gem=(x,y,r,c)=>circle(x,y,r,c,ink,1.4)+circle(x-r*.28,y-r*.3,r*.27,bone)
function forehead(c){
  return path('M132 66Q150 43 168 66Q150 86 132 66Z',bone,ink,2.1)
    +motion('wink',circle(150,65,8,c,ink,1.5)+circle(150,65,4.5,ink)+circle(148,63,2,bone))
    +pen('M136 57L133 52M142 54L141 48M150 52V46M158 54L159 48M164 57L167 51',ink,2.2)
}
function costume(mask,c){
  // The middle sixteen percent on either side of the nose stays open.
  if(mask==='none')return ''
  const oracle=mask==='oracle',spectre=mask==='ghost'
  let cut=''
  if(oracle){
    cut=double(
       opacity(.38,path('M54 42Q81 102 143 83L147 98Q80 71 58 122L72 80Z',iris,ink,1.6))
       +pen('M150 88Q70 86 72 28Q55 51 79 78Q58 68 44 55Q53 88 81 91',gold,2.3)
       +pen('M145 89Q79 72 60 127L54 155M58 130L45 142L43 164',iris,1.9)
       +path('M68 78Q113 47 141 70Q110 62 68 78Z',gold,ink,1.3)
       +circle(75,91,13,'none',gold,2)+gem(75,91,7.7,iris)
       +gem(46,168,4,iris)+gem(56,158,4,gold)+light(74,43,8,bone)
       +pen('M84 107Q98 97 115 102',gold,1.8)
       +circle(81,118,2.7,bone)
       +opacity(.84,path('M75 129Q84 144 75 148Q65 144 75 129Z',gold,ink,1.6)))
      +path('M150 22L177 62L150 100L123 62Z',ink,gold,2.2)
      +path('M130 62L150 35L170 62L150 90Z',iris,'none')
      +forehead(c)+light(150,24,12,bone)+gem(150,106,3.8,gold)
  }else if(spectre){
    cut=double(
       opacity(.27,path('M145 46C122 31 65 74 59 93C50 121 81 144 42 192Q49 178 42 153Q22 114 45 84Q72 47 56 28Q92 56 81 67Q105 34 145 46Z',mint,'none'))
       +pen('M147 46Q121 17 86 51Q58 79 46 81C17 106 54 142 32 173M152 69Q126 57 84 87C64 100 71 125 60 141Q50 156 61 176',mint,2.6)
       +pen('M50 66Q62 52 58 34Q79 55 66 78C39 106 78 151 48 176Q32 189 47 216Q58 226 63 211',bone,1.5)
       +opacity(.75,path('M58 161C60 184 88 187 64 201C71 188 51 180 58 161Z',mint,'none'))
       +gem(77,87,5,iris)+circle(68,105,3,bone)
       +motion('dew',path('M81 143Q93 166 81 174Q70 168 81 143Z',mint,ink,1.5)+circle(84,163,2.4,bone))
       +light(42,121,8,bone))
      +opacity(.75,path('M130 50Q142 36 151 23Q168 49 180 55L151 87Z',ink,mint,2))
      +path('M158 39C124 43 137 82 160 67C148 69 141 46 158 39Z',bone,'none')
      +light(158,57,8,mint)
  }else{
    cut=double(
       opacity(.7,path('M136 74L78 65L33 25L51 71L30 66L63 98L54 118L95 86Z',fire,ink,2))
       +path('M130 68L72 59L50 37L64 75L44 71L71 91L84 76Z',gold,ink,1.7)
       +pen('M142 81L85 85L60 110L58 140M140 70L92 45L88 31',bone,1.8)
       +pen('M122 96L95 94L77 108M80 148L68 165L85 162L72 184',gold,2.2)
       +gem(78,78,5,c)+light(65,121,8,bone)+light(89,30,7,gold)
       +circle(67,154,2.7,bone)+circle(58,167,2,gold))
      +path('M150 12L158 49L182 32L168 57L196 62L168 72L178 91L158 80L150 108L141 79L121 92L131 72L104 61L130 55L118 30L143 48Z',gold,ink,2.6)
      +path('M150 33L157 58L177 62L155 69L150 88L145 68L123 62L144 57Z',fire,ink,1.5)
      +gem(150,63,7.8,c)+light(147,59,6,bone)
  }
  return frame('0 0 300 300',full,cut)
}
// A mesh iris and singing wave replace the paper moon on the wireframe stage.
function wireIris(c){
  const globe=circle(50,50,32,c,'#202020',2)
    +ellipse(50,50,15,32,'none','#202020',1.2)
    +ellipse(50,50,32,15,'none','#202020',1.2)
    +pen('M18 50H82M50 18V82','#202020',1.2)
  const eye=path('M9 50Q50 9 91 50Q50 91 9 50Z','#fff','#202020',2)
    +circle(50,50,15,c,'#202020')+circle(50,50,7,'#202020')+circle(53,46,2,'white')
  const waves=run(3,i=>motion('sing'+i,pen('M'+(38+i*12)+' 90v-'+[10,14,8][i],'#202020',3)))
  return frame('0 0 100 100','right:2%;bottom:11%;height:25%;aspect-ratio:1;overflow:visible',
    motion('hover',globe+motion('wink',eye)+waves))
}
function lunar(c,singing){
  if(document.documentElement.hasAttribute('data-wire'))return wireIris(c)
  // One iris, three separate mouths and a pair of tiny satellite moons.
  const rose='M-11 0Q-7 -7 0 -4Q6 -7 11 0Q8 8 0 7Q-8 8 -11 0Z'
  const mouths=run(3,i=>group(`translate(${[50,48,47][i]} ${[52,64,74][i]}) rotate(${[-8,3,8][i]}) scale(${[1,.88,.67][i]} ${singing?1:.52})`,
      motion('sing'+i,path(rose,i===1?c:fire,ink,1.4)
      +ellipse(0,0,7.5,singing?4:1.5,ink)
      +path('M-6 -1Q-2 -4 6 -1V0H-6Z',bone,'none')
      +(singing?ellipse(0,3,3.8,1.5,i===1?fire:c):''))))
  const moon=path('M73 7C32 -2 2 29 12 66Q19 89 50 93Q72 97 93 76C55 84 55 24 73 7Z',gold,ink,3)
    +path('M61 11Q22 22 22 48Q25 87 62 87Q21 87 15 57Q12 23 61 11Z',bone,'none')
    +path('M35 27Q49 13 66 14C51 39 60 75 79 83L49 82Q34 77 32 62Z',iris,'none')
    +circle(23,53,4,fire)+circle(26,62,2.8,fire)+circle(29,68,1.6,fire)
    +path('M26 39Q43 15 62 32Q48 51 26 39Z',bone,ink,2.2)
    +motion('wink',circle(43,35,8,c,ink,1.5)+circle(42,35,4.4,ink)+circle(39.8,32,2,bone))
    +pen('M28 33L25 29M33 28L31 23M39 25L38 19M46 24V19M53 24L55 20',ink,1.8)
    +mouths+light(74,23,6,bone)+light(15,81,5,c)
    +circle(65,92,3,c,ink,1)+circle(90,65,4,iris,ink,1.3)
  return frame('0 0 110 110','right:.6%;bottom:9%;width:auto;height:35%;aspect-ratio:1;overflow:visible',motion('hover',group('translate(7 5) rotate(-6 51 56)',moon)))
}
function voice(key,c){
  const song={
    recognition:run(3,i=>light(18+i*9,94+8*(i%2),i===1?12:6,c)),
    suspicion:path('M7 98Q23 77 40 98Q21 113 7 98Z',ink,c,1.6)+circle(22,97,6,c)+circle(20,98,3,ink),
    revolt:path('M26 71L7 104L24 99L16 122L42 84L23 90Z',c,ink,1.5),
    grief:run(3,i=>group(`translate(${13+i*10} ${94+i%2*11})`,path('M0 -15Q-8 2 0 4Q8 2 0 -15Z',c,ink,1))),
    wonder:ellipse(21,96,17,7,'none',c,1.4)+circle(21,96,8,ink,c,1.5)+light(22,95,7,bone)
  }
  return key==='silent'?'':motion('breath',sides(song[key]))
}
function border(mode,c,active,key,seed){
  const wire='M27 18H12V38M12 159V182H33'
  const radio=run(3,i=>pen(`M${6+i*8} ${65-i*8}Q${27+i*13} 100 ${6+i*8} ${135+i*8}`,c,2.1))
  const gate=opacity(.86,sides(pen(wire,ink,4)+pen(wire,bone,2)))
  const glints=run(5,i=>light(23+((seed+i*41)%34),30+((i*109+seed)%147),3+(i%3)*2,i%2?c:bone))
  let scene=''
  switch(mode){
    case 'act':
      if(active)scene=opacity(.8,sides(pen('M10 39L20 15H53M10 144L21 163',c,2)+light(18,21,9,bone)))
      break
    case 'vote':scene=opacity(.8,sides(gem(15,59,4,c)+pen('M15 67V76M15 118V135',bone,1)));break
    case 'reveal':scene=motion('glimmer',sides(glints));break
    case 'cinema':scene=opacity(.75,path('M0 0H360V11H0ZM0 189H360V200H0Z',ink,'none'))+gate+opacity(.46,run(19,i=>pen(`M${6+19*i} 5h6M${6+19*i} 195h6`,bone,2.4)))+circle(25,28,4,fire,ink,1);break
    case 'broadcast':scene=gate+circle(24,30,5,fire,ink,1.2)+opacity(.7,motion('wave',sides(radio)));break
    case 'interview':scene=gate+opacity(.78,sides(pen('M15 93V108M10 100H25',c,1.3)));break
    case 'choir':scene=motion('wave',sides(radio+glints));break
    case 'coup':scene=sides(opacity(.23,path('M0 0H109L36 28L47 47L13 78L0 155Z',fire,'none'))+pen('M0 96L39 45L24 49L57 15L40 19L70 0',fire,2.6)+pen('M0 156L37 118L8 169L44 148L8 200',gold,1.7));break
    case 'coronation':scene=sides(opacity(.69,run(6,i=>pen(`M${75+i*16} 0L0 ${20+i*14}`,i%2?gold:bone,1.2)))+motion('glimmer',glints)+pen('M7 143Q8 172 65 192M15 160L9 177M28 174L27 189M48 183L62 177',gold,2.2));break
  }
  const marks=scene+voice(key,c)
  const wash=active?'<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 46%,transparent 52%,'+c+'23 93%,'+c+'45)"></div>':''
  return wash+(marks?frame('0 0 360 200',full,marks,'none'):'')
}

export class Ritual{
  constructor(containerElement){
    this.el=containerElement
    Object.assign(this.el.style,{position:'absolute',inset:'0',zIndex:'1',pointerEvents:'none',overflow:'hidden'})
    this.el.setAttribute('aria-hidden','true')
    this.query=window.matchMedia('(prefers-reduced-motion: reduce)')
    this.fx=[]
    this.motion=()=>this.animate()
    this.query.addEventListener('change',this.motion)
  }
  set({mode='lobby',role='',avatar=0,active=false,mask='none',chant='silent',agent=false}={}){
    if(!this.el)return
    if(!names.includes(mode))mode='lobby'
    if(!['oracle','star','ghost'].includes(mask))mask='none'
    if(typeof chant!=='string'||!Object.hasOwn(chorus,chant))chant='silent'
    const seed=[...String(role)].reduce((n,a)=>(n*31+a.charCodeAt(0))%997,17)
    const col=accents[Number(avatar)]||gold
    const [tone,speed]=chorus[chant]
    const inkColor=chant==='silent'?col:tone
    const key=[mode,seed,col,!!active,mask,chant,!!agent].join('/')
    if(key===this.key)return
    this.key=key
    this.speed=speed
    this.seed=seed
    this.stop()
    const blank=(mode==='lobby'||mode==='choose')&&mask==='none'&&!agent&&!speed
    this.el.innerHTML=blank?'':border(mode,inkColor,!!active,chant,seed)+costume(mask,col)+(agent?lunar(inkColor,!!speed):'')
    this.animate()
  }
  animate(){
    this.stop()
    if(!this.el||this.query.matches||!this.el.animate)return
    const duration=this.speed||3700
    for(const el of this.el.querySelectorAll('[data-rit]')){
      const fx=el.dataset.rit
      el.style.transformBox='fill-box'
      el.style.transformOrigin='center'
      let ms=duration,offset=-this.seed/997*duration,frames
      if(fx==='wink'){
        frames=[{transform:'scaleY(1)',offset:0},{transform:'scaleY(1)',offset:.87},{transform:'scaleY(.09)',offset:.92},{transform:'scaleY(1)',offset:1}]
        ms=5200+this.seed
      }else if(fx==='hover'){
        frames={transform:['translateY(1px) rotate(-2deg)','translateY(-4px) rotate(3deg)','translateY(1px) rotate(-2deg)']}
        ms=this.speed?duration*1.6:4100
      }else if(fx.startsWith('sing')&&this.speed){
        const i=Number(fx.at(-1))
        frames={transform:['scale(.92,.25)','scale(1,1.14)','scale(1,.68)','scale(.96,1.02)','scale(.92,.25)']}
        offset-=i*ms*.18
      }else if(fx==='wave'||fx==='glimmer'){
        frames={opacity:[.25,.87,.25]}
        ms=fx==='glimmer'?3200:Math.max(1000,duration)
      }else if(fx==='breath'){
        frames={transform:['scale(.99,1)','scale(1.04,1)','scale(.99,1)'],opacity:[.66,.96,.66]}
      }else if(fx==='dew'){
        frames={transform:['translateY(-2px)','translateY(4px)','translateY(-2px)']}
        ms=3900
      }
      if(frames)this.fx.push(el.animate(frames,{duration:ms,iterations:Infinity,easing:'ease-in-out',delay:offset}))
    }
  }
  stop(){for(const a of this.fx)a.cancel();this.fx=[]}
  close(){
    this.stop()
    this.query.removeEventListener('change',this.motion)
    this.el?.replaceChildren()
    this.el=null
  }
}
