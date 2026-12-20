import {random} from './ant-trail.mjs?v=307e5605548a'

const tau=2*Math.PI
const black='#160f0a',light='#fff0c8'
const shells=['#944324','#542e26','#783312','#373d36','#6d3b24','#622520','#47383a','#9b5322']
function oval(g,x,y,a,b,paint,angle=0){
 g.beginPath();g.ellipse(x,y,a,b,angle,0,tau);g.fillStyle=paint;g.fill()
}
function line(g,x,y,u,v,c,w=1){
 g.beginPath();g.moveTo(x,y);g.lineTo(u,v)
 g.lineWidth=w;g.strokeStyle=c;g.stroke()
}
function cut(g,d,fill,stroke=black,w=.8){
 const path=new Path2D(d)
 if(fill){g.fillStyle=fill;g.fill(path)}
 if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke(path)}
 return path
}
// Pre-render the immobile stipple, striae, joints and cuticle at high resolution.
function stamp(radius,draw){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=radius*8
 const c=canvas.getContext('2d')
 c.setTransform(4,0,0,4,radius*4,radius*4)
 c.lineCap='round'
 draw(c)
 return g=>g.drawImage(canvas,-radius,-radius,radius*2,radius*2)
}
function chitin(g,rand,base,d,r){
 const grad=g.createRadialGradient(-r*.21,-r*.66,.6,-r*.19,-r*.29,r*1.27)
 grad.addColorStop(0,'#dfba87');grad.addColorStop(.11,base)
 grad.addColorStop(.51,'#2e1b12');grad.addColorStop(.77,'#110d0b')
 grad.addColorStop(1,base)
 const shape=cut(g,d,grad,black,1.2)
 g.save();g.clip(shape)
 for(let k=0;k<210;k++){
   const x=(rand()-.5)*r*2,y=(rand()-.5)*r*2
   line(g,x,y,x+rand()*2,y+rand()*.7,k%2?'#efddb53d':'#00000079',.2+rand()*.65)
 }
 g.restore()
}
function abdomen(g,rand,base,i){
 g.scale(1+(i%3-1)*.08,.96+(i%4-2)*.065)
 chitin(g,rand,base,'M35 -2 Q34 -22 12 -26C-9 -29 -31 -17 -38 0C-29 17 -9 28 10 26Q32 21 35 -2Z',34)
 // A flexible stack of overlapping abdominal plates.
 for(const [j,h] of [26,25,21,14].entries()){
   const x=18-j*14
   cut(g,`M${x} -${h} q-16 ${h} 0 ${2*h}`,null,black,2.25)
   cut(g,`M${x-1.5} -${h-1} q-16 ${h-1} 0 ${2*h-2}`,null,'#e3b678a3',.85)
   for(let y=1-h;y<h;y+=2){
     const u=x-8+8*(y/h)**2
     line(g,u,y,u-3,-.95+y,'#caaa776d',.45)
   }
 }
 for(const sign of [-1,1])for(let k=0;k<34;k++){
   const x=rand()*53-31,y=sign*(23-(x-3)**2/117)
   line(g,x,y,x-4-rand()*2,y+sign*(rand()*5+2),'#342216cf',.48)
 }
 cut(g,'M-21 -14Q-13 -20 -7 -20M-1 -21Q6 -23 10 -22M19 -20Q23 -19 25 -15',null,'#ffeac39e',1.25)
}
function thorax(g,rand,base,i){
 cut(g,'M-49 -2Q-48 -10 -44 -11Q-39 -11 -38 -3L-35 -3Q-31 -10 -24 -5L-14 0L-24 5Q-31 10 -35 3L-38 3Q-39 11 -44 11Q-48 10 -49 2Z',base)
 for(let j=0;j<2;j++){
   oval(g,-44+j*14,0,5,8,black)
   oval(g,-44+j*14,-5,2.5,1,'#d2b384')
 }
 for(const sign of [-1,1]){
   const tooth=7+3*(i%4)
   cut(g,`M-7 0L-${tooth+13} ${sign*(tooth+9)}L-18 0Z`,base)
 }
 chitin(g,rand,base,'M-25 0Q-26 -11 -14 -12L-5 -11Q7 -23 19 -14Q26 -9 28 0Q26 9 19 14Q7 23 -5 11L-14 12Q-26 11 -25 0Z',23)
 cut(g,'M-4 -10Q-3 -2 -4 10M-15 -12Q-10 0 -15 12',null,black,2)
 cut(g,'M-16 -9Q-9 -11 -7 -8M1 -14Q9 -16 15 -14M18 -13L22 -8',null,'#fff8debd',1)
}
function skull(g,rand,base,i){
 // Different jaw lengths and the flared head of a soldier distinguish cast members.
 const jaw=[24,16,31,21,13,24,19,12][i],skirt=[2,5,1,6,1,3,0,1][i]
 for(const sign of [-1,1]){
   g.save();g.scale(1,sign)
   chitin(g,rand,base,`M12 -14L16 -29Q${25+jaw} -31 ${30+jaw} 0L${21+jaw} -9l-2 4 -2 -10 -3 4 -3 -9L15 -13Z`,30)
   cut(g,`M24 -26Q${23+jaw} -24 ${28+jaw} -7`,null,'#bd895f',1)
   g.restore()
 }
 chitin(g,rand,base,`M-34 0Q-41 -${51+skirt} -15 -${37+skirt}Q9 -43 29 -27L35 0L29 27Q9 43 -15 ${37+skirt}Q-41 ${51+skirt} -34 0Z`,39)
 for(const sign of [-1,1]){
   g.save();g.scale(1,sign)
   oval(g,1,-36,10,6,'#0e0b09',.18)
   for(let j=0;j<3;j++)for(let k=0;k<7;k++){
     const x=-7+k*2.4+j%2
     oval(g,x,-40+j*2.4+x*.21,1,.87,j?'#6e5a3c':'#eedebe')
   }
   for(let j=0;j<22;j++){
     const x=rand()*32-28,y=-(34+skirt*.9+rand()*4)
     line(g,x,y,x-3,y-rand()*5,black,.47)
   }
   cut(g,'M12 -31Q30 -22 31 -10M-30 -29L-23 -36',null,'#eee2b6a6',1)
   g.restore()
 }
}
// Upper leg, tibia and jointed tarsus taper towards the terminal claws.
function segment(g,x,y,u,v,r,tint){
 line(g,x,y,u,v,black,r)
 line(g,x,y-.45,u,v-.45,tint,r*.58)
 if(r>2.4){
   line(g,x,y-r*.34,u,v-r*.32,'#e3d5b9b7',.67)
   oval(g,u,v,r*.62,r*.56,black)
   oval(g,u-.4,v-.7,r*.35,r*.19,tint)
 }
}
function feet(g,base,stride){
 for(const sign of [-1,1])for(let i=0;i<3;i++){
   // Three feet remain in stance as the other alternating tripod swings.
   const phase=stride+i*Math.PI+(sign<0?Math.PI:0)
   const forward=Math.sin(phase),lift=Math.max(0,Math.cos(phase))
   const x=[14,0,-16][i],y=sign*8
   const knee=[29,4,-36][i]+5*forward,ky=sign*([32,31,29][i]-5*lift)
   const heel=[61,0,-68][i]+11*forward,hy=sign*([46,54,47][i]-8*lift)
   const toe=heel+[13,5,-14][i]+3*forward,ty=hy+sign*9
   segment(g,x,y,knee,ky,5.8,base)
   segment(g,knee,ky,heel,hy,3.2,base)
   for(let j=1;j<6;j++){
     const t=j/6,px=knee+t*(heel-knee),py=ky+t*(hy-ky)
     line(g,px,py,px-2,py+sign*3.8,'#251a13',.55)
   }
   segment(g,heel,hy,toe,ty,1.9,base)
   for(let j=1;j<5;j++)oval(g,heel+(toe-heel)*j/5,hy+(ty-hy)*j/5,1.32,1.16,black)
   line(g,toe,ty,toe+3,ty+sign*2,black,1.2)
   line(g,toe,ty,toe-1,ty+sign*3,black,1.1)
 }
}
function feelers(g,base,stride,attention){
 for(const sign of [-1,1]){
   const t=stride*.27+sign*2
   const x=49+Math.sin(t)*5,y=sign*(47+4*Math.cos(t*.74))
   segment(g,18,sign*21,x,y,2.9,base)
   let u=x,v=y
   for(let i=0;i<10;i++){
     const angle=(.2*Math.cos(t*.4)+.3-.113*i-.55*attention)*sign
     const a=u+4.9*Math.cos(angle),b=v+4.9*Math.sin(angle)
     line(g,u,v,a,b,black,i>7?2.6:1.35)
     oval(g,a,b,i>7?1.7:1.1,i>7?1.7:1,base)
     u=a;v=b
   }
 }
}
export function antBody(index){
 const rand=random(29343+index*101),base=shells[index]
 const tail=stamp(52,g=>abdomen(g,rand,base,index))
 const mid=stamp(52,g=>thorax(g,rand,base,index))
 const head=stamp(69,g=>skull(g,rand,base,index))
 const canvas=document.createElement('canvas')
 canvas.className='formic';canvas.setAttribute('aria-hidden','true')
 canvas.width=canvas.height=634
 const g=canvas.getContext('2d')
 g.lineCap='round';g.lineJoin='round'
 function draw({angle,neck,back,stride,attention}){
   g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,634,634)
   g.setTransform(1.68,0,0,1.68,317,317)
   // Joints pivot independently so the abdomen follows around a bend.
   g.save();g.rotate(neck);g.translate(-53,0)
   const rotation=back-neck
   g.save();g.rotate(rotation)
   feet(g,base,stride)
   g.save();g.translate(-32,0);g.rotate(rotation);g.translate(-42,0);tail(g);g.restore()
   mid(g);g.restore();g.restore()
   g.rotate(angle)
   feelers(g,base,stride,attention)
   head(g)
 }
 return {canvas,draw}
}
