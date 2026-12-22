// Original studio portraits. The only animation data sent to a peer is a
// phrase's short amplitude envelope. Every client draws its own frames.
const cast=[
  // backdrop, complexion, shadow, hair, shirt, headphones
  ['#f6cfac','#ffc38e','#d97a58','#70323c','#146e69','#ffc04e'],
  ['#bcded4','#ac5d40','#783932','#322539','#f1b43e','#fa774e'],
  ['#dfcfea','#ffceb0','#df8469','#183f4a','#d85a44','#8cd3be'],
  ['#bfd9ee','#d88a5b','#9e4c3c','#542b26','#55466e','#ffb342']
]
const ink='#252234'
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')

export class SingerPortrait{
  constructor(el,canvas,index,own){
    canvas.width=400
    canvas.height=280
    this.ctx=canvas.getContext('2d')
    this.index=index
    this.el=el
    this.own=own
    this.el.style.setProperty('--back',cast[index][0])
  }
  update(face,time){
    if(this.face?.phrase!==face.phrase||this.face.levels!==face.levels)
      this.start=time-face.offset
    this.face=face
    this.el.classList.toggle('muted',face.muted)
  }
  mouthLevel(now,audioTime){
    const {levels,muted}=this.face
    const frame=Math.floor(((this.own?audioTime:now)-this.start)*.03)
    return muted?0:parseInt(levels[frame]||'0',16)
  }
  draw(now,audioTime){
    const {muted,sound}=this.face
    const level=this.mouthLevel(now,audioTime)
    const time=reduced?.matches||muted?0:now/1000
    // Idle portraits only blink and breathe. Skip identical frames.
    const tick=Math.floor(time*(level?30:10))
    if(this.level===level&&this.tick===tick&&this.sound===sound)return
    this.sound=sound
    if(!!level!==!!this.level)this.el.classList.toggle('singing',!!level)
    this.tick=tick
    this.level=level
    paint(this.ctx,this.index,time,sound,level/15)
  }
}

function paint(c,i,time,sound,opening){
  const [,skin,shade,hair,shirt,accent]=cast[i]
  const t=time+i*1.73
  const blink=(time+.71*i+.4)%(3.9+i*.31)<.16
  const lift=opening*6
  function oval(x,y,w,h,color){
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,Math.PI*2)
    c.fill()
  }
  function shape(color,path){
    c.fillStyle=color
    c.fill(new Path2D(path))
  }
  function line(color,width,path){
    c.strokeStyle=color
    c.lineWidth=width
    c.lineCap='round'
    c.stroke(new Path2D(path))
  }
  c.clearRect(0,0,400,280)
  c.save()
  c.translate(200,144)
  // Shoulders, collar and neck sit behind the moving head.
  shape(shirt,'M-135 150Q-119 80 -40 77L40 77Q119 80 135 150Z')
  if(i===0||i===3){
    line(accent,9,'M-116 119H116M-106 138H106')
    shape(shirt,'M-64 85L-122 106L-144 150H-80ZM64 85L122 106L144 150H80Z')
  }
  oval(0,87,48,25,ink)
  oval(0,83,46,22,accent)
  shape(shade,'M-31 47H31V85Q4 110 -31 85Z')
  c.translate(2*Math.sin(t),2.4*Math.sin(2*t)-lift)
  c.rotate(.048*Math.sin(t*1.7)+.024*Math.cos(i*3))
  if(i===0){
    oval(0,-10,91,98,hair)
    for(const x of [-1,1])oval(x*72,-77,37,36,hair)
  }else if(i===1){
    for(let k=0;k<11;k++){
      const angle=Math.PI*k/10
      oval(Math.cos(angle)*82,4-Math.sin(angle)*83,35,36,hair)
    }
  }else if(i===2){
    shape(hair,'M-89 72Q-124 -122 -8 -116Q100 -119 97 66Q93 84 62 82L-78 81Z')
  }else{
    oval(0,-19,88,87,hair)
    shape(hair,'M-78 -40Q-103 -106 -49 -99Q-38 -132 -4 -110Q47 -131 60 -81L10 -53Z')
  }
  // Padded headphones and the cable.
  line(ink,13,'M-97 -6C-98 -161 98 -161 97 -6')
  line(accent,5,'M-97 -16C-95 -163 95 -163 97 -16')
  line(ink,4,'M92 26C85 91 55 94 70 161')
  for(const x of [-1,1]){
    oval(x*94,6,25,39,ink)
    oval(x*99,5,17,30,accent)
    oval(x*106,4,5,15,'#fff8cd')
  }
  c.scale([1,.96,1,.97][i],1)
  const width=[82,79,79,86][i]
  oval(0,0,width,86+lift,skin)
  if(i===0){
    shape(hair,'M-85 9Q-100 -97 -3 -99Q88 -105 84 9Q78 -45 31 -65Q5 -27 -68 -37L-82 10Z')
    line('#b65549',6,'M-61 -54Q-31 -50 -8 -67')
  }else if(i===1){
    for(let k=-2;k<=2;k++)oval(k*30,-72+k*k*5,24,20,hair)
  }else if(i===2){
    shape(hair,'M-82 -35L-67 -93L52 -90L79 -34H30L21 -61L19 -34Z')
    line('#5f9297',5,'M-56 -60L-53 -49M-43 -61L-42 -51')
  }else{
    shape(hair,'M-80 -9Q-98 -84 -52 -85Q-15 -87 42 -99Q21 -50 -30 -57L-62 -50Z')
    line('#a55439',5,'M-64 -75Q-45 -70 -18 -78')
  }
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    oval(55,22,15,8,shade)
    if(i===1||i===3){
      oval(34,1,27,26,ink)
      oval(34,1,22,21,'#fff1d6')
      line(ink,5,'M0 -1L12 -1M59 -2L79 -9')
    }
    c.translate(34,0)
    if(blink||opening>.83)line(ink,5,'M-10 3Q-1 -7 10 3')
    else{
      oval(-2,1,7,11,ink)
      oval(-4,-3,2.4,3,'white')
    }
    c.translate(0,-lift)
    line(hair,6,i===1||i===3?'M-12 -30Q-3 -38 10 -32':'M-11 -19Q-3 -27 12 -20')
    c.restore()
  }
  line(shade,5,'M0 4L-5 17Q-4 20 4 19')
  if(!opening)line(ink,5,'M-17 39Q0 50 17 39')
  else{
    const round=sound==='Ooh'||sound==='Huff'
    const h=4+opening*(sound==='Hum'?11:sound==='Scream'?25:21)
    const w=(round?10:17)+opening*(round?6:12)
    c.translate(0,39+h*.32)
    oval(0,0,w+3,h+3,shade)
    oval(0,0,w,h,'#4d1d2d')
    c.clip()
    oval(0,h*.97,w*.8,h*.58,'#ff7e80')
    if(!round)oval(0,-h,w*.9,5,'#fff7db')
  }
  c.restore()
}
