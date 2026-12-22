// Square cutouts in clockwise order, with an open strip between banks.
// One local camera has a mirror partner until the first guest arrives.
export function stageLayout(players,portrait=false){
 const n=Math.max(2,players)
 const narrow=portrait&&n>4
 const columns=narrow?2:Math.max(2,Math.ceil(n/2))
 const rows=narrow?Math.ceil(n/2):n>2?2:1
 const gap=columns===2?.2:.08
 const width=columns+(columns-1)*gap,height=rows+(rows-1)*.1
 const frames=[]
 function add(x,y){
   frames.push({x,y,right:x+.5>width/2+1e-6,
     project:([u,v])=>[x+u,y+v],
     inverse:([u,v])=>[u-x,v-y]})
 }
 if(narrow){
   // Center the shorter bank without changing the clockwise slot order.
   const left=n-rows
   const offset=(rows-left)/2
   add(0,offset*1.1)
   for(let i=0;i<rows;i++)add(1+gap,1.1*i)
   for(let i=left-1;i>0;i--)add(0,(i+offset)*1.1)
 }else{
   for(let i=0;i<columns;i++)add(i*(1+gap),0)
   const lower=n-columns
   for(let i=lower-1;i>=0;i--)add((i+(columns-lower)/2)*(1+gap),1.1)
 }
 return {width,height,frames}
}
