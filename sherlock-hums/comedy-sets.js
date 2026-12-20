// Two glass planes around the performers. All lettering belongs to the set.
const repeat=(n,paint)=>Array.from({length:n},(_,i)=>paint(i)).join('')
const plane=(z,art)=>`<svg aria-hidden="true" style="z-index:${z}" viewBox="0 0 1000 640" preserveAspectRatio="none">${art}</svg>`
const arch=(x,y)=>`<g transform="translate(${x} ${y})" stroke="#fff0ce" fill="none" stroke-width="3">
  <path d="M-35 240L-14 20H14L35 240M-14 25L19 77H-19L25 145H-25L33 223M14 25L-19 77M19 77L-25 145M25 145L-33 223"/>
  <rect x="-60" y="-20" width="120" height="43" fill="#1a332b"/>
  ${repeat(12,i=>`<circle cx="${-49+i%6*19.6}" cy="${-8+Math.floor(i/6)*19}" r="7" fill="#fff0ce" stroke="none"/>`)}
</g>`

function diamond(){
  return plane(1,`<g fill="#fff0ce">
      <path d="M0 100L110 33 149 89 220 68 292 113 464 81 717 110 945 42 1000 86V0H0Z" fill="#16372f"/>
      ${arch(100,169)}${arch(900,169)}
      <g transform="translate(500 320) rotate(45)" stroke="#ffeccc">
        <rect x="-180" y="-180" height="360" width="360" fill="#a5331d" stroke-width="9"/>
        <rect x="-149" y="-149" height="298" width="298" fill="#173e34" stroke-width="3"/>
        <path d="M-154 -154H-123V-123H-154ZM123 123H154V154H123ZM-154 123H-123V154H-154Z"/>
        <circle r="34" fill="#a5331d" stroke-width="4"/>
      </g>
      <path d="M835 20H974V78H835Z" fill="#a5331d" stroke="#fff0ce" stroke-width="4"/>
      <text x="905" y="63" text-anchor="middle" font-size="36" font-family="Display, sans-serif" letter-spacing="3">ON AIR</text>
    </g>`)+plane(5,`<path d="M0 503H1000V640H0Z" fill="#1b302a"/>
      <path d="M0 503H1000M0 523H1000M0 623H1000" stroke="#ecd9b1" stroke-width="5"/>
      <g transform="translate(500 538)" fill="#ffeccc" stroke="#ffeccc">
        <path d="M-289 0H289L265 68H-265Z" fill="#0a201c" stroke-width="2"/>
        ${repeat(53,i=>`<path d="M${-260+i*10} 2v${i%5?11:22}" stroke-width="2"/>`)}
        ${repeat(6,i=>`<text x="${-225+90*i}" y="54" stroke="none" text-anchor="middle" font-size="32" font-family="Display, sans-serif">${55+20*i}</text>`)}
        <path d="M0 -4V68" stroke="#fc5428" stroke-width="8"/>
        ${[-351,351].map(x=>`<g transform="translate(${x} 36)"><circle r="33" stroke-width="3" fill="#19221b"/><circle r="26" stroke-width="2" fill="none"/><path d="M-17 -17L0 0" stroke-width="5"/></g>`).join('')}
      </g>`)
}

function removal(){
  // Keyboard, fallboard, key slips and brass handles on one continuous slope.
  const ivory='#ede9d9',ebony='#171716'
  return plane(1,`<g stroke="${ebony}" fill="none">
      <path d="M328 0L389 515M675 0L617 540" stroke-width="15"/>
      <path d="M328 0L389 515M675 0L617 540" stroke="${ivory}" stroke-width="8" stroke-dasharray="3 6"/>
      <path d="M0 393L1000 613V675H0Z" fill="${ebony}"/>
    </g>`)+plane(5,`<g transform="translate(104 339) rotate(13)" fill="${ebony}" stroke="${ivory}" stroke-width="2">
      <path d="M0 0H824V236H0Z"/>
      <path d="M-10 -9H834V9H-10ZM-10 97H834V108H-10ZM-10 179H834V191H-10Z"/>
      <path d="M72 23H752V85H72ZM77 28H747V80H77Z" fill="none"/>
      <text x="412" y="69" fill="${ivory}" stroke="none" text-anchor="middle" font-family="Georgia,serif" font-size="41" letter-spacing="9">FORTE</text>
      <path d="M184 54H310M514 54H640" stroke-width="4"/>
      ${repeat(35,i=>`<rect x="${27+i*22}" y="112" width="21" height="62" fill="${ivory}" stroke="${ebony}" stroke-width="1"/>`)}
      ${repeat(34,i=>[2,6].includes(i%7)?'':`<rect x="${41+i*22}" y="111" width="14" height="39" stroke="${ebony}"/>`)}
      ${[18,770].map(x=>`<path d="M${x} 32h35v48h-35zM${x+8} 45h19v22h-19z" fill-rule="evenodd" fill="#bfa073"/>`).join('')}
    </g>
    <path d="M0 0H1000V640H0Z" fill="none" stroke="${ebony}" stroke-width="34"/>
    <rect x="21" y="8" width="958" height="624" rx="27" fill="none" stroke="${ivory}" stroke-width="2"/>
    <path d="M8 8V639M992 8V639" stroke="${ivory}" stroke-width="8" stroke-dasharray="13 27"/>`)
}

function council(){
  const ice='#ebf5fc',navy='#182346',teal='#008179'
  return plane(1,`<path d="M0 0H1000V108H0ZM0 420H1000V530H0Z" fill="${navy}"/>
    <path d="M0 102H1000M0 425H1000" stroke="#9da4b4" stroke-width="13"/>
    <path d="M0 397H1000M93 107V417M343 107V417M657 107V417M907 107V417" stroke="${ice}" stroke-width="9"/>
    <g transform="translate(500 136)" fill="${navy}" stroke="#d8b672" stroke-width="4">
      <circle r="121"/><circle r="111" stroke-width="1"/>
      <path d="M-73 0L0 -56L73 0ZM-67 11H67M-67 76H67M-82 90H82" stroke-width="8"/>
      ${repeat(5,i=>`<path d="M${i*27-54} 20V65" stroke-width="12"/>`)}
      <path d="M0 -98L6 -85L20 -84L9 -75L12 -61L0 -69L-12 -61L-9 -75L-20 -84L-6 -85Z"/>
    </g>`)+plane(5,`<path fill="#543420" d="M0 470H1000V640H0Z"/>
    <path stroke="#8e6448" stroke-width="12" d="M0 480H1000"/>
    <path fill="#824e34" d="M311 493H689V640H311Z"/>
    <path stroke="#bd8661" stroke-width="8" d="M307 495H693"/>
    ${[303,645,723].map(x=>`<g transform="translate(${x} ${x===645?488:470})" fill="#151920" stroke="#151920">
      <path d="M0 0q0 -44 -29 -77" fill="none" stroke-width="5"/>
      <path d="M-41 -90l19 24" stroke-width="15" stroke-linecap="round"/>
      <ellipse cy="2" rx="17" ry="6"/>
    </g>`).join('')}
    <path d="M0 536H1000V640H0Z" fill="${ice}"/>
    <path d="M0 536H225L177 640H0Z" fill="${teal}"/>
    <path d="M0 613H1000V640H0Z" fill="${navy}"/>
    <path d="M239 536L203 613" stroke="#e7ae30" stroke-width="13"/>
    <g font-family="Sans, sans-serif" font-weight="900">
      <text x="29" y="592" font-size="50" fill="${ice}">CH. 7</text>
      <text x="254" y="595" font-size="58" fill="${navy}" letter-spacing="1">CITY COUNCIL</text>
    </g>`)
}

export const comedySets={diamond,removal,council}
