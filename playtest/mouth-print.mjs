// Convert light to population, not a translucent image painted over the game.
// Five tones from dark to light. Transparent space belongs to the old grid.
export const open=5
const inks=[0,2,1,4,3]
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))

export class Printer{
  constructor(size){
    this.size=size
    this.y=new Uint8Array(size*size)
    this.cells=new Uint8Array(size*size)
    this.hist=new Uint32Array(256)
    this.integral=new Uint32Array((size+1)**2)
    this.low=this.high=null
  }
  read(rgba,matte=null){
    const {size:n,y,hist,integral,cells}=this
    hist.fill(0)
    let count=0
    const stride=n+1
    for(let j=0;j<n;j++){
      let sum=0
      for(let x=0;x<n;x++){
        const i=j*n+x,k=i*4
        const l=y[i]=(54*rgba[k]+183*rgba[k+1]+19*rgba[k+2])>>8
        if((matte||rgba)[k+3]>=120){hist[l]++;count++}
        sum+=l
        integral[(j+1)*stride+x+1]=integral[j*stride+x+1]+sum
      }
    }
    if(!count)return cells.fill(open)
    // Follow changes in lighting gradually to avoid pumping on a blink.
    let dark=0,bright=255,t=0
    while(t+hist[dark]<count*.045)t+=hist[dark++]
    t=0
    while(t+hist[bright]<count*.055)t+=hist[bright--]
    const span=Math.max(34,bright-dark),mid=(dark+bright)/2
    this.low=(this.low??mid-span/2)*.88+(mid-span/2)*.12
    this.high=(this.high??mid+span/2)*.88+(mid+span/2)*.12
    const scale=1/(this.high-this.low)
    for(let j=0;j<n;j++){
      const top=Math.max(0,j-4),bottom=Math.min(n,j+5)
      for(let x=0;x<n;x++){
        const i=j*n+x
        if((matte||rgba)[i*4+3]<120){cells[i]=open;continue}
        const left=Math.max(0,x-4),right=Math.min(n,x+5)
        const local=(integral[bottom*stride+right]-integral[bottom*stride+left]-
          integral[top*stride+right]+integral[top*stride+left])/((bottom-top)*(right-left))
        // Boost fine features in a face while keeping broad areas of flat ink.
        const v=(y[i]+(y[i]-local)*.84-this.low)*scale
        cells[i]=v<.12?0:v<.36?1:v<.58?2:v<.79?3:4
      }
    }
    return cells
  }
}

export class VideoField{
  constructor(size){
    this.size=size
    this.last=new Uint8Array(size*size).fill(open)
    this.paint=new Uint8Array(size*size)
    this.echo=new Uint8Array(size*size)
    this.reset()
  }
  reset(){
    this.fresh=true
    this.paint.fill(0)
    this.echo.fill(0)
    this.last.fill(open)
    this.age=0
  }
  // A moving edge plants a band of the selected species. After it passes
  // the local food chain decides which cells are left.
  press(frame,field,resting,mode,brush,shift=0){
    if(!frame)return
    const {size:n,last,paint,echo}=this
    const stamp=mode==='feast'
    const first=this.fresh
    for(let i=0;i<frame.length;i++){
      const index=frame[i],was=last[i]
      if(paint[i]){paint[i]--;last[i]=index;continue}
      if(mode==='echo'&&!first){
        if(was!==index&&(index===open||was===open||Math.abs(was-index)>=2))echo[i]=5
        if(echo[i]){
          const e=echo[i]--
          field[i]=e===5?brush:e>2?(brush+1)%5:(brush+3)%5
          resting[i]=2
        }
      }else if(index!==open&&(!stamp||first)){
        // Leave a few mobile cells inside the print. Attackers can enter
        // from outside and cut into the sitter's outline between impressions.
        const x=i%n,y=(i/n)|0
        if(first||index!==was||(x+y*3+this.age*2)%5<3){
          field[i]=inks[(index+shift)%5]
          resting[i]=0
        }
      }
      last[i]=index
    }
    this.fresh=false
    this.age++
  }
}
