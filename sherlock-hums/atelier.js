import {sets} from './scenes.mjs?v=307e5605548a'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const path=(d,f='#171712',s='#191614')=>`<path d="${d}" fill="${f}" stroke="${s}"/>`
const lines=d=>path(d,'none')
const pearl=(x,y,r=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fffceb"/>`
const hair=repeat(20,i=>`<path d="M${27+i%5} 37Q${23-i*.2} ${i-18} 54 -2T72 35" stroke-width=".4" fill="none" stroke="${i%3?'#171311':'#ad7657'}"/>`)
const peak=(hue,stamp)=>path('M28 6L20 -6Q53 -24 80 -4L72 7Z',hue)+path('M27 3H73Q67 15 29 9Z')+path('M28 3H72V0H28Z','#b78536')+stamp
const plume=repeat(11,i=>path(`M37 1Q${-4+i*2} -34 ${7+i*3} ${i-15}Q22 -26 37 1`,i%2?'#dbbb7f':'#121c28'))
const curls=repeat(19,i=>`<g transform="rotate(${i*12-108} 50 22)">${path('M45 0q-4 -13 7 -10q9 4 0 14Z','#352118')+lines('M48 -5q8 -4 2 5')}</g>`)
const wool=path('M26 6Q32 -25 66 -12L75 6Z','#373831')+path('M25 -1Q45 -4 75 0V10Q44 5 25 10Z','#e2e0c6')+repeat(22,i=>lines(`M${26+2.2*i} .3v6`))
const hats={
 pearl:hair+repeat(14,i=>pearl(29+i*3,6-10*Math.sin(Math.PI*i/13),1.8)),
 plume:plume+path('M20 -7Q36 -14 64 -9L88 2 63 6 14 2Z','#45162a'),
 rail:peak('#2c3039',pearl(50,-4,3)),navy:peak('#fffceb',pearl(50,-5,3)),
 cloche:path('M23 11Q30 -28 60 -13Q81 -7 77 26L64 7Z','#702413')+path('M14 9L80 3 86 7 12 18Z','#b56d30'),
 bowler:path('M24 4Q22 -19 48 -21Q73 -22 76 5L88 4Q68 15 12 6Z'),
 fedora:path('M21 2L26 -17 42 -14 70 -18 79 6 96 10 3 7Z','#433d37')+path('M22 -5L77 -2 79 6 21 2Z'),
 wool,oilskin:path('M13 12Q23 -10 39 -8Q68 -15 95 20L73 13Q74 34 83 49L71 40 67 11 32 6 25 33Z','#cf8f20'),
 orbit:repeat(4,i=>`<ellipse cx="49" cy="8" rx="${31+i*4}" ry="7" fill="none" transform="rotate(${i*15-20} 49 8)"/>`)+pearl(19,-4,4),
 velvet:hair+path('M46 0Q61 -29 87 -8Q85 16 60 3Z'),
 plumage:curls+plume+path('M11 -5Q25 -16 71 -12L95 -2 88 2 7 1Z','#301c30')+repeat(15,i=>pearl(23+i*4,-4-Math.sin(i)*2,1.55)),
 cravat:hair+path('M28 5 Q26 -8 62 -8Q71 -7 80 12L58 0 31 14Z'),
 root:repeat(21,i=>path(`M${25+i*2} 5q${i-6} -17 ${2*i-21} ${-11-i%5*4}l${9-i} 10L52 0Z`,i%2?'#544838':'#17120f')),
 thorns:curls+repeat(12,i=>path(`M${21+i*5} 3l${i-6} ${-12-i%3*6} 4 14Z`)),
 bun:pearl(50,-16,10)+curls,
 cap:path('M17 -3Q38 -25 79 4L72 11 27 5 10 4Z','#534032')+lines('M26 -6L51 4 66 -3M19 1L75 6'),
 lens:hair+path('M39 0V-14H66L61 1Z','#e7d9bc')+pearl(52,-6,6)+pearl(52,-6,2),
 bob:path('M21 46Q8 -17 45 -12T79 48L67 42 66 5 30 12 32 49Z')+repeat(14,i=>path(`M${22+i*.45} 4l1 34`,'none','#c2a28d')),
 storm:hair+path('M21 13Q30 -18 66 -16L80 9 68 14 64 3 25 19Z','#204593'),
 sun:repeat(30,i=>`<g transform="rotate(${i*8-116} 50 26)">${path('M47 1L48 -24 53 0Z',i%2?'#ea862d':'#fad761')}</g>`)+curls
}
function clothing(k){
 const high=['pearl','plume','thorns','root','sun'].includes(k)
 const cape=path('M1 104Q6 78 29 76L31 67 50 81 69 67 72 75Q98 78 100 104Z',k==='storm'||k==='bob'?'#123692':k==='oilskin'?'#b07112':'#1e1b19')
 if(high)return cape+repeat(46,i=>{
   const a=i*Math.PI/46,wide=k==='sun'?52:k==='root'?27:44
   return path(`M50 68L${50+wide*Math.cos(a)} ${68+23*Math.sin(a)}l-3 ${i%2?1:3}Z`,k==='thorns'||k==='root'?'#443f34':i%3?'#fff8e4':'#ae9268')
 })
 if(['wool','oilskin','storm'].includes(k))return cape+path('M19 67L50 77 81 65 74 90 30 95Z','#615446')+repeat(26,i=>path(`M${22+i*2.2} ${70+9*Math.sin(i*.13)}l2 12`,'none','#e5dccb'))
 if(k==='plumage')return cape+repeat(5,j=>repeat(16,i=>pearl(26+i*3,70+j*3+12*Math.sin(i/5),1.6)))
 return cape+path('M31 66L46 74 50 95 54 75 69 66 64 81 51 99 35 81Z','#fffbea')+path('M19 78L28 69 48 100 23 85 33 82ZM81 78L72 69 52 100 77 85 67 82Z','#4b4742')+path(k==='cravat'?'M36 72L63 73 42 93 60 96 56 73Z':'M42 75L58 75 53 83 54 98 47 98 48 82Z',k==='bob'?'#b32113':'#21171d')
}
export function undress(a){
 a.el.querySelector('.wardrobe')?.remove()
 a.el.style.removeProperty('--roll')
 delete a.el.dataset.costume
 a.adjust=null
}
export function dress(a,k,shift){
 if(a.el.dataset.costume!==k){
   undress(a)
   const coat=document.createElement('div');coat.className='wardrobe'
   coat.innerHTML=`<svg viewBox="0 0 100 100" stroke="#15120f" stroke-width=".43" stroke-linejoin="round"><g transform="translate(0 7)">${hats[k]||''}</g>${clothing(k)}</svg>`
   a.el.append(coat);a.el.dataset.costume=k
 }
 const coat=a.el.querySelector('.wardrobe')
 a.adjust=()=>{
   const h=a.head,scale=h?Math.min(1.35,Math.max(.45,h.width/.41)):1
   coat.style.transformOrigin='50% 37%'
   coat.style.transform='rotate('+((h?.roll||0)*(a.el.classList.contains('self')?-1:1))+'rad)'
   const x=h?(a.el.classList.contains('self')?1-h.x:h.x):.5
   coat.style.width=100*scale+'%'
   coat.style.left=100*(x-scale*.5)+'%'
   coat.style.top=100*((h?.y??.08)-.07*scale)+'%'
   shift?.()
 }
 a.adjust()
}
export const photo=set=>'url("./'+sets[set].photo+'.jpg")'
// Fixed frames and optical mattes from the same press as the costumes.
export function scenery(set){
 const ink='#1c1813',c='#fbefda'
 const windows=repeat(4,i=>path(`M${i*100+50} 420l-22 214h50l-12 -214Z`,ink))
 const rig=repeat(14,i=>path(`M${i*18+110} 0L${i*21-140} 620`,'none',c))
 const disk=(x,y,r)=>repeat(9,i=>`<circle cx="${x}" cy="${y}" r="${r+i*3}" fill="none" stroke="${i%2?ink:c}" stroke-width="1.8"/>`)
 const band=(text,x,y,sz)=>`<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-weight="900" letter-spacing="-2" font-size="${sz}" stroke="none" fill="${c}">${text}</text>`
 const frames={
   verona:path('M0 410H494V441H0ZM0 596H406V640H0Z',ink)+windows,
   train:path('M0 42L1000 130V0H0Z M568 0L533 640H597L601 0Z',ink)+band('III',848,84,74),
   lighthouse:rig+path('M0 579L1000 546 1000 557 0 591Z',c),
   observatory:disk(300,298,212)+disk(780,205,148),
   salon:path('M540 0H590V640H540ZM933 0H970V640H933ZM560 456H1000V478H560ZM552 134H975V144H552Z','#403122'),
   heath:repeat(17,i=>path(`M${i*60} 650l${i*4-31} -${85+i%5*21} 58 170Z`,ink)),
   window:path('M548 0H1000V174H548ZM550 453H1000V640H550ZM551 0H574V640H551ZM905 0H1000V640H905Z','#1c322e')+band('II',732,145,80)+band('BILLETS',653,530,46),
   shop:repeat(8,i=>path(`M${i*125} 0h125v75q-62 100 -125 0Z`,i%2?'#913224':c)),
   ship:rig+path('M0 640L1000 502V518L0 655Z M334 0L468 640H502L370 0Z',ink),
   customs:path('M0 551H1000V640H0ZM691 0H712V640H691ZM712 419H1000V444H712Z','#872411')+band('DOUANE',427,608,48),
   news:path('M0 518H1000V640H0Z','#143493')+path('M0 521H248V640H0Z','#d73221')+band('HOME',36,603,58)+band('THE EVENING BULLETIN',280,601,49),
   mirror:disk(498,325,266)+disk(846,352,112)
 }
 return `<svg aria-hidden="true" viewBox="0 0 1000 640" preserveAspectRatio="none">${frames[set]||''}</svg>`
}
