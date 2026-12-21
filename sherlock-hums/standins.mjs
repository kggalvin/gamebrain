import {players as inkCast,recording} from './cast-names.js?v=96dde2dd0d50'
// Local performers. Each of the three programmes uses the same public persona.
// No model, personal media or private seat data is needed for these decisions.
const cast = [
  // name, description, preferred move, chance to take a dare / applaud / check every clue / match a tune
  ['Midge', 'Cheerleader',    0, 70, 85, 65, 80],
  ['Hector','Deadpan sleuth', 1, 25, 35,100, 75],
  ['Pixel', 'Pitch perfect',  2, 55, 55, 60,100],
  ['Lulu',  'Opera diva',     3, 85, 70, 45, 90],
  ['Dizzy', 'Born rebel',     2, 90, 45, 30, 45],
  ['Moss',  'Shy poet',       1, 30, 60, 80, 70]
].map(([name,style,move,dare,clap,reason,ear])=>({name,style,move,dare,clap,reason,ear}))
const roll=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n
const chance=percent=>roll(100)<percent
const persona=p=>cast.find(a=>a.name===recording(p.name))||cast[0]

export function head(name,players) {
  // The solo host starts in slot zero. Keep a separate face for each visitor.
  const slot=inkCast.indexOf(name)
  if(slot!==-1)return inkCast.map((_,i)=>1+(i+slot)%inkCast.length).concat(0).find(i=>!players.some(p=>p.avatar===i))
  const start=cast.findIndex(c=>c.name===name)
  return cast.map((_,i)=>1+(i+start)%cast.length).find(i=>!players.some(p=>p.avatar===i))
}
const inkStyles=['Informer','Sleuth','Mimic','Siren','Saboteur','Witness','Double agent']
export function available(players,ink=false) {
  const deck=ink?inkCast.map((name,i)=>({name,style:inkStyles[i]})):cast
  return deck.filter(c=>!players.some(p=>p.name.toLowerCase()===c.name.toLowerCase()))
    .map(({name,style})=>({name,style,avatar:head(name,players)}))
}
export const style=p=>inkStyles[inkCast.indexOf(p.name)]??persona(p).style
export const applause=p=>chance(persona(p).clap)
export const selectKind=p=>chance(persona(p).dare)?'dare':'truth'

export function performance(p,used) {
  const choices=[0,1,2,3].filter(i=>!used.includes(i))
  const favorite=persona(p).move
  const prompt=choices.includes(favorite)?favorite:choices.length?choices[roll(choices.length)]:roll(4)
  return prompt
}

// Even a careless detective must guess from available evidence, with no access
// to the solution. Sometimes they overlook one clue, then guess between two.
export function ballot(p,evidence) {
  const remembered=chance(persona(p).reason)?evidence:evidence.slice(0,-1)
  const suspects=[0,1,2,3].filter(i=>!remembered.includes(i))
  return suspects[roll(suspects.length)]
}

export const conduct=p=>chance(60)?persona(p).move:roll(4)
export const echo=(p,cue)=>chance(persona(p).ear)?cue:(cue+1+roll(3))%4
