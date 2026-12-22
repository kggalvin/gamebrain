// Three original plates for the parlour's 1000 × 640 stage. Decorative
// marks stay behind the cast, and the free right edge holds the letter.
const ink='#181815', ivory='#fcfbf3', mid='#bdbcb3', grey='#73736a'
const red='#bb0b1c', hatch='url(#house-lines)', silk='url(#house-silk)'
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const group=(t,art)=>'<g transform="'+t+'">'+art+'</g>'
const pair=art=>art+group('translate(1000 0) scale(-1 1)',art)
const path=(d,fill='none',stroke=ink,w=1.6)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const print=(d,f=ink)=>path(d,f,'none')
const line=(d,s=ink,w=1)=>path(d,'none',s,w)
const dot=(x,y,r,f=ivory,s=ink)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'"/>'
const sprite=art=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 640" preserveAspectRatio="none" fill="none" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round">'+art+'</svg>'

const cloth='<defs>'+[
  ['house-lines',ivory,grey,28,4],['house-silk',ink,'#a4a397',-27,5]
].map(([id,paper,color,angle,w])=>`<pattern id="${id}" width="${w}" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})"><rect width="${w}" height="5" fill="${paper}"/><path d="M1 0v5" stroke="${color}" stroke-width=".78"/></pattern>`).join('')+'</defs>'

// Pipe organ at the wings, dressing mirror with bulbs, silk festoons.
function pipes(){
  return pair(print('M0 0H164V38L116 90V370H0Z')+
    times(8,i=>group('translate('+(i*14-1)+' '+(30+i*i*2)+')',
      path('M0 300V4L6 0L13 4V300',mid)+line('M3 7V282',ivory,3)+
      print('M1 85L12 80V87H1ZM0 89H13V93H0Z')+
      line('M11 8V78M11 95V295',ink,2)))+
    path('M0 9Q94 9 134 47L107 92Q70 33 0 29Z',ivory)+
    line('M0 18Q70 17 117 67',ink,7)+
    path('M108 91H119V365H108Z',mid)+path('M0 356H122V390H0Z',ivory)+
    times(7,i=>path('M'+(18*i-4)+' 360h14v25h-14Z',ink)))
}
function dressingRoom(){
  const lamp=dot(0,1,14,ink)+dot(0,0,10)+dot(-2,-1,7,ivory,mid)
  return pair(print('M0 0H500V33H53V400H0Z')+
    path('M35 400V32H500V41H46V400Z',mid)+line('M0 0L49 44M41 369V36H498',ivory)+
    times(11,i=>group('translate('+(64+i*42)+' 16)',lamp))+
    times(9,i=>group('translate(16 '+(32+i*40)+')',lamp))+
    // Slanting highlights across a dressing mirror.
    print('M63 45H200L46 209V87ZM232 45H252L46 265V245Z','#fff7'))
}
function swags(){
  const wing=path('M0 -4H481Q251 105 146 72Q148 102 79 174L108 409H0Z',ink)+
    path('M0 -1H185Q153 76 63 166L95 413H0Z',grey)+
    path('M0 -1H145Q112 91 57 165L78 413H0Z',ink)+
    times(8,i=>line('M'+(8+i*18)+' 0Q'+(12+i*9)+' 121 '+(14+i*7)+' 163L'+(i*11)+' 395',mid,i%2?.9:2.6))+
    path('M0 142Q40 182 92 151L95 166Q30 198 0 156Z',ivory)+
    line('M29 176Q90 207 97 176Q103 209 71 224',ink,4)+
    path('M66 208L78 209L92 247Q84 268 53 254Z',mid)+dot(72,206,6,ivory)+
    path('M-10 -3Q87 220 500 7V-3Z',ink)+
    times(7,i=>line('M'+(12*i)+' 0Q'+(92+i*25)+' '+(193-20*i)+' 490 3',i===0?ivory:grey,i===0?4:1.4))+
    times(20,i=>{
      const t=i/20
      return dot(5+149*t+336*t*t,14+378*t-377*t*t,4.4)
    })
  return pair(wing)+group('translate(500 15)',dot(0,0,27)+dot(0,0,20,ink)+
    times(10,i=>group('rotate('+i*36+')',dot(0,19,4)))+dot(0,0,12,mid)+dot(-4,-4,3))
}
export const architecture=skin=>sprite([pipes,dressingRoom,swags][skin]())

// The figures are drawn on their sides in a 600 × 220 plate. Only the
// faces are posed upright before rotating, to keep the anatomy legible.
function face(magician){
  const ears=path('M-39 -3Q-59 -15 -48 13Q-44 23 -36 17M38 -1Q55 -16 46 15Q40 25 36 19',mid)
  const skin=path('M-43 -10Q-43 -53 1 -53Q42 -53 41 -13L38 16L30 35Q14 56 -2 57Q-22 57 -39 30Z',ivory,ink,2.7)+
    print('M-43 -16Q-48 -43 -3 -49L-24 -39L-37 -14L-31 -5L-34 3L-28 13L-35 28L-18 45L2 55L-9 55L-30 42L-39 26Z',hatch)+
    print('M35 -24L39 -10L36 20L26 38L8 50L12 43L23 34L24 20L31 7L28 -10Z',hatch)+
    line('M-23 -25Q-7 -29 14 -25M-19 -21Q-6 -25 3 -22M32 -3L37 -7M-36 -9L-30 -7',grey,.8)
  const eyes=print('M-31 -8Q-24 -15 -11 -12L-6 -7L-18 -10ZM3 -7L11 -13Q25 -14 29 -9L14 -10Z')+
    print('M-31 -4L-15 -8L-7 -4L-15 1L-25 1ZM5 -6L17 -9L29 -5L22 1L12 2Z',mid)+
    line('M-32 -3Q-22 5 -10 -2M6 -2Q17 5 27 -2',ink,2.4)+
    line('M-29 3Q-20 7 -15 4M-27 7L-16 8M8 2Q16 7 26 3M-29 20L-24 12L-17 9M23 10L29 17',grey,.9)
  const nose=print('M-4 -7L-9 11L-16 15L-8 20L0 19L7 14L0 12L-5 15L-1 5Z',mid)+
    line('M-4 -5L-7 8L-12 13Q-15 17 -8 16L-5 18L3 16M4 11Q11 13 6 17',ink,1.4)+
    print('M1 16Q4 12 6 15L4 17Z')
  const lips=print('M-22 30L-9 26L-5 27L1 26L14 30L1 31L-9 32Z')+
    line('M-13 36Q-3 39 6 36M-10 40L-1 41M-14 18L-21 24L-23 32M11 18L19 27L19 31',grey,1.2)+
    line('M-15 31L-5 33L8 31',grey,.8)
  const hair=magician?
    print('M-43 0Q-58 -26 -40 -50Q-33 -66 -4 -58Q28 -70 43 -43Q54 -21 38 1L31 -29Q10 -55 1 -35Q-29 -52 -36 -26Z')+
    line('M-34 -44Q-15 -59 -3 -42M17 -53L41 -34M26 -52L43 -40',ivory):
    print('M-39 2Q-62 -16 -51 -38L-59 -42L-41 -46Q-53 -56 -41 -71Q-38 -61 -23 -62Q-20 -75 12 -73Q-2 -67 11 -62Q34 -69 39 -52Q49 -54 50 -40Q55 -24 43 -13L40 5L32 -14Q38 -40 23 -37Q-12 -55 -20 -39Q-16 -27 -6 -31Q-29 -17 -36 -33L-36 -6Z')+
    times(5,i=>line('M'+(-48+i*3)+' -36q-3 -15 17 -14t31 -9t28 9',mid,.92))+
    line('M-31 -61Q-25 -51 -3 -58M-44 -18Q-54 -43 -38 -40Q-40 -26 -15 -29M28 -44Q46 -53 41 -21M33 -43Q43 -47 41 -33',ivory,1.15)
  const whiskers=print('M-5 22Q-12 18 -25 24T-46 19Q-40 40 -12 29L-5 24Q16 41 36 27L42 18Q34 28 16 22Q2 18 -5 22ZM-19 42Q-9 46 2 41L18 47Q12 63 -11 72L-7 62L-24 65Z')+
    line('M-8 25Q-34 34 -42 25M4 24Q20 31 31 27M-16 48L-19 59L-6 53M6 52L-5 64',mid)
  return ears+skin+eyes+nose+lips+hair+(magician?whiskers:'')
}
function dagger(){
  return path('M-19 -8V-41H-9L-10 -96H11L9 -41H21V-26L6 -22L4 -4Z',ink,ivory,2.5)+
    path('M-9 -46L-6 -84Q0 -89 7 -83L9 -46Z',silk)+
    path('M-8 -36H9L2 3L-8 4Z',ivory)+print('M2 -33H8L3 0H0Z',grey)+
    path('M-24 -36L-22 -45L-9 -41H9L23 -45L22 -36H10L0 -31L-10 -36Z',mid)+
    dot(0,-37,5,ink)+dot(0,-90,10,mid)+dot(0,-90,5)+line('M-7 -49H8M-7 -53H8',ivory,2)
}
function pool(){
  return print('M19 160C4 146 64 150 57 141C50 135 193 113 305 139C314 142 380 145 450 145Q570 138 542 153T567 169C592 187 475 171 455 181L446 199L443 226H434L433 204C422 174 405 187 389 182Q349 174 311 185T218 180Q129 170 146 189Q138 197 113 185Q101 176 67 176C32 179 48 166 19 160Z',red)+
    line('M30 157Q43 158 78 164M518 167H560M402 177L424 180L428 187M442 208V198','#ffcfc5',1.3)+
    dot(33,178,5,red,red)+dot(19,174,2,red,red)+dot(40,191,2,red,red)+dot(163,190,2,red,red)+dot(548,181,4,red,red)
}
function hand(){
  // A slack hand, reaching left out of the cuff.
  return path('M113 8Q98 7 79 1Q67 -5 45 3L19 9Q13 13 12 17L4 22C-5 34 10 34 15 27L22 23L19 29L14 44C10 58 24 59 26 48L30 39L33 47L32 57Q38 64 44 53L45 40L48 51Q57 56 59 41L58 34Q69 30 78 33L107 39Z',ivory,ink,2.5)+
    print('M110 24L85 26Q77 15 61 20L53 29L54 45L48 41L47 28L41 30L39 51L33 58L44 54L46 43L52 50L58 43L58 34L75 31L106 37Z',hatch)+
    line('M49 8L26 16L20 24M63 10L36 20L29 27L29 38M67 17L47 23L44 33L45 43M68 23L58 30L58 37M40 22L46 23M24 33L30 36M24 36L30 38M36 36H44M34 39H43M51 35H58M90 7L69 7M102 12L78 13M73 29L91 31',ink,1.3)+
    line('M17 51L19 45L23 46L21 53M35 53L36 49L40 49L39 56M1 25L9 25L6 30',grey)
}
function cuff(){
  return path('M4 0Q24 7 49 3L54 46L0 44Q8 26 4 0Z',ivory,ink,2)+
    path('M8 38H48V44L6 42Z',hatch)+line('M10 2L8 39M14 4L12 40M31 10L23 38',grey)+dot(22,27,5,ink)+dot(21,26,2)
}
function music(){
  return path('M0 0H181V74H0Z',ivory)+times(3,j=>
    group('translate(7 '+(8+23*j)+')',times(5,i=>line('M0 '+i*3+'h166',grey,.9))+
      times(14,i=>{
        const x=8+11*i,y=10-(i*(j+2))%10
        return i%4===0?line('M'+x+' 0v12'):dot(x,y,2.7,ink)+line('M'+(x+2)+' '+y+'v-11',ink,1.5)
      })))
}
function pianist(){
  return group('translate(0 140) rotate(-11)',music())+group('translate(16 74) rotate(12)',music())+
    pool()+
    path('M161 112L262 48Q299 14 390 38Q437 27 512 63Q561 83 561 141Q513 169 310 155L157 133Z',ink)+
    path('M169 99L239 57L304 57L256 136L172 133Z',mid)+
    path('M209 62Q221 67 231 98L292 105L264 148L210 143L210 130L254 110L226 76L215 98Z',ivory)+
    path('M231 107L247 92L255 111L277 123L266 139L248 124L227 129Z',ink)+
    path('M409 45L487 50Q543 62 555 118L393 132L342 80Z',silk)+
    path('M261 66L308 45Q331 37 356 44L385 50L261 130L288 91L272 91Z',silk,ivory,1.5)+
    line('M270 66L305 68L276 98M410 53L465 57Q527 60 539 105M289 42Q313 21 380 42M448 82L530 98M408 66L459 68',ivory,1.5)+
    group('translate(160 100) rotate(-89)',face(false))+
    group('translate(115 164) rotate(-7)',hand())+group('translate(201 146) rotate(-6)',cuff())+
    path('M227 132Q249 121 267 126L365 119Q350 51 410 45Q457 44 495 69L552 106Q577 120 566 151Q552 178 466 172L397 167Q354 165 305 177L244 182Q244 150 227 132Z',ink,ivory,2)+
    path('M390 70Q410 34 497 80L554 122Q563 145 541 155L505 129L430 116Q478 127 495 115L430 88Z',silk)+
    path('M238 136Q246 127 347 127L413 118L374 126L491 139L321 139L260 155Z',silk)+
    line('M244 136Q258 148 252 171M268 130Q278 144 267 152M280 171Q363 152 469 164M375 105Q369 86 381 73M417 133Q542 130 547 158M453 71Q488 78 535 120M388 109Q407 124 460 123',ivory,1.2)+
    times(3,i=>dot(279+16*i,163-2*i,4,ivory,grey))+
    group('translate(497 81) rotate(65)',dagger())+
    print('M478 78Q480 68 505 73L515 92L502 89L521 115L498 106L505 124L482 101L495 112L480 96Z',red)
}
function ace(){
  return path('M1 0H39V56H1Z',ivory)+path('M4 3H36V53H4Z','none',mid,1)+
    print('M20 14C18 21 3 24 10 33Q15 38 19 32L15 41H25L21 32Q27 38 31 32C37 25 21 19 20 14Z')+
    line('M5 13L8 5L11 13M6 10H10M29 43L32 51L35 43M30 46H34',ink,1.25)
}
function magician(){
  const stars=times(7,i=>group('translate('+(195+i*19)+' '+(86-21*Math.cos(i*.52))+')',
    print('M-2 0L0 -6L2 0L8 2L2 3L0 9L-2 3L-8 2Z',ivory)))
  const drape=path('M85 125Q192 18 275 29Q334 26 399 77L419 132L210 142L75 148Z',ink)+
    path('M124 105L90 123Q227 88 217 117L126 146L79 151Q140 95 213 60Z',silk)+
    line('M162 81Q208 40 244 37M161 103Q194 85 201 81M263 34Q312 24 379 71M195 113L256 51L242 74',ivory,1.8)+stars+
    group('translate(245 92) rotate(-64)',dagger())+
    print('M219 80Q243 78 253 88L267 103L252 98L252 120L245 113L236 100L225 114L232 90Z',red)
  const hat=group('translate(25 160) rotate(-56)',
    path('M0 -18Q-5 -37 5 -46L95 -39L103 -20L101 34L5 47Q-7 40 0 -18Z',ink)+
    line('M11 -38L71 -37M15 -32L64 -31M10 -26L60 -25',grey,2)+
    path('M71 -42H89Q83 0 89 38H71Z',hatch)+
    '<ellipse cx="93" cy="0" rx="17" ry="65" fill="#181815" stroke="#fefef2" stroke-width="2"/>'+
    '<ellipse cx="94" cy="0" rx="11" ry="45" fill="#73736a"/>'+
    '<ellipse cx="95" cy="0" rx="9" ry="41" fill="#181815"/>')
  const collar=path('M313 52L351 22L433 70L410 137L337 127Z',ink,ivory,2)+
    path('M310 53L341 25L369 124L281 134Z',hatch)+
    path('M295 86L338 114L360 146L387 136L369 64L358 96L327 62Z',ivory)+
    path('M328 76L362 99L335 127L315 120L326 103L300 87Z',silk)+
    dot(349,113,13,ivory)+dot(349,113,9,ink)+dot(346,110,3)
  const arm=path('M127 138Q168 94 239 110L319 130L456 147L444 177Q305 191 267 174L166 167Z',ink,ivory,2)+
    print('M164 140L214 114L308 151L277 139L442 161L421 166L265 169Z',silk)+
    line('M149 141L199 113M219 118Q245 146 266 160M248 137L277 155L296 158M307 168L383 169M379 151L435 159',ivory)+
    times(12,i=>dot(190+13*i,125+34*Math.sin(i*.26),3.3,mid))+
    group('translate(478 140) scale(-1 1)',cuff())+
    group('translate(569 152) rotate(-5) scale(-1 1)',hand())
  return group('translate(18 8) scale(.95 1)',pool())+drape+collar+
    group('translate(433 103) rotate(95) scale(1.05)',face(true))+hat+arm+
    group('translate(102 151) rotate(-11)',ace())+group('translate(139 143) rotate(14)',ace())+
    group('translate(188 149) rotate(37) scale(.94)',ace())+group('translate(267 172) rotate(-24) scale(.78)',ace())
}

function profile(){
  const laurel=times(10,i=>group('translate(148 97) rotate('+(i*11-46)+') translate(-56 0)',
    path('M0 0Q-21 -4 -11 -24Q5 -16 0 0ZM0 0Q2 -25 15 -23Q18 -6 0 0Z',mid)+
    line('M-8 -17L0 0L10 -16')))
  const curls=times(17,i=>group('translate(149 99) rotate('+(i*11-119)+') translate(-48 0)',
    path('M-2 11Q-15 22 -21 6Q-23 -10 -8 -12Q6 -17 13 0Q15 15 4 17Z',ivory)+
    line('M3 12Q-8 19 -16 7Q-17 -4 -10 -6Q1 -10 6 -2Q9 9 -3 9Q-13 7 -9 1Q-7 -3 -3 1',ink,1.6)))
  return path('M98 72Q100 27 151 29Q159 31 165 37Q172 38 187 23Q191 19 194 25L195 40L204 37Q209 35 211 43Q218 38 220 53Q222 58 231 57Q249 66 226 84L258 107L233 138Q190 115 166 138Q106 170 98 72Z',ivory,ink,2.6)+
    print('M133 38Q158 26 168 48L167 61L174 68L181 72L173 105L207 100L229 80Q242 102 254 103L233 130L196 113Q151 139 116 118Z',hatch)+
    line('M178 108L210 100L228 85M178 111L208 103M195 114L217 101M219 115L238 100M179 82L180 75L190 62',ink,1.1)+
    print('M155 38Q150 45 161 67L156 69Q140 52 155 38ZM161 42L154 45L162 49L164 59Q168 48 161 42ZM191 36L187 41L185 39L187 33ZM208 43L211 40L210 54L204 65Z')+
    line('M189 43L196 51M164 48L169 53M192 29L188 28M171 39L179 30M198 55L191 66M210 72L205 77M222 67L222 79')+
    path('M167 109C149 95 127 114 143 125Q155 133 175 118L176 109',ivory)+
    line('M145 121C136 103 162 102 156 117L170 113Q161 123 152 120',ink,1.5)+
    path('M136 31Q100 13 90 50Q64 80 103 126Q125 161 183 131L170 121Q135 139 131 116L120 112L131 87L111 66Z',hatch)+
    curls+laurel
}
function tenor(){
  const ruff=times(19,i=>group('translate(256 97) rotate('+(i*10-89)+')',
    path('M0 -4L44 -13Q62 -12 55 4L4 4Z',ivory)+
    line('M3 1L49 -8Q55 -6 51 -3L40 -2M9 -1L47 -10',ink,1.2)))
  const sleeve=path('M277 116Q287 38 381 51L486 105Q523 131 507 144L392 158L294 133Z',ink,ivory,2)+
    times(6,i=>group('translate('+(303+i*21)+' '+(79+i*4)+') rotate('+(i*6+5)+')',
      path('M-10 61Q-21 -44 18 -26C-3 -10 10 33 -2 62Z',hatch,grey)))+
    path('M316 125L438 91Q460 86 471 98Q552 143 450 161L318 181Z',ink,ivory,2)+
    path('M326 134L451 99Q494 112 482 134L379 149Z',silk)+
    times(6,i=>dot(340+21*i,165-i*4,4,ivory,ink))+
    path('M303 124L330 116L342 179L315 188Z',hatch)+
    line('M309 124L319 184M325 120L337 178',ink,2)+
    group('translate(216 160) rotate(-19)',hand())+dot(252,181,5,ink)+dot(250,180,2)
  const goblet=group('translate(492 140) rotate(15)',
    path('M0 -32Q33 -39 57 -15Q67 -6 93 -8L106 -30H113V30H106L93 8Q68 8 57 15Q33 39 0 32Z',mid)+
    line('M18 -24Q36 -22 53 -11M50 -6L99 -3M108 -19V20',ivory,3)+
    times(5,i=>dot(23,-20+i*10,3,ink))+
    '<ellipse rx="11" ry="32" fill="#171714" stroke="#fffff6" stroke-width="1.3"/>'+
    print('M-9 16Q-2 13 12 11L4 37L-42 35L-14 30Z',red))
  return group('translate(95 0) scale(.82 1)',pool())+
    path('M197 122Q224 90 252 63C312 38 384 27 447 67Q553 82 521 144Q310 172 124 142Z',silk)+
    line('M324 51Q355 21 460 80M356 51L468 73M176 139L266 147',ivory,2)+
    profile()+ruff+dot(252,95,14,ink)+dot(252,95,8,mid)+dot(250,93,3)+sleeve+goblet
}
export const tableau=skin=>sprite(cloth+group('translate(198 437) scale(.93)',[pianist,magician,tenor][skin]()))
