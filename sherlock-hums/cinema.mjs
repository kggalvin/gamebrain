// A script is a list of still shots. Role index, blocking, dialogue, optional sound.
import {wigs} from '../playtest/green-wear-hair.js?v=2'
import {specials,edition,checkEdition} from './bulletin.mjs?v=cr2'
import {comedies} from './comedy.mjs?v=cr2'
const sources={
 verona:['Adapted from William Shakespeare, Romeo and Juliet, II.ii · First printed 1597','https://www.folger.edu/explore/shakespeares-works/romeo-and-juliet/an-introduction-to-this-text/'],
 heath:['Adapted from William Shakespeare, Macbeth, I.i · First printed 1623','https://www.folger.edu/explore/shakespeares-works/macbeth/an-introduction-to-this-text/'],
 salon:['Adapted from Oscar Wilde, The Importance of Being Earnest, Act I · First staged 1895','https://www.londonmuseum.org.uk/collections/v/object-67347/the-importance-of-being-earnest/'],
 diamond:['A new take on Abbott & Costello’s Who’s on First? · Radio debut 1938 · New dialogue 2026','https://baseballhall.org/discover/short-stops/greatest-baseball-skit']
}
export const scripts=[
 {title:'Romeo & Juliet',set:'verona',roles:['Juliet','Romeo'],
  note:'Verona · A name overheard below a balcony.',lines:[
   [0,'Look down into the street.','O Romeo, Romeo! Wherefore art thou Romeo?','bell'],
   [0,'Test the words under your breath.','Deny thy father and refuse thy name.'],
   [1,'Stay hidden. Ask the audience.','Shall I hear more, or shall I speak at this?'],
   [0,'Grip the sill as if it might give way.','I could give up Capulet tonight. Would you know me in the morning?'],
   [1,'Step into the light.','Call me by the name you wish I had.'],
   [0,'Listen for someone in the next room.','Who is there? You heard me speaking to myself.','knock'],
   [1,'Take something from your pocket.','I carry my name on a scrap of paper. Watch me tear it.'],
   [0,'Reach for the falling pieces.','I know that voice. If they see you here, they will kill you.'],
   [1,'Say it quietly enough to make her lean in.','Then come a little closer.']
  ]},
 {title:'The Last Train',set:'train',roles:['Passenger','Clerk'],
  note:'An original two-hander · New York, 1911',lines:[
   [1,'Put a finger on a name in the ledger.','You bought two tickets yesterday.','rails'],
   [0,'Do not look up.','I would like to return the one by the window.'],
   [1,'Hold the ticket to the light.','It was punched in Albany at six this morning.'],
   [0,'Count out coins, one at a time.','My wife died in March.'],
   [1,'Look directly into the camera.','She asked me for a pencil.'],
   [0,'Stop counting.','Did she write anything down?','bell'],
   [1,'Turn the ledger around.','An address. She said you would know the way.'],
   [0,'Leave the money.','Keep the second ticket. I can walk from here.','rails']
  ]},
 {title:'The Outgoing Tide',set:'lighthouse',roles:['Ruth','Tom'],
  note:'Lantern room · Low tide · A teacup',
  chorus:['The wind has changed.','His name is still on the door.','We could wait for morning.','He kept every piece.','I lent him the glue.','There goes the last boat.'],
  lines:[
   [0,'Hold the teacup in both hands.','He wanted us to do it from up here.','fog'],
   [1,'Test the wind with a wet finger.','Most of him will blow straight back in.'],
   [0,'Turn the handle toward the lens.','Remember how he glued this back on?'],
   [1,'Follow the crack with a finger.','He blamed me for that till the day he died.'],
   [0,'Meet his eyes.','I know.'],
   [1,'Let it sink in.','You little shit.'],
   [0,'Tip the cup toward the edge of the frame.','Put your hand under mine.','bell'],
   [1,'Slide a palm under the cup.','Wait. Let me get a good grip.']
  ]},
 {title:'First Contact',set:'observatory',roles:['Astronomer','Father'],
  note:'Observatory · An eclipse · An apple',
  chorus:['Our shadows have doubled.','The birds have gone quiet.','I can see Venus.','My dog thinks it’s bedtime.','The flowers closed.','There’s a ring of light.'],
  lines:[
   [0,'Look through the eyepiece.','It’s starting. Can you see the screen?','dial'],
   [1,'Feel along the desk.','I can tell when you turn it on.'],
   [0,'Put the eyepiece aside.','Did they bring you the apple?'],
   [1,'Lift the apple to your cheek.','Cold as a stone.'],
   [0,'Draw the curve in the air.','Take a little bite at two o’clock.'],
   [1,'Bite. Trace the missing crescent.','About that much?'],
   [0,'Tilt your head.','You’re a minute ahead of the moon.','dial'],
   [1,'Close your eyes. Hold very still.','Tell me when it catches up.']
  ]},
 {title:'The Handbag',set:'salon',roles:['Lady Bracknell','Jack'],
  note:'A marriage interview. Produce the handbag.',
  chorus:['We kept the receipt.','I recall the stitching.','There was a label.','It was very good leather.','It went with everything.','I carried it myself.'],
  lines:[
   [0,'Fold your hands. Interview a prospective son-in-law.','Now, Mr Worthing. Your parents?'],
   [1,'Sit up straighter.','I seem to have been mislaid by both of them.'],
   [0,'Lower your chin a fraction.','And the gentleman who brought you up?'],
   [1,'Be quite precise.','Mr Cardew found me. In a handbag.'],
   [0,'Let the silence run.','A handbag?','knock'],
   [1,'Lift it by the handles.','Black leather. An ordinary size. It fastened beautifully.'],
   [0,'Examine the stitching.','Where, precisely, was it handed in?'],
   [1,'Produce the ticket.','The cloakroom at Victoria Station.','rails'],
   [0,'Breathe in through the nose.','A cloakroom.'],
   [1,'Try to improve matters.','The Brighton line.'],
   [0,'Rise very slightly.','Find yourself a relation. Preferably two. Before the season ends.'],
   [1,'Push the bag toward her.','I could have this sent round in a cab this afternoon.'],
   [0,'Look from the bag to the audience.','You propose to introduce me to the luggage?']
  ]},
 {title:'Three Witches',set:'heath',roles:['First Witch','Second Witch','Third Witch'],
  note:'A storm on the heath. Raise a cup to a stranger.',
  chorus:['A drum under the ground.','I smelt the iron.','The horses turned.','The moon was out at noon.','I saw a crown of flies.'],
  lines:[
   [0,'Lift the cup. Listen to it.','When shall we three meet again?','thunder'],
   [1,'Catch a drop of rain on your tongue.','When the last blade has gone quiet.'],
   [2,'Test the knife against the light.','When one man calls it victory.'],
   [0,'Turn the cup upside down.','And the other?'],
   [1,'Look at the empty ground.','The other will be under it.'],
   [2,'Hold a finger against the sun.','We have till sundown.'],
   [0,'Locate a distant figure.','Where shall we stand?'],
   [1,'Point straight at the lens.','On the heath. In his path.'],
   [2,'Lean close and say the name as a greeting.','Macbeth.','thunder'],
   [0,'Raise the cup to a returning soldier.','Fair is foul,'],
   [1,'Return the toast.','and foul is fair.'],
   [2,'Blow across your palm until the others disappear.','Leave him the fog. Let him find his own way through it.']
  ]},
 {title:'A Return, Unused',set:'window',roles:['Passenger','Clerk'],
  note:'Ticket window · The last departure · Ticket and pencil',
  chorus:['I was behind him.','He read that ticket six times.','He let me go ahead.','He let everybody go ahead.','I heard the whistle.','He never got on.'],
  lines:[
   [0,'Slide the ticket under the lens.','I’d like to return this return.'],
   [1,'Inspect both sides.','Have you returned?'],
   [0,'Shake your head once.','No.'],
   [1,'Peer over the ticket.','Then how did you get back?'],
   [0,'Keep your eyes on the counter.','I never went.'],
   [1,'Point with the pencil.','Then you want to return the going half.'],
   [0,'Put two fingers on the ticket.','Both halves.'],
   [1,'Cover half with your thumb.','The coming-back half is perfectly good.'],
   [0,'Look up at last.','It brought me back, didn’t it?'],
   [1,'Put the pencil down.','From where?'],
   [0,'Glance over your shoulder.','The platform. You’d written your number on the back.','rails'],
   [1,'Turn the ticket over slowly.','That’s the fare.'],
   [0,'Begin to withdraw your hand.','Oh.'],
   [1,'Catch the ticket. Pick up the pencil.','Wait. There’s room underneath.']
  ]},
 {title:'Half a Turn',set:'shop',roles:['Foreman','Fitter','Apprentice'],
  note:'Railway watch shop · Tea break · Watch and teacup',
  chorus:['Something went past my nose.','I saw it catch the light.','It struck the window.','It bounced off his collar.','I heard a little plink.'],
  lines:[
   [0,'Hold the watch inches from the lens.','Catch the mainspring when I tap.'],
   [1,'Snatch a cup from the edge of the frame.','Ready.'],
   [2,'Reach after it.','That’s my tea.'],
   [0,'Tap the watch a beat too soon. Follow a speck with your eyes.','On three. One—','knock'],
   [1,'Sweep the cup through the air. Freeze.','Got it!'],
   [2,'Take the cup back. Drain it in one gulp.','Much obliged.'],
   [0,'Hold out a pinched finger and thumb.','The spring, please.'],
   [1,'Point proudly at the cup.','In there.'],
   [2,'Look into the cup. Look into the lens.','It’s moved.'],
   [0,'Press an ear to the edge of the frame.','Quiet.'],
   [1,'Count the beats with one finger.','He’s running a little slow.','tick'],
   [0,'Demonstrate a delicate winding motion.','Half a turn. Left ear.'],
   [1,'Reach out of frame and twist.','There.'],
   [2,'Jerk upright. Deliver this in a perfectly level voice.','The six fifteen to Bristol will depart from platform nine.','bell']
  ]},
 {title:'Ten to Twelve',set:'ship',roles:['Alf','Bert'],
  note:'Mail liner · North Atlantic, 1913 · A letter and a watch',
  chorus:['The mail room’s awash.','They’ve lowered the last cutter.','I can hear her plates going.','The ladder’s still clear.','Someone’s calling for the brothers.','They can’t hold her much longer.'],
  lines:[
   [0,'Look down over the rail.','One place in the cutter, Bert.','fog'],
   [1,'Keep both hands on the wheel.','Time?'],
   [0,'Cup the watch in your palm.','Ten to twelve.'],
   [1,'Tip your head toward the ladder.','Still my watch, then. Up you go.'],
   [0,'Offer the folded letter to the lens.','Read this before I go.'],
   [1,'Unfold it against the wheel.','Dear Mum. I got Bert away safe.'],
   [0,'Wind the watch below the frame.','Go on.'],
   [1,'Turn the page over.','There’s nothing else.'],
   [0,'Hold the dial up to him.','Midnight. I relieve you.','bell'],
   [1,'Take one hand off the wheel.','You moved the hands.'],
   [0,'Take his place at the wheel.','You never minded on Christmas Eve.'],
   [1,'Fold the letter very carefully.','What do I put on the rest of this page?'],
   [0,'Pull your collar tight.','Tell her I had my coat on.','fog']
  ]},
 {title:'Port of Entry',set:'customs',roles:['Inspector','Traveller','Deputy'],
  note:'Customs house · A wet Tuesday · An apple and a spyglass',
  chorus:['I’ve been in this queue since Friday.','They let my luggage through.','The small office closes at noon.','I can hear a typewriter.','I believe he’s back from lunch.'],
  lines:[
   [0,'Hold out a flat palm.','Anything to declare?'],
   [1,'Produce the apple by its stalk.','One apple.'],
   [0,'Train the spyglass on its skin.','Country of origin?'],
   [1,'Turn the apple a quarter turn.','There. Just beyond the railway.'],
   [0,'Adjust the focus with one finger.','There’s a customs officer in here.'],
   [1,'Freeze with the apple raised.','Whatever you do, don’t blink.'],
   [2,'Look up from a very small ledger.','Passport, please.','knock'],
   [0,'Keep one eye wide open.','I haven’t entered your country.'],
   [2,'Consult the ledger.','Your left eye arrived at nine fourteen.'],
   [0,'Close that eye deliberately.','I withdraw it.'],
   [2,'Stamp the desk once.','Departure.','knock'],
   [0,'Open your eye to check.','Satisfied?'],
   [2,'Stamp the desk again.','Welcome back.','knock'],
   [1,'Slip the apple into your pocket.','I’d get the season ticket.']
  ]}
 ,...specials,...comedies
].map(script=>{
 const {set}=script
 const [credit,source]=sources[set]||['Original dialogue · Cold Read · 2026']
 const section=['diamond','removal','council','salon','window','shop','customs'].includes(set)?'Comedy':
   ['mirror','news'].includes(set)?'Studio':'Drama'
 return {...script,credit,source,section}
})
// Preserve room and deep-link identifiers when we change the order on screen.
export const programmeOrder=['diamond','removal','council','salon','window','shop','customs','news','mirror','verona','train','lighthouse','observatory','heath','ship']
 .map(set=>scripts.findIndex(s=>s.set===set))
function mark(r,now){
 const t=r.take
 r.current='film-'+r.round+'-'+ ++t.revision
 r.focus=r.chant=null;r.since=now
 r.phase=t.finished?'wrapped':t.index<0?'casting':'rolling'
}
export function begin(r,now){
 r.round++;r.paused=false
 r.take={film:true,index:-1,script:0,offset:0,revision:0,finished:false}
 mark(r,now)
}
export const tick=()=>false
const cast=r=>r.players.filter(p=>!p.gone)
function scriptOf(r){
 const t=r.take,base=scripts[t.script],seats=cast(r)
 const script=base.set==='news'&&t.edition?edition(base,t.edition):base
 const players=seats.map((_,i)=>seats[(t.offset+i)%seats.length].id)
 // A live chorus for larger casts. Give each witness one cutaway.
 const inserts=players.slice(script.roles.length).map((_,j)=>[j+script.roles.length,'Speak to the lens, then turn away.',
   (script.chorus||(t.script?['I found the pencil.','That train ran empty.','I heard him buy the tickets.','She wore a veil.','I saw her board.','I know that address.']:
    ['Someone is in the garden.','Keep the shutters closed.','That boy has come before.','I heard a name.','The gate is open.','I will say nothing.']))[j]])
 const lines=[...script.lines.slice(0,4),...inserts,...script.lines.slice(4)]
 const after=script.fork?script.fork.at+inserts.length:null
 if(script.fork&&Number.isInteger(t.pick)){
   const branch=script.fork.options[t.pick].lines
   lines.splice(after+1,branch.length,...branch)
 }
 const choices=after===t.index?script.fork.options.map(q=>q.label):null
 return {...script,players,lines,choices}
}
export function command(r,p,b,now){
 const t=r.take,{players,lines,choices}=scriptOf(r)
 function advance(){
   if(b.pick!==undefined&&(!choices||!Number.isInteger(b.pick)||b.pick<0||b.pick>=choices.length))
     throw Error('Choose an action on the current cue.')
   if(choices)t.pick=b.pick??0
   t.index++
 }
 if(b.op==='hair'&&!t.finished){
   if(!['','own'].includes(b.style)&&!wigs.some(w=>w.id===b.style))throw Error('Choose hair from the rack.')
   t.hair??={}
   t.hair[p.id]=b.style
   return
 }
 if(b.op==='cut'){
   if(b.action==='select'&&Number.isInteger(b.scene)&&b.scene>=0&&b.scene<scripts.length){
     t.script=b.scene;t.index=-1;t.finished=false;delete t.pick;delete t.window;delete t.hair
   }else if(b.action==='shot'&&scripts[t.script].set==='news'&&!t.finished){
     if(b.window!==''&&!players.includes(b.window))throw Error('Choose a cast member.')
     t.window=b.window||null
     // Keep the current line, time and sound cue intact while cutting cameras.
     return
   }else if(b.action==='bulletin'&&scripts[t.script].set==='news'&&t.index<0){
     t.edition=checkEdition(b.edition,now)
   }else if(b.action==='rotate'&&t.index<0)t.offset=(t.offset+1)%players.length
   else if(b.action==='back'&&t.index>=0){t.index--;t.finished=false}
   else if(b.action==='reset'){t.index=-1;t.finished=false;delete t.pick}
   else if(b.action==='next'&&!t.finished)advance()
   else throw Error('Choose a scene.')
 }else if(b.op==='submit'&&players[lines[t.index]?.[0]]===p.id)advance()
 else throw Error('The current actor or director can advance.')
 t.finished=t.index>=lines.length
 mark(r,now)
}
export function view(r){
 const {title,set,note,credit,source,roles,players,lines,choices}=scriptOf(r),t=r.take
 const [seat,direction,text,sound]=lines[t.index]||[]
 return {...t,title,set,note,credit,source,choices,leads:roles.length,roles:players.map((id,i)=>({id,name:roles[i]||(set==='news'?'Reporter ':'Witness ')+(i-roles.length+1)})),
  direction,text,sound,actor:players[seat],count:lines.length,answers:[]}
}
