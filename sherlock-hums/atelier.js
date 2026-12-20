import {wigs,hairAlphaFilter} from '../playtest/green-wear-hair.js'
import {sets} from './scenes.mjs?v=cr2'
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
 booth:path('M22 25C18 -24 83 -24 78 25H74C76 -18 24 -18 26 25Z','#262620')+
   path('M24 13Q28 -12 61 -6L75 7L57 0 30 2Z','#36261f')+
   [22,78].map(x=>`<g transform="translate(${x} 28)"><ellipse rx="6" ry="12" fill="#17211e"/><ellipse rx="3" ry="9" fill="#c7955a"/>${lines('M0 -6V6M-2 -5V5M2 -5V5')}</g>`).join(''),
 coach:path('M23 9Q26 -15 50 -15Q77 -15 77 10Z','#963520')+lines('M37 6Q34 -6 50 -15Q66 -6 63 6')+
   path('M23 7Q50 -1 77 8Q67 16 50 14Q33 11 8 16Q13 11 23 7Z','#1e3f39')+pearl(50,-15,1.7)+
   path('M46 -8H54V-6H51V1H54V3H46V1H49V-6H46Z','#fff7dc','none'),
 porter:hair,
 hauler:path('M25 7Q17 -5 38 -13Q72 -22 88 6L68 8Z','#4c4a43')+
   path('M29 6L87 6Q72 17 28 10Z')+lines('M28 1Q55 -12 81 -1M54 -12Q53 -2 45 5'),
 chair:path('M24 20Q19 -20 50 -11Q86 -24 77 26L65 1L58 6L53 1Q31 10 29 5Z','#b9b9ad')+
   repeat(7,i=>path(`M${30+i*3} 3q8 -12 18 -11`,'none','#74756b')),
 minutes:path('M18 44Q8 5 29 -7Q47 -22 70 -4Q82 4 82 39L71 43Q76 12 40 1Q20 16 29 41Z','#352118')+
   repeat(9,i=>path(`M${34+i*3} -5Q${76+i} 10 ${73+i} 39`,'none','#885c3a'))+
   repeat(7,i=>path(`M${32+i} ${i-7}Q${11+i} 17 ${19+i} 40`,'none','#885c3a')),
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
 if(k==='coach')return path('M0 104Q3 78 28 74L37 67L50 79L63 67L72 74Q97 78 100 104Z','#fff5d4')+
   repeat(15,i=>path(`M${8+i*6} ${84-11*Math.sin(i*Math.PI/14)}V104`,'none','#33534f'))+
   path('M31 71L36 66L50 77L64 66L69 71L52 83V104H48V83Z','#aa321b')+
   pearl(50,85)+pearl(50,95)
 if(k==='booth'||k==='porter'||k==='hauler'){
   const shirt=path('M0 104Q7 77 29 72L36 67L50 79L64 67L72 72Q93 75 100 104Z','#ece7d5')
   const braces=path('M12 79L20 75L32 104H24ZM88 79L80 75L68 104H76Z',k==='booth'?'#24433f':'#322f2e')
   return shirt+braces+path('M35 67L30 72L38 85L50 78L62 85L70 72L65 67L50 78Z','#fffdec')+
     (k==='hauler'?path('M32 76L50 80L67 76L52 86L66 97L47 91Z'):
     path('M39 75L50 78L61 75V85L50 82L39 85Z',k==='booth'?'#ac2b1c':'#302b26'))+
     pearl(50,90,1.2)+pearl(50,96,1.2)
 }
 if(k==='resident')return path('M2 104L9 81L23 76Q15 54 31 63Q47 78 50 77Q60 72 69 63Q85 54 77 76L90 81L98 104Z','#495444')+
   path('M25 62Q50 81 75 62L65 75L50 83L35 75Z','#29302b')+lines('M50 82V104M17 81L22 104M83 81L78 104')+
   path('M36 76L37 94M65 76L64 99','none','#f1e4b4')
 if(k==='chair'||k==='minutes')return path('M1 104Q6 78 27 75L33 68L50 77L67 68L73 75Q94 78 99 104Z',k==='chair'?'#1a2343':'#4f2238')+
   path('M33 68L50 77L67 68L50 104Z','#e5edf3')+lines('M28 75L21 83L30 84L26 88L44 104M72 75L79 83L70 84L74 88L56 104')+
   (k==='chair'?path('M42 75L58 75L53 82L58 104H42L47 82Z','#aa342a'):pearl(50,78,3))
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
 delete a.el.dataset.hair
 a.adjust=null
}
const sceneHair={chair:'silver',minutes:'blunt',porter:'coil',cravat:'wave',bun:'powder',bob:'bouffant'}
export function dress(a,k,shift,hair=''){
 const style=hair||(a.el.closest('.movie')&&sceneHair[k])||''
 if(a.el.dataset.costume!==k||a.el.dataset.hair!==style){
   undress(a)
   const coat=document.createElement('div');coat.className='wardrobe'
   const wig=wigs.find(w=>w.id===style)
   const filter='hair-'+a.id
   const topper=wig?`<defs>${hairAlphaFilter(filter)}</defs><image filter="url(#${filter})" href="${wig.src}" x="${50+41*wig.x}" y="${41*wig.y}" width="${41*wig.width}" height="${41*wig.height}"/>`:style?'':hats[k]||''
   coat.innerHTML=`<svg viewBox="0 0 100 100" stroke="#15120f" stroke-width=".43" stroke-linejoin="round"><g transform="translate(0 7)">${topper}</g>${k==='news'?'':clothing(k)}</svg>`
   a.el.append(coat);a.el.dataset.costume=k;a.el.dataset.hair=style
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
