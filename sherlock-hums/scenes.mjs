// Repertoire, independent of the turn engine. A lens is [centre, width,
// baseline, roll] as percentages of the frame and clockwise degrees.
export const sets={
 verona:{photo:'verona',props:['letter','rose'],costumes:['pearl','plume'],lens:[[29,34,69,0],[77,46,104,-6]]},
 train:{photo:'train',props:['ticket','pencil'],costumes:['cloche','rail'],lens:[[21,49,106,-5],[76,32,93,0]]},
 lighthouse:{photo:'light',props:['cup','watch'],costumes:['wool','oilskin'],lens:[[23,57,108,8],[77,36,99,9]]},
 observatory:{photo:'telescope',props:['apple','glass'],costumes:['orbit','velvet'],lens:[[30,39,85,-15],[78,26,62,14]]},
 salon:{photo:'salon',props:['bag','ticket'],costumes:['plumage','cravat'],lens:[[32,47,100,0],[75,28,72,0]]},
 heath:{photo:'heath',props:['cup','knife'],costumes:['root','thorns','root'],lens:[[18,35,94,19],[50,44,104,0],[83,35,94,-19]]},
 window:{photo:'window',props:['ticket','pencil'],costumes:['fedora','bun'],lens:[[24,55,110,-4],[74,24,71,0]]},
 shop:{photo:'shop',props:['watch','cup'],costumes:['cap','lens','bowler'],lens:[[17,36,102,-6],[51,31,81,0],[84,36,103,5]]},
 ship:{photo:'ship',props:['letter','watch'],costumes:['navy','wool'],lens:[[21,28,76,-12],[70,51,110,-11]]},
 customs:{photo:'customs',props:['apple','glass'],costumes:['rail','fedora','rail'],lens:[[17,34,93,0],[51,48,109,0],[84,23,66,0]]},
 news:{photo:'telescope',props:['pencil','letter'],costumes:['bob','storm'],lens:[[25,41,93,0],[76,29,80,0]]},
 mirror:{photo:'salon',props:['fan','comb'],costumes:['sun','plumage'],lens:[[50,49,100,0],[85,21,71,8]]},
 diamond:{photo:'shop',props:['microphone','baseball'],marks:[[.5,.634],[.906,.792]],costumes:['booth','coach'],lens:[[25,38,88,5],[75,36,88,-5]]},
 removal:{photo:'salon',props:['hat','cup'],marks:[[.14,.824],[.87,.84]],costumes:['porter','hauler'],lens:[[24,29,64,-8],[76,38,86,8]]},
 council:{photo:'heath',props:['gavel','pencil'],marks:[[.105,.768],[.895,.768]],costumes:['chair','resident','minutes'],lens:[[18,29,80,0],[50,37,86,0],[82,29,80,0]]},
 nest:{photo:'heath',props:['apple','letter'],costumes:['ant','ant'],lens:[[24,36,83,0],[72,36,83,0]]}
}
// Sherlock's Dead Air still uses its props. Cold Read's news desk is bare.
export const filmProps=Object.fromEntries(Object.entries(sets).map(([k,v])=>[k,k==='news'?[]:v.props]))
export const rooms=[
 ['Music room','A guest killed the pianist at midnight.','rose','watch'],
 ['Dressing room','A guest stabbed the magician backstage.','comb','ticket'],
 ['Opera house','A guest poisoned the tenor before his high note.','fan','rose'],
 ['Observatory','The astronomer died before she could name the new star.','glass','watch'],
 ['Glasshouse','The botanist was found under the night-blooming orchid.','apple','cup'],
 ['Dead letter office','The postmaster died with an unmailed confession in his hand.','pencil','letter']
]
export const stories={}
for(const [set,title,premise,roles,question,caught,escaped] of [
 ['nest','The Queen Is Dead','The queen was poisoned in the nursery. Every passing ant swaps a note.','Poisoner / Worker','Who doctored the honeydew?','The nurse scrapes the last poison off the egg.','The new queen asks for the same breakfast.'],
 ['salon','Tea Through the Window','The hostess is dead. The tea came through the window. The hand never went back out.','Killer / Caller','Who poured the last cup?','The gardener identifies the glove.','The house rings for more hot water.'],
 ['ship','The Missing Coast','Somewhere between Lisbon and Tangier, a spy copied a treaty map. A fishing village hangs in the balance.','Spy / Delegate','Who copied the map?','The captain holds the film up to daylight.','By dawn the village changes countries.'],
 ['lighthouse','Seven Seconds of Dark','The keeper was pushed between flashes. His daughter saw a sleeve.','Killer / Visitor','Who pushed the keeper?','His daughter recognizes the cuff.','The sea gives back one shoe.'],
 ['customs','Diplomatic Fruit','Two embassies claim the same apple. Someone swallowed the microfilm inside it.','Courier / Official','Who ate the dispatch?','The courier asks for water and a lawyer.','Both ambassadors are served the core.'],
 ['observatory','A Private Moon','During the eclipse someone flashed a submarine timetable across the strait.','Agent / Observer','Who signalled the fleet?','The fleet receives a correction.','Every submarine surfaces at once.'],
 ['news','Dead Air','A missing anchor just read tomorrow’s obituaries. Someone here spliced the tape.','Forger / Crew','Who cut the tape?','A studio light reveals the seam.','The anchor begins reading your names.'],
 ['heath','The Crow Inquest','The bellringer hangs from an oak with a feather under his tongue.','Killer / Mourner','Who silenced the bells?','The crows give back the rope.','The village wakes to a thirteenth chime.']
]){
 const props=set==='salon'?['cup','fan']:sets[set].props
 stories[rooms.length]={set,title,roles:roles.split(' / '),question,caught,escaped}
 rooms.push([title,premise,...props])
}
export const common=['hat','pipe','lens','knife']
export const objects=[...new Set([...common,...rooms.flatMap(r=>r.slice(2)),...Object.values(filmProps).flat()])]
export function roomIndex(s){
 if(Number.isInteger(s.setting)&&rooms[s.setting])return s.setting
 if(s.format==='murder')return Math.max(0,s.round-1)%rooms.length
 return ['show','jam','radio'].includes(s.format)?2:s.format==='shoulder'?1:0
}
