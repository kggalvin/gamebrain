// Original jacket prints. The catalogue never needs to boot a game or run its camera.
const black='#171613', ivory='#fff7de', pink='#ff459e', red='#ff3f22', gold='#ffc538'
const green='#164937', acid='#dbfb3e', blue='#203ee0', violet='#cbb7fc', tau=2*Math.PI

export function stylePlate(canvas,index){
  canvas.width=800; canvas.height=480
  const g=canvas.getContext('2d')
  g.scale(canvas.width/500,canvas.height/300)
  function shape(p,fill,stroke,w=1){
    if(typeof p==='string')p=new Path2D(p)
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke(p)}
    return p
  }
  function oval(x,y,rx,c,s,w,ry=rx){
    const p=new Path2D()
    p.ellipse(x,y,rx,ry,0,0,tau)
    return shape(p,c,s,w)
  }
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function line(x,y,a,b,c=black,w=1){
    const p=new Path2D();p.moveTo(x,y);p.lineTo(a,b);shape(p,null,c,w)
  }
  function at(x,y,rotation,scale,draw){
    g.save();g.translate(x,y);g.rotate(rotation);g.scale(scale,scale)
    draw()
    g.restore()
  }
  function inside(p,draw){g.save();g.clip(p);draw();g.restore()}
  function rays(x,y,r,n,c,twist=0){
    at(x,y,0,1,()=>{
      for(let i=0;i<n;i++){
        const p=new Path2D()
        p.moveTo(0,0);p.lineTo(r,twist);p.lineTo(r,twist+Math.PI*r/n)
        shape(p,c)
        g.rotate(tau/n)
      }
    })
  }
  function cross(x,y,r,c){
    oval(x,y,r,null,c,1.6)
    line(x-r-10,y,x+r+10,y,c,1.6);line(x,y-r-10,x,y+r+10,c,1.6)
  }
  function eye(dye){
    const mask=shape('M-102 3 Q-8 -92 101 0 Q5 84 -102 3Z',ivory,black,3)
    inside(mask,()=>{
      oval(0,-4,44,dye,black,3)
      for(let j=0;j<100;j++){
        const a=j*tau/100,x=Math.sin(a),y=Math.cos(a)
        const r=25+6*Math.sin(j*8.7)
        line(x*r,y*r-4,42*x,42*y-4,j%2?black:ivory,j%5?1:2)
      }
      oval(0,-4,25,black)
      oval(-10,-13,7,ivory)
    })
    for(let k=0;k<9;k++)shape('M-102 3 Q-14 '+(-87-k*4)+' 101 0',null,black,1.3)
    for(let j=-12;j<13;j++){
      const x=j*7.5,y=-46+x*x*.0045
      line(x,y,x*1.12,y-14+6*Math.cos(j*.42),black,2)
    }
  }
  function lips(color){
    const p=shape('M-104 0 Q-34 -69 0 -44 Q31 -68 104 0 C34 87 -30 85 -104 0Z',color,black,3)
    inside(p,()=>{
      for(let j=-24;j<25;j++){
        const x=j*4.5
        shape('M'+x+' -58 q'+(-x*.39)+' 37 0 123',null,black,j%4?1:2)
      }
    })
    const mouth=shape('M-94 0 Q-9 -58 94 0 Q0 81 -94 0Z',black)
    inside(mouth,()=>{
      oval(14,40,45,pink,null,0,18)
      for(let i=-4;i<4;i++){
        const y=i*i*.62-14
        shape('M'+(i*17)+' '+(y-23)+'h17v20q-4 8 -17 1Z',ivory,black,1.3)
      }
    })
  }
  function profile(fill){
    return shape('M-149 191 Q-121 166 -66 136 L-55 81 C-149 -27 -76 -127 3 -121 Q81 -117 68 -27 L95 20 Q94 26 71 27 L75 42 L61 47 L72 54 Q70 60 66 63 C75 98 54 101 15 96 L19 134 L78 185Z',fill)
  }
  switch(index){
    case 0: // Torn strips, separate plates for each feature.
      rect(0,0,500,300,pink)
      rays(251,154,446,40,black,134)
      shape('M89 -7H366L407 62L381 84L407 94L379 189L365 176L344 312H139L132 261L122 243L107 183L116 166L76 110L87 93Z',ivory)
      for(let i=0;i<30;i++)for(let j=0;j<32;j++){
        const x=250+Math.sin(i*.112)*120,y=2+j*10
        oval(x,y,Math.max(.1,(2.1+1.3*Math.cos(j*.5-i*.3))*(1-i/50)),black)
      }
      at(179,95,-.15,.97,()=>{
        rect(-118,-54,235,107,pink);eye(blue)
      })
      at(327,79,.1,.81,()=>{
        rect(-116,-64,235,121,black);eye(acid)
      })
      shape('M233 77L271 85L255 174L302 172L279 195L196 188Z',black)
      shape('M233 77L263 81L238 161L204 173Z',ivory)
      at(238,236,.13,.97,()=>lips(red))
      break
    case 1:
      rect(0,0,500,300,'#ffad92')
      for(const s of [-1,1])at(250+s*121,150,.43*s,1,()=>{
        for(let i=0;i<23;i++)oval(0,0,246-i*7.2,null,'#92202b',2,253-i*8)
        oval(0,0,99,black)
        at(0,0,0,1.27,()=>lips('#ff3528'))
      })
      break
    case 2:
      rect(0,0,500,300,acid)
      rays(250,42,490,35,black)
      rect(0,195,500,110,black)
      at(250,103,0,1.82,()=>eye(acid))
      line(250,171,250,261,ivory,2)
      oval(250,231,35,red)
      oval(238,220,9,ivory)
      break
    case 3:
      rect(0,0,500,300,violet)
      for(let j=0;j<25;j++)oval(250,265,64+13*j,null,'#8068ba',1.2)
      for(let i=-1;i<=1;i++)at(249+135*i,174+24*i*i,i*.31,.88,()=>{
        if(i===1)g.scale(-1,1)
        const c=[blue,black,ivory][i+1],d=i===1?black:ivory
        const palm=shape('M-53 187 L-42 64 Q-96 -26 -98 -57 Q-96 -71 -81 -63 L-48 -25 L-70 -131 Q-65 -150 -52 -139 L-25 -47 L-32 -155 Q-22 -172 -11 -157 L-1 -51 L10 -141 Q19 -158 29 -143 L26 -46 L48 -101 Q61 -110 66 -99 L50 -15 Q49 34 26 68 L41 191Z',c,d,2)
        inside(palm,()=>{
          for(let k=0;k<16;k++)shape('M'+(-49+k*4)+' 186 q-9 -140 53 -210',null,d,1)
          for(let k=0;k<18;k++)shape('M-67 '+(-38+k*4)+' q48 -28 119 33',null,d,1)
        })
        oval(-9,15,31,c,d,1.7)
        oval(-9,15,20,red)
      })
      break
    case 4:
      rect(0,0,500,300,'#87baff')
      for(let i=-4;i<40;i++)line(i*18,320,i*18+115,-10,ivory,1.2)
      cross(390,52,32,black)
      oval(390,52,27,red)
      for(const [x,y,a,b] of [[104,46,198,138],[198,138,273,157],[273,157,343,92],[343,92,386,60],[275,150,195,204],[195,204,75,246],[75,246,-7,166],[195,204,306,230],[306,230,346,328]]){
        line(x,y,a,b,black,28)
        for(let i=-3;i<=3;i++){
          const angle=Math.atan2(b-y,a-x),dx=-i*3*Math.sin(angle),dy=i*3*Math.cos(angle)
          line(x+dx,y+dy,a+dx,b+dy,ivory,1)
        }
        oval(x,y,22,black);oval(x,y,11,ivory);oval(x,y,6,red)
      }
      oval(242,75,50,ivory,black,3)
      at(243,76,-.18,.46,()=>eye(red))
      break
    case 5:
      rect(0,0,500,300,blue)
      // Decreasing rings of tiles twist into the crossing.
      for(let j=0;j<27;j++){
        const radius=395*Math.pow(.875,j)
        at(236+39*Math.sin(j*.15),150+38*Math.sin(j*.29),j*.086,1,()=>{
          oval(0,0,radius,j%2?black:ivory)
          rays(0,0,radius,14,j%2?ivory:blue)
        })
      }
      at(340,91,0,1,()=>{
        oval(0,0,50,acid,black,2)
        for(let j=0;j<9;j++)shape('M-48 '+(-11+j*2.6)+' Q-8 '+(56-j*4.2)+' 48 '+(11-j*2.6),null,black,1.6)
      })
      break
    case 6:
      rect(0,0,500,300,ivory)
      for(let i=0;i<2;i++)at(164+i*172,150,0,1,()=>{
        for(let j=0;j<42;j++)oval(0,0,11+j*9,null,black,3.8)
      })
      rect(80,0,123,300,black);rect(298,0,123,300,ivory)
      for(let j=0;j<2;j++)at(142+218*j,150,0,.98,()=>{
        oval(0,0,97,red)
        at(0,0,-Math.PI/2,.94,()=>eye(j?red:blue))
      })
      break
    case 7:
      rect(0,0,500,300,'#ff5124')
      for(let i=0;i<5;i++)at(47+102*i,150,0,1,()=>{
        const ink=i===3?ivory:black
        for(let n=0;n<67;n++){
          const x=n*1.44-48
          const a=1-Math.abs(x/49)
          const h=10+(i===3?0:(40+70*Math.sin(i*2+.6)**2)*a**1.5*(1+.34*Math.sin(n*.79)))
          line(x,-h,x,h,ink,1.2)
        }
        if(i===3){
          line(0,-159,0,167,ivory,2)
          oval(0,0,41,ivory);oval(0,0,22,black)
        }else oval(0,0,5,ivory)
      })
      break
    case 8: // Intaglio pair. A single change of seal.
      rect(0,0,500,300,'#bddeb6')
      for(let i=0;i<56;i++){
        const y=8+i*5.3
        shape('M0 '+y+'q30 -27 60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0',null,green,.7)
      }
      for(const s of [-1,1])at(250+118*s,150,0,1,()=>{
        g.scale(-s,1)
        for(let i=0;i<42;i++)at(0,0,i*Math.PI/42,1,()=>oval(0,0,115,null,green,1,51))
        oval(0,0,95,ivory,green,3,136)
        const seal=oval(0,0,88,green,green,1,129)
        inside(seal,()=>{
          at(4,-1,0,.86,()=>{
            const face=profile('#d0e7b7')
            inside(face,()=>{
              for(let i=-20;i<26;i++){
                const x=i*5
                shape('M'+(x-65)+' -150 q153 21 72 215 Q'+(x-15)+' 96 '+(x+62)+' 200',null,green,Math.max(.8,2-i*.11))
              }
            })
            at(31,-25,-.1,.35,()=>eye(green))
          })
        })
        oval(-68,-79,29,gold,green,2)
        if(s>0)for(const x of [-76,-60])oval(x,-79,6,green)
        else oval(-68,-79,6,green)
      })
      break
    case 9: {
      rect(0,0,500,300,'#191331')
      const knot=new Path2D()
      for(let i=0;i<=480;i++){
        const a=tau*i/480
        knot.lineTo(180*Math.sin(a*2),97*Math.cos(a*3+.42))
      }
      at(250,150,0,1,()=>{
        for(let j=-14;j<=14;j++)at(j*1.4,0,j*.014,1,()=>shape(knot,null,j===0?pink:violet,j===0?4:1.5))
      })
      at(360,141,.58,1,()=>{
        rect(-25,-180,50,98,black);rect(-15,-180,6,98,ivory)
        shape('M-24 -83L-32 -36L0 25L33 -36L22 -83Z',gold,black,2)
        oval(0,-28,8,black);line(0,-27,0,24,black,3)
        for(let i=0;i<6;i++)line(-24+i,-40,-17+i,-75,black,1)
      })
      break
    }
    case 10:
      rect(0,0,500,300,ivory)
      for(const s of [-1,1])at(248+46*s,147,0,1.22,()=>{
        g.scale(-s,1);g.globalCompositeOperation='multiply'
        const face=profile(s<0?'#ff4838':'#2d86fa')
        inside(face,()=>{
          for(let i=-40;i<=40;i++)line(i*4-17,-130,i*4+19,145,ivory,1)
        })
        g.globalCompositeOperation='source-over'
        at(16,-28,0,.32,()=>eye(s>0?red:blue))
      })
      for(let x of [35,465])for(let y of [35,265])cross(x,y,19,black)
      break
    case 11:
      rect(0,0,500,300,'#62152c')
      for(let i=-10;i<11;i++)at(250,330,.122*i,1,()=>{
        shape('M-26 -500L6 25L27 -500Z',i%2?'#bb2444':black)
        line(-17,-410,0,15,gold,1)
      })
      for(let s of [-1,1])at(250+93*s,140+15*s,s*.29,1,()=>{
        const mask=shape('M-96 -99Q-37 -127 6 -105Q44 -122 99 -103Q98 92 0 122Q-91 95 -96 -99Z',s>0?ivory:gold,black,4)
        inside(mask,()=>{
          for(let j=-20;j<24;j++)shape('M'+(j*5)+' -135q'+(4*j)+' 116 '+(-4*j)+' 278',null,black,Math.abs(j/12))
          for(let d of [-1,1])at(44*d,-22,-s*.34*d,.39,()=>eye(s>0?pink:blue))
          shape('M-3 -40L25 20L-24 20L2 14Z',black)
          at(0,63,0,.2,()=>{
            g.scale(1,-s)
            shape('M-225 -60 Q0 68 225 -60 Q14 270 -225 -60Z',black)
          })
        })
      })
      break
  }
}
