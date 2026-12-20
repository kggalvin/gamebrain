// The player at the cue chooses the cut. Alternative lines have identical
// lengths so the director can rewind a beat and run the other version.
function fork(open, options, close) {
 const [first,...rest]=options
 if(rest.some(q=>q.lines.length!==first.lines.length))throw Error('Alternate cuts must keep the cue count.')
 return {lines:[...open,...first.lines,...close], fork:{at:open.length-1,options}}
}

export const comedies=[
 {
  title:'Who’s on First?',set:'diamond',roles:['Announcer','Coach'],
  note:'On the radio. Choose a base and interview its occupant.',
  chorus:['Testing, one, two, third.','I can hear myself in the bleachers.','That man has my pencil.','Somebody tell him he’s on the air.','It’s the other microphone.','We’ve lost the ball.'],
  ...fork([
   [0,'Turn the microphone toward the coach.','For the folks at home. Who’s on first?'],
   [1,'Nod. Start to leave.','Exactly.'],
   [0,'Pull the coach back by an imaginary sleeve.','I need a name for the scorecard.'],
   [1,'Mark three corners in the air.','Who on first. What on second. I Don’t Know on third.'],
   [0,'Cover the microphone.','You’re his coach. How can you not know?'],
   [1,'Uncover it. Smile at the sponsors.','I know him very well. He’s my son-in-law.'],
   [0,'Point to a base. Pick it below.','I’ll get a word with the man himself.']
  ],[
   {label:'First base',lines:[
    [1,'Cup one hand around your mouth.','Who! You’re on the radio!'],
    [0,'Offer the microphone to the empty chair.','Who am I talking to?'],
    [1,'Shield the man’s eyes from the sun.','He’s nodding.'],
    [0,'Stare straight down the lens.','Tell him to nod louder.']
   ]},
   {label:'Second base',lines:[
    [1,'Shout across the diamond.','What! Say something!'],
    [0,'Turn up the gain.','What did he say?'],
    [1,'Be gentle.','He said his name.'],
    [0,'Give the mic a cautious tap.','That’s what I thought he said.']
   ]},
   {label:'Third base',lines:[
    [1,'Wave a runner over.','Here’s I Don’t Know.'],
    [0,'Offer a firm handshake.','Nice to meet you. What do you do?'],
    [1,'Break up a fight before it starts.','Careful. He thinks you’re offering him second.'],
    [0,'Take back the handshake.','I don’t know what to say.']
   ]}
  ],[
   [1,'Follow a long fly ball with your eyes.','There goes the ball!','crack'],
   [0,'Rise with the crowd.','Who’s coming home?'],
   [1,'Start folding the scorecard.','They all are. My wife made lasagna.']
  ])
 },
 {
  title:'Mind the Piano',set:'removal',roles:['Top end','Bottom end'],
  note:'Mime a grand piano between your screens. Never lift anything.',
  chorus:['Mind the wallpaper.','That’s the second floor.','That was the second floor.','My chandelier!','I can see my flat from here.','I live in the basement.'],
  ...fork([
   [0,'Grip an invisible corner at the edge of the picture.','Have you got your end?'],
   [1,'Settle under an immense weight.','I’ve got my end and a good deal of yours.'],
   [0,'Tilt a fraction to the left.','It’s a very valuable instrument.'],
   [1,'Tilt twice as far the other way.','It’s playing my thumb.','piano'],
   [0,'Squint up the stairwell.','We’ll turn on three.'],
   [1,'Glance at your trapped hands.','On three or after three?'],
   [0,'Start the count. Make your move on the last word.','One. Two.']
  ],[
   {label:'Let go early',lines:[
    [1,'Sink out of frame. Let the crash finish.','Three.','piano'],
    [0,'Peer down into the camera.','Could you go a shade lower?'],
    [1,'Show only your eyes.','I’m in the lobby.']
   ]},
   {label:'Sneeze',lines:[
    [1,'Throw both hands up to catch a sneeze.','Bless you!','piano'],
    [0,'Catch one tiny flying key.','I’ve got middle C.'],
    [1,'Spit an imaginary key into your hand.','I’ve got the one on either side.']
   ]},
   {label:'Turn sideways',lines:[
    [1,'Turn the wrong way and freeze, cheek against the lens.','Stop.','piano'],
    [0,'Look through a very narrow gap.','Can you see the door?'],
    [1,'Try to blink with one eye only.','I’m wearing it.']
   ]}
  ],[
   [0,'Read the delivery slip for the first time.','Hang on. Flat B.'],
   [1,'Very slowly, release one finger.','We’re in flat B.'],
   [0,'Turn the slip the right way up.','It says we’re meant to take it out.'],
   [1,'Both of you let go at once.','After three.','piano']
  ])
 },
 {
  title:'The Public Has One Minute',set:'council',roles:['Chair','Resident','Minute taker'],
  note:'A city council livestream. Enter a ruling in the minutes.',
  chorus:['My bin has a blue check.','Mine’s on the zoning board.','I share mine with my ex.','It knows where I shop.','It signed my kid out of school.','Mine’s watching this right now.'],
  ...fork([
   [0,'Look just above the camera.','The chair recognizes the woman with the garbage can.','gavel'],
   [1,'Glance sideways.','It’s the other way round. It brought me.'],
   [2,'Type with one finger.','The new smart bins have the right to appeal.'],
   [1,'Hold up your phone.','It says I put a yogurt lid in the wrong side. I did. I was crying.'],
   [0,'Give the empty space beside her a chance to speak.','And what does the bin want?'],
   [2,'Read a notification.','An apology. And Sundays.'],
   [1,'Put the phone down.','It’s already got the house on Wednesdays.'],
   [0,'Select a ruling. Try to sound elected.','I’m ready to rule.']
  ],[
   {label:'Fine the bin',lines:[
    [2,'Check your inbox.','The bin has paid the fine.'],
    [1,'Check your own phone.','With my card.'],
    [0,'Make a small note.','Thank you for supporting the arts.']
   ]},
   {label:'Give it Sundays',lines:[
    [2,'Type up the settlement.','The bin gets Sundays and alternate Christmases.'],
    [1,'Try to keep your voice steady.','Can I at least call on its birthday?'],
    [0,'With genuine sympathy.','Only if you’re in its contacts.']
   ]},
   {label:'Hear the bin',lines:[
    [2,'Hold your phone to the lens like a tiny witness.','It would like us to play a recording.'],
    [1,'Lunge for the mute button.','That’s me singing in the kitchen.'],
    [0,'Listen for two long beats.','You have a lovely voice.']
   ]}
  ],[
   [2,'Read the new notification twice.','The bin has withdrawn its complaint.'],
   [1,'Look down beside you. Soften.','Oh, sweetheart.'],
   [2,'Look back up at the chair.','It’s running against you in November.'],
   [0,'One tap. Smile for the stream.','The chair no longer recognizes the garbage can.','gavel']
  ])
 }
]
