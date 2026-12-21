# Game Deck · Script appendix

**Game Brain** · Rehearsal copy · Includes answer keys, clues and alternate endings.

Source edition · `8b7070861601a52bc8a2fa5a7dd6bdc5b2622220` · Paths are relative to the Game Brain repository. L numbers count from the first line of the file at this revision.

This appendix collects written material performers can encounter. Bold labels identify speakers or functions. Italics mark stage directions. Braces mark values supplied during play. Source ranges cover the group above or below them. The same cue can serve many players.

A scripted response stays the same even if a device synthesizes its voice. Where a game can ask a model to continue, the fixed alternatives are printed here. No player submissions, session recordings, live feeds, model completions or private conversations are included.

## Contents

1. Graphogram
2. Sherlock Hmmms
3. Witches Brew
4. Green Screen
5. Semantic Systems
6. Charades
7. Dunno
8. Improv Studio
9. Mafia
10. Shape Tag
11. Cold Read
12. Sticky Fingers
13. outta body
14. Marionettes
15. Ant Farm
16. Over Your Shoulder
17. Borrowed Voices
18. Pirate Choir
19. Just Between Us Chatbots

## 1. Graphogram

Eight voices share Blind Spot. Each voice has a greeting, a story and a dare. The clues below are the fully assembled lines from the bundled voice bank. An optional chat model can answer separately. The agent names identify recorded voices even when the table shows numbers.

Direct requests include “hello”, “tell me a story” and “give me a dare”. Ask for a clue to start Blind Spot. These requests can trigger fixed replies even with improvisation enabled.

`graphogram/agents.js#L3-L43` · `graphogram/club.js#L655-L682` · `graphogram/panorama.js#L262`

### Midge

`graphogram/club-bank.js#L3-L62`

- **Greeting** · Hello? Is this the applause department?
- **Story** · One day I clapped so hard I answered myself.
- **Dare** · Show me a face that deserves a standing ovation.

- **Moon** · Take a bow. A silver crescent. Something took a bite out of the night. What’s behind me?
- **Star** · Take a bow. Five sharp points. Make a wish before it falls. What’s behind me?
- **Eye** · Take a bow. It has a pupil but it never goes to school. What’s behind me?
- **Key** · Take a bow. It has teeth and turns inside a lock. What’s behind me?
- **Flame** · Take a bow. It dances when you light a match. What’s behind me?
- **Heart** · Take a bow. Two lobes, one point. It beats under your ribs. What’s behind me?
- **Crown** · Take a bow. A little palace of points, fit for a queen’s head. What’s behind me?
- **Spiral** · Take a bow. A curling line. Follow it to the center. What’s behind me?

### Hector

`graphogram/club-bank.js#L69-L128`

- **Greeting** · We can speak freely. I have sealed the other end of the wire.
- **Story** · I suspect someone has been polishing the shadows.
- **Dare** · Look innocent. Now try the other eyebrow.

- **Moon** · Evidence. A silver crescent. Something took a bite out of the night. What’s behind me?
- **Star** · Evidence. Five sharp points. Make a wish before it falls. What’s behind me?
- **Eye** · Evidence. It has a pupil but it never goes to school. What’s behind me?
- **Key** · Evidence. It has teeth and turns inside a lock. What’s behind me?
- **Flame** · Evidence. It dances when you light a match. What’s behind me?
- **Heart** · Evidence. Two lobes, one point. It beats under your ribs. What’s behind me?
- **Crown** · Evidence. A little palace of points, fit for a queen’s head. What’s behind me?
- **Spiral** · Evidence. A curling line. Follow it to the center. What’s behind me?

### Pixel

`graphogram/club-bank.js#L135-L194`

- **Greeting** · What a clear line. You sound almost three dimensional.
- **Story** · I collect the little squares that fall off bad connections.
- **Dare** · Freeze for a moment. I want to remember you at this resolution.

- **Moon** · Zoom in. A silver crescent. Something took a bite out of the night. What’s behind me?
- **Star** · Zoom in. Five sharp points. Make a wish before it falls. What’s behind me?
- **Eye** · Zoom in. It has a pupil but it never goes to school. What’s behind me?
- **Key** · Zoom in. It has teeth and turns inside a lock. What’s behind me?
- **Flame** · Zoom in. It dances when you light a match. What’s behind me?
- **Heart** · Zoom in. Two lobes, one point. It beats under your ribs. What’s behind me?
- **Crown** · Zoom in. A little palace of points, fit for a queen’s head. What’s behind me?
- **Spiral** · Zoom in. A curling line. Follow it to the center. What’s behind me?

### Lulu

`graphogram/club-bank.js#L201-L260`

- **Greeting** · Come closer. We have the whole balcony to ourselves.
- **Story** · I used to sing the high notes for a flock of chandeliers.
- **Dare** · Give me the smallest possible opera. One breath.

- **Moon** · Picture this. A silver crescent. Something took a bite out of the night. What’s behind me?
- **Star** · Picture this. Five sharp points. Make a wish before it falls. What’s behind me?
- **Eye** · Picture this. It has a pupil but it never goes to school. What’s behind me?
- **Key** · Picture this. It has teeth and turns inside a lock. What’s behind me?
- **Flame** · Picture this. It dances when you light a match. What’s behind me?
- **Heart** · Picture this. Two lobes, one point. It beats under your ribs. What’s behind me?
- **Crown** · Picture this. A little palace of points, fit for a queen’s head. What’s behind me?
- **Spiral** · Picture this. A curling line. Follow it to the center. What’s behind me?

### Dizzy

`graphogram/club-bank.js#L267-L326`

- **Greeting** · Is the room still spinning on your end?
- **Story** · I went out for a walk and came back as a revolving door.
- **Dare** · Can you turn your head without taking the room with you?

- **Moon** · Hold tight. A silver crescent. Something took a bite out of the night. What’s behind me?
- **Star** · Hold tight. Five sharp points. Make a wish before it falls. What’s behind me?
- **Eye** · Hold tight. It has a pupil but it never goes to school. What’s behind me?
- **Key** · Hold tight. It has teeth and turns inside a lock. What’s behind me?
- **Flame** · Hold tight. It dances when you light a match. What’s behind me?
- **Heart** · Hold tight. Two lobes, one point. It beats under your ribs. What’s behind me?
- **Crown** · Hold tight. A little palace of points, fit for a queen’s head. What’s behind me?
- **Spiral** · Hold tight. A curling line. Follow it to the center. What’s behind me?

### Moss

`graphogram/club-bank.js#L333-L392`

- **Greeting** · Lean in. The carpet is listening.
- **Story** · Under this table there is a very small forest.
- **Dare** · Hold still for three seconds. See what grows.

- **Moon** · Listen closely. A silver crescent. Something took a bite out of the night. What’s behind me?
- **Star** · Listen closely. Five sharp points. Make a wish before it falls. What’s behind me?
- **Eye** · Listen closely. It has a pupil but it never goes to school. What’s behind me?
- **Key** · Listen closely. It has teeth and turns inside a lock. What’s behind me?
- **Flame** · Listen closely. It dances when you light a match. What’s behind me?
- **Heart** · Listen closely. Two lobes, one point. It beats under your ribs. What’s behind me?
- **Crown** · Listen closely. A little palace of points, fit for a queen’s head. What’s behind me?
- **Spiral** · Listen closely. A curling line. Follow it to the center. What’s behind me?

### Moth

`graphogram/club-bank.js#L399-L458`

- **Greeting** · There you are. You found my favourite light.
- **Story** · Up close, every window is an invitation.
- **Dare** · Wave to me as if we met in a dream.

- **Moon** · In the light. A silver crescent. Something took a bite out of the night. What’s behind me?
- **Star** · In the light. Five sharp points. Make a wish before it falls. What’s behind me?
- **Eye** · In the light. It has a pupil but it never goes to school. What’s behind me?
- **Key** · In the light. It has teeth and turns inside a lock. What’s behind me?
- **Flame** · In the light. It dances when you light a match. What’s behind me?
- **Heart** · In the light. Two lobes, one point. It beats under your ribs. What’s behind me?
- **Crown** · In the light. A little palace of points, fit for a queen’s head. What’s behind me?
- **Spiral** · In the light. A curling line. Follow it to the center. What’s behind me?

### Coil

`graphogram/club-bank.js#L465-L524`

- **Greeting** · I was just thinking of you. Tomorrow.
- **Story** · The last person on this line was my own echo.
- **Dare** · Draw a circle in the air. Can you find the beginning?

- **Moon** · Here it comes. A silver crescent. Something took a bite out of the night. What’s behind me?
- **Star** · Here it comes. Five sharp points. Make a wish before it falls. What’s behind me?
- **Eye** · Here it comes. It has a pupil but it never goes to school. What’s behind me?
- **Key** · Here it comes. It has teeth and turns inside a lock. What’s behind me?
- **Flame** · Here it comes. It dances when you light a match. What’s behind me?
- **Heart** · Here it comes. Two lobes, one point. It beats under your ribs. What’s behind me?
- **Crown** · Here it comes. A little palace of points, fit for a queen’s head. What’s behind me?
- **Spiral** · Here it comes. A curling line. Follow it to the center. What’s behind me?

### Blind Spot · shared replies

- I can’t see behind you. Move your seat a little farther from mine.
- That’s the one. Now, what’s behind you?
- Try another one. Look just above my head.
- We make a good pair. Let’s try another spot.

`graphogram/agents.js#L30-L36`

### Blind Spot · exchange and result

- Want to play Blind Spot? Tell me what’s behind me.
- I see {symbol} behind you.
- I think I have {symbol} behind me.
- Look at the wall behind {seat}. Try another symbol.
- That isn’t behind you. Try again.
- What’s behind {seat}?
- Use the clue. What’s behind you?
- Ask your partner. What’s behind you?
- Matched! {seat} has {symbol}. You have {symbol}.
- All eight found. The walls have no secrets left.

`graphogram/club.js#L599-L647`

## 2. Sherlock Hmmms

### Midnight Murder

Shared props · hat · pipe · lens · knife. The first six rooms use Killer / Innocent and the common voting prompt. The other eight supply their own roles, question and verdicts.

`sherlock-hums/scenes.mjs#L46` · `sherlock-hums/scenes.mjs#L41-L45` · `sherlock-hums/playbill.js#L54-L69`

#### Music room

A guest killed the pianist at midnight.

Props · rose · watch · `sherlock-hums/scenes.mjs#L24`

#### Dressing room

A guest stabbed the magician backstage.

Props · comb · ticket · `sherlock-hums/scenes.mjs#L25`

#### Opera house

A guest poisoned the tenor before his high note.

Props · fan · rose · `sherlock-hums/scenes.mjs#L26`

#### Observatory

The astronomer died before she could name the new star.

Props · glass · watch · `sherlock-hums/scenes.mjs#L27`

#### Glasshouse

The botanist was found under the night-blooming orchid.

Props · apple · cup · `sherlock-hums/scenes.mjs#L28`

#### Dead letter office

The postmaster died with an unmailed confession in his hand.

Props · pencil · letter · `sherlock-hums/scenes.mjs#L29`

#### The Queen Is Dead

The queen was poisoned in the nursery. Every passing ant swaps a note.

Props · apple · letter · `sherlock-hums/scenes.mjs#L33` · `sherlock-hums/scenes.mjs#L19`

- **Poisoner / Worker** · Who doctored the honeydew?
- **Caught** · The nurse scrapes the last poison off the egg.
- **Escaped** · The new queen asks for the same breakfast.

#### Tea Through the Window

The hostess is dead. The tea came through the window. The hand never went back out.

Props · cup · fan · `sherlock-hums/scenes.mjs#L34` · `sherlock-hums/scenes.mjs#L8`

- **Killer / Caller** · Who poured the last cup?
- **Caught** · The gardener identifies the glove.
- **Escaped** · The house rings for more hot water.

#### The Missing Coast

Somewhere between Lisbon and Tangier, a spy copied a treaty map. A fishing village hangs in the balance.

Props · letter · watch · `sherlock-hums/scenes.mjs#L35` · `sherlock-hums/scenes.mjs#L12`

- **Spy / Delegate** · Who copied the map?
- **Caught** · The captain holds the film up to daylight.
- **Escaped** · By dawn the village changes countries.

#### Seven Seconds of Dark

The keeper was pushed between flashes. His daughter saw a sleeve.

Props · cup · watch · `sherlock-hums/scenes.mjs#L36` · `sherlock-hums/scenes.mjs#L6`

- **Killer / Visitor** · Who pushed the keeper?
- **Caught** · His daughter recognizes the cuff.
- **Escaped** · The sea gives back one shoe.

#### Diplomatic Fruit

Two embassies claim the same apple. Someone swallowed the microfilm inside it.

Props · apple · glass · `sherlock-hums/scenes.mjs#L37` · `sherlock-hums/scenes.mjs#L13`

- **Courier / Official** · Who ate the dispatch?
- **Caught** · The courier asks for water and a lawyer.
- **Escaped** · Both ambassadors are served the core.

#### A Private Moon

During the eclipse someone flashed a submarine timetable across the strait.

Props · apple · glass · `sherlock-hums/scenes.mjs#L38` · `sherlock-hums/scenes.mjs#L7`

- **Agent / Observer** · Who signalled the fleet?
- **Caught** · The fleet receives a correction.
- **Escaped** · Every submarine surfaces at once.

#### Dead Air

A missing anchor just read tomorrow’s obituaries. Someone here spliced the tape.

Props · pencil · letter · `sherlock-hums/scenes.mjs#L39` · `sherlock-hums/scenes.mjs#L14`

- **Forger / Crew** · Who cut the tape?
- **Caught** · A studio light reveals the seam.
- **Escaped** · The anchor begins reading your names.

#### The Crow Inquest

The bellringer hangs from an oak with a feather under his tongue.

Props · cup · knife · `sherlock-hums/scenes.mjs#L40` · `sherlock-hums/scenes.mjs#L9`

- **Killer / Mourner** · Who silenced the bells?
- **Caught** · The crows give back the rope.
- **Escaped** · The village wakes to a thirteenth chime.

### Alibis and witness letters

- Seal your alibis
- Fake an alibi.
- Show your alibi.
- I had the {detail} {prop}.
- Only one {prop}. It was {detail}.
- Question the pair. Tap the killer.
- Caught
- Wrong guest
- Tie · culprit escapes
- {player} did it.

`sherlock-hums/playbill.js#L54-L69`

- brass key / silver key
- lace glove / leather glove
- red rose / white rose
- ivory cane / ebony cane
- gold watch / steel watch
- silk fan / paper fan
- striped scarf / plain scarf
- ruby ring / pearl ring

`sherlock-hums/murder.mjs#L6-L14`

### The Queen Is Dead · notes exchanged on the trail

Before an alibi, the colony can pass a scent clue. After a claim, the note can read “I carried the {detail} {prop}.”

- There was sugar on the queen’s tongue.
- The guard changed shifts early.
- The royal nursery was locked from outside.
- The honeydew smelled bitter.
- Follow the missing worker.
- Someone erased the scent trail.
- I counted one extra egg.
- Nobody checked the roots.

`sherlock-hums/colony.mjs#L42` · `sherlock-hums/murder.mjs#L96`

### The Missing Hum · truth or dare catalogue

This additional case deck is present in the shared engine. The Game Deck entrance opens Midnight Murder. These cards belong to the separate mystery format and do not appear in the standard murder deal.

`sherlock-hums/show.js#L23-L25` · `sherlock-hums/playbill.js#L5-L12` · `sherlock-hums/engine.mjs#L109-L144`

### The Missing Hum

`sherlock-hums/cases.mjs#L3-L34` · `sherlock-hums/standins.mjs#L37-L38`

At 2:13 someone unscrewed the hum from the hotel fridge. For the first time in its life, the butter could hear itself think. Who took the hum?

#### Suspects and evidence

**Mona Melt** · I was in the lift teaching it to yodel. **Evidence** · The lift camera shows Mona Melt conducting a high E at 2:13. Mona is clear.

**Dr. Loaf** · I was getting my pores counted at the spa. **Evidence** · A full-body scan places Dr. Loaf at the spa at 2:13. All 608 pores accounted for.

**Velvet Joe** · I was asleep in the lobby piano. **Evidence** · The piano tuner found Velvet Joe snoring under middle C at 2:13. Joe is clear.

**Pip** · I was up on the roof flying a fitted sheet. **Evidence** · A weather balloon photographed Pip on the roof at 2:13, tangled in elastic. Pip is clear.

#### Truth and stand-in reply

- Which household noise would you miss if it vanished? **Reply** · A spoon taking a bath in tea.
- What would your fridge say about you in a job reference? **Reply** · Reliable. Always shows up at three in the morning.
- What tiny sound makes you disproportionately furious? **Reply** · A fork trying to leave a plate.
- Which food do you secretly think has a voice? Give us a line. **Reply** · Mustard. It keeps asking if I’m sure.

#### Dare and stand-in reply

- Audition for the vacant job of fridge hum. Give us two settings. **Reply** · Brrrr. Brrrooooo. That second one costs extra.
- Play the butter hearing its very first thought. **Reply** · Wait. I’m the one who’s salty?
- Sell us a tiny jar of silence. Explain the rattling. **Reply** · It only rattles when it thinks you’ve left.
- Leave the missing hum a voicemail. Try to sound casual. **Reply** · Hey, hum. No rush. The whole kitchen is awake.

#### Twists

- Halfway through, realize the fridge can hear you.
- Deliver the last word as a tiny opera.
- Act as if you are slowly freezing solid.
- Address the butter as “Your Honour.”

### The Moon Is an Onion

`sherlock-hums/cases.mjs#L38-L69` · `sherlock-hums/standins.mjs#L41-L42`

At the first howl, a hand slipped through the opera backdrop and swapped the moon for an onion. Six wolves are weeping in harmony. Whose hand came through the sky?

#### Suspects and evidence

**Fifi Felt** · Both my hands were inside the horse. **Evidence** · At the first howl, the puppet camera shows both of Fifi Felt’s hands working the horse. Fifi is clear.

**Mr. Brine** · I was playing a very difficult chord. **Evidence** · The pit film shows all ten of Mr. Brine’s fingers on the keys through the howl. He is clear.

**Dot Lux** · I was holding two spotlights in the balcony. **Evidence** · A balcony photo catches Dot Lux gripping both lamps at the howl. Dot is clear.

**Aunt Plum** · I was being fitted for porcelain gloves. **Evidence** · The dresser confirms both of Aunt Plum’s hands were in plaster until the second howl. She is clear.

#### Truth and stand-in reply

- What ridiculous thing could make you cry on cue? **Reply** · Seeing one tiny sock on a washing line.
- Which vegetable would you cast as a romantic lead? Why? **Reply** · The leek. Tall, elegant, wears layers.
- What ordinary object looks magnificent in the right light? **Reply** · Even my colander looks holy.
- Which song would you teach a wolf on its first day? **Reply** · A single high A. The rest is lung.

#### Dare and stand-in reply

- Give the moon a terrible performance review. **Reply** · Too many nights off. We’ve hired a bulb.
- Teach a wolf to cry more quietly without hurting its feelings. **Reply** · Awooo… smaller please. Try a lowercase wolf.
- Announce an eclipse sponsored by soup. **Reply** · Tonight the sun goes down in bisque.
- Accept an award for your work as the back half of a horse. **Reply** · I owe it all to the front half.

#### Twists

- Give your eyebrows the leading role.
- Let one very small howl escape.
- Pause for applause that never comes.
- Make the last line a secret for the back row.

### The Tide Wants a Kiss

`sherlock-hums/cases.mjs#L73-L104` · `sherlock-hums/standins.mjs#L45-L46`

At noon someone wore the mayor’s face to city hall and married the entire town to the sea. The tide is here for its honeymoon. Who wore the mayor’s face?

#### Suspects and evidence

**Nico Knot** · I was posing for a stamp at the post office. **Evidence** · The noon stamp portrait shows Nico Knot at the post office, wearing his own face. Nico is clear.

**Pearl** · I was in the aquarium counting eels. **Evidence** · The aquarium livestream shows Pearl in the eel tank at noon. Pearl is clear.

**Pat Pending** · I was upside down at the dentist. **Evidence** · A noon dental X-ray puts Pat Pending across town with a mouthful of coins. Pat is clear.

**Count Slosh** · I was on the ferry christening a new gull. **Evidence** · The captain saw Count Slosh on the ferry at noon, ten miles offshore. The Count is clear.

#### Truth and stand-in reply

- What would you put on a wedding registry for the sea? **Reply** · A bathmat. Two if we’re close.
- What is your easiest facial expression to fake? **Reply** · Delight at a very small gift.
- Which tiny civic duty would you enjoy having absolute power over? **Reply** · I’d decide which benches get sunsets.
- What pet name would you give the ocean in private? **Reply** · My little salty blanket.

#### Dare and stand-in reply

- Explain to a wave why the town needs some space. **Reply** · Darling, you’ve been in our basement all week.
- Demonstrate how to take off a borrowed face and fold it neatly. **Reply** · Peel at the chin. Fold along the smile.
- Give a wedding toast on behalf of the drains. **Reply** · Dear drains, may your children always find the ocean.
- Play a gull trying to keep a secret at a wedding. **Reply** · Nobody told me a thing. SQUAWK. Especially the mayor.

#### Twists

- Raise your chin as the water rises.
- Keep having to straighten your imaginary moustache.
- Let the word “moist” slip out at the worst possible moment.
- Treat the camera as the love of your life.

### Eight Seconds Forever

`sherlock-hums/cases.mjs#L108-L139` · `sherlock-hums/standins.mjs#L49-L50`

At midnight someone leaned into the DJ booth and pressed REPEAT. We’ve been living through the last eight seconds of prom for a week. Who trapped us in the last dance?

#### Suspects and evidence

**Bea Minor** · I was in the photo booth proposing to myself. **Evidence** · A midnight photo strip catches Bea Minor in the photo booth saying yes to herself. Bea is clear.

**Gus Glitter** · I was stuck inside the disco ball. **Evidence** · The ceiling camera shows Gus Glitter waving from inside the sealed disco ball at midnight. Gus is clear.

**Dolly Delay** · I was outside reversing a very long limo. **Evidence** · The dashcam places Dolly Delay at the wheel three blocks away at midnight. Dolly is clear.

**The Twins** · We were sharing a jacket at the coat check. **Evidence** · The coat clerk zipped The Twins into one jacket at midnight and heard both complain. Both are clear.

#### Truth and stand-in reply

- What eight seconds of an ordinary day would you happily repeat? **Reply** · Eight seconds of Mum laughing. She snorts on seven.
- What is your signature move when you forget how to dance? **Reply** · I look for my keys in both pockets.
- Which word gets stranger the more you say it? **Reply** · Spoon. Spoooon. It’s gone.
- What would you name a perfume that smells like a school dance? **Reply** · Eau de Folding Chair.

#### Dare and stand-in reply

- Get stuck in a loop while trying to say goodbye. **Reply** · Goodbye darling, goodb— Goodbye darling, goodb—
- Perform the last dance using only your face. **Reply** · First the left brow. Now the entire forehead.
- Give a pep talk to a disco ball that wants to come down. **Reply** · You’re doing beautifully. Look at all your little moons.
- Announce the end of time over a very bad school intercom. **Reply** · Attention. Time will end at the sound of the bzzzzzt.

#### Twists

- Repeat one word three times, getting older each time.
- Start in slow motion and finish in a rush.
- Pretend you know exactly what everyone will say next.
- Wind yourself back to your opening pose.

#### Common case narration

- You’re in the hot seat.
- {player} has the floor.
- Will it be truth or dare? Watch for a chance to meddle.
- Three alibis check out. Read the case file, then vote for the suspect still in doubt.
- The culprit was {suspect}.
- {suspect} did it.
- Their alibi fell apart. The other three were accounted for.

`sherlock-hums/ui.js#L150-L176` · `sherlock-hums/engine.mjs#L143`

### Shared cast and voice cues

The same recorded cast supplies stand-ins to several productions. Greetings and stage calls depend on the active format. Midnight Murder suppresses automatic voice announcements.

- **Rook · Informer** · I clap for a living.
- **Cipher · Sleuth** · I distrust the butter.
- **Hiss · Mimic** · I can hear a crooked note.
- **Vice · Siren** · Even my silence has vibrato.
- **Sable · Saboteur** · I object to the next question.
- **Slate · Witness** · If I whisper, the walls lean in.
- **Wick · Double agent** · I distrust the butter.

`sherlock-hums/cast-names.js#L1-L6` · `sherlock-hums/standins.mjs#L24` · `sherlock-hums/voices.js#L4-L15` · `sherlock-hums/show.js#L149-L183`

- **Moth · Producer** · Welcome. I have a role for you.
- **Moth · Host** · Truth or dare? You may always pass.
- **Coil · Provocateur** · The plot just thickened.
- **Velvet · Judge** · The ballot is yours.
- **Velvet · Judge** · The case is closed.

`sherlock-hums/show.js#L73` · `sherlock-hums/show.js#L106`

#### Classic presentation · advisor and chorus texts

These lines belong to the classic presentation. Game Deck’s wireframe interface hides these advisor lines and chorus subtitles.

- **Coil** · Make one person believe you, then change sides.
- **Velvet** · Try the same phrase twice, once almost inaudibly.
- **Moth** · Draw the pitches with one finger as you hear them.
- **Moth** · Turn the last answer into the first word of yours.
- **Moth** · Three facts, four suspects. Whose alibi still needs a witness?
- **Moth** · Put your private clue into the very last word.
- **Moth** · Applaud once if they make you believe it.

`sherlock-hums/show.js#L516-L529`

- **recognition** · We know that voice.
- **suspicion** · Someone here is humming a lie.
- **revolt** · We refuse the next instruction.
- **grief** · We miss the mouth we used to have.
- **wonder** · Is that what a human sounds like?

`sherlock-hums/show.js#L74` · `sherlock-hums/show.js#L322`

## 3. Witches Brew

Game Deck opens the external [Witches Brew instrument](https://morphazoid.com/witch.html). Its [public controller](https://morphazoid.com/src/instruments/witch/witch-app.js) gives gestures for stirring, bending fingers and plucking the web. I found no dialogue model request in the controller. This appendix does not reproduce the external instrument.

`playtest/witches-brew.html#L2-L4`

## 4. Green Screen

Players supply the dialogue. The local collection is a set and wardrobe library, without a scripted scene deck.

`playtest/green-stage.mjs#L1-L17`

## 5. Semantic Systems

Sample line · We found the moon in the river.

The performance cues are tags for the scene. Both the local rules and optional model work within this vocabulary.

- **Tone** · neutral · calm · joy · tension · wonder · sorrow · anger
- **Intent** · tell · ask · invite · refuse · promise · warn
- **Story** · pause · arrival · conflict · discovery · loss · reunion · departure

`playtest/semantic.html#L57` · `playtest/semantic-scene.mjs#L1-L13`

## 6. Charades

Act without words. `playtest/charades.js#L37`

The house deck contains 72 prompts. A custom-deck example reads “Give a fish a haircut”.

`playtest/charades.html#L60`

### Cards 1–12

`playtest/charades-deck.js#L3-L14`

- Thread a needle on a moving train
- Peel a very stubborn banana
- Fold a fitted sheet
- Catch a runaway hat
- Bake a birthday cake
- Get a ring off your finger
- Build a snowman
- Assemble a tent in a storm
- Untangle a necklace
- Carry a sleeping baby upstairs
- Change a light bulb
- Walk a dog that walks you

### Cards 13–24

`playtest/charades-deck.js#L15-L26`

- Hide a yawn in a meeting
- Unwrap a noisy snack in a cinema
- Serve soup on a rocking boat
- Hail a taxi in the rain
- Win a staring contest
- Take a group photo
- Brush a crocodile’s teeth
- Swat a mosquito at bedtime
- Teach a penguin to fly
- Walk like a flamingo
- Feed a giraffe from a car
- Give a cat a bath

### Cards 25–36

`playtest/charades-deck.js#L27-L38`

- Train a squirrel to dance
- Catch a frog in a kitchen
- Ride a galloping horse
- Escape a swarm of bees
- Be a crab learning ballet
- Trim a lion’s mane
- Chase a ball as a puppy
- Be a butterfly leaving a cocoon
- Copy a parrot
- Turn into a chicken
- Be a shark circling a snack
- Be an octopus playing drums

### Cards 37–48

`playtest/charades-deck.js#L39-L50`

- Conduct a tiny orchestra
- Audition for a silent movie
- Sing opera in the shower
- Play a violin with a broken string
- Teach a dance class
- Tune a piano
- Juggle hot potatoes
- Escape a glass box
- Paint a self-portrait
- Perform a disappearing trick
- Take a very long bow
- DJ at a wedding

### Cards 49–60

`playtest/charades-deck.js#L51-L62`

- Play an invisible harp
- Tell a ghost story by flashlight
- Make a clay pot
- Direct a movie stunt
- Sketch a moving target
- Carve a pumpkin
- Get stuck in slow motion
- Make a sandwich in space
- Open a door on the ocean floor
- Float away with a balloon
- Turn into a washing machine
- Catch a falling star

### Cards 61–72

`playtest/charades-deck.js#L63-L74`

- Trip over an invisible step
- Shrink inside your clothes
- Blow up a giant bubble
- Fight a shadow that moves first
- Bounce on the moon
- Hold up a collapsing ceiling
- Ride a very slow roller coaster
- Deliver a message to a giant
- Ride a bike underwater
- Repair a robot’s elbow
- Climb a tower of jelly
- Wake up as a thunderstorm

## 7. Dunno

### Alec Tribeck · Neptune

- Alec Tribeck here, from Neptune. My planet takes 165 years to go around the Sun. I’ll give you 30 seconds.
- Question {number} coming in from the outer planets.
- The answer is {answer}. {aside}

`playtest/trivia.js#L46-L56`

### Scripted asides

A paired model can write the aside using the question and correct answer. These eight lines cover offline play and failures.

- Triton confirms. The signal arrives backwards, naturally.
- I have sent the answer to Earth. Expect it after lunch.
- I learned that one from a very patient cloud.
- A point here lasts a hundred and sixty-five Earth years.
- My rings are picking up applause.
- I can hear the other planets checking their notes.
- That answer came through a very long blue wire.
- The sea of ice below me has fallen completely silent.

`playtest/trivia-deck.js#L44-L51` · `playtest/trivia.js#L27-L41`

### Question deck and answer key

The correct option appears in bold. Play shuffles the options.

#### Questions 1–6

`playtest/trivia-deck.js#L5-L10`

**1** · What is Neptune’s largest moon?
**Triton** · Europa · Titan · Phobos

**2** · One year on Neptune lasts about how many Earth years?
**165** · 24 · 77 · 873

**3** · Which probe flew past Neptune in 1989?
**Voyager 2** · Voyager 1 · Mariner 4 · Galileo

**4** · About how long is one rotation of Neptune?
**16 hours** · 24 hours · 165 days · 4 minutes

**5** · Neptune gets its name from the Roman god of what?
**The sea** · War · The harvest · The sun

**6** · Which planet has the largest diameter in our solar system?
**Jupiter** · Neptune · Earth · Saturn

#### Questions 7–12

`playtest/trivia-deck.js#L11-L16`

**7** · Which planet is second from the Sun?
**Venus** · Earth · Mercury · Mars

**8** · Which planet sits between Earth and Jupiter in orbital order?
**Mars** · Venus · Uranus · Neptune

**9** · Starting at the Sun, which planet comes after Saturn?
**Uranus** · Neptune · Jupiter · Mars

**10** · How many planets orbit our Sun?
**8** · 5 · 7 · 10

**11** · Which number is a perfect square?
**81** · 83 · 90 · 96

**12** · How many edges does a cube have?
**12** · 6 · 8 · 16

#### Questions 13–18

`playtest/trivia-deck.js#L17-L22`

**13** · What is the sum of the angles in a flat triangle?
**180°** · 90° · 270° · 360°

**14** · How many sides does a regular pentagon have?
**5** · 4 · 6 · 8

**15** · How many quarter notes fit into three whole notes?
**12** · 3 · 4 · 16

**16** · What fraction of a minute is 20 seconds?
**One third** · One half · One quarter · One fifth

**17** · What is the smallest prime number?
**2** · 0 · 1 · 3

**18** · Which is the Roman numeral for 50?
**L** · X · V · C

#### Questions 19–24

`playtest/trivia-deck.js#L23-L28`

**19** · Which is a palindrome?
**Radar** · Radius · Radio · Radioactive

**20** · Which word is an anagram of LISTEN?
**Silent** · Titles · Lesson · Little

**21** · Which instrument has black and white keys and foot pedals?
**Piano** · Cello · Flute · Trumpet

**22** · Which instrument is normally played with a bow?
**Viola** · Clarinet · Oboe · French horn

**23** · What do musicians call a gradual increase in volume?
**Crescendo** · Adagio · Staccato · Vibrato

**24** · Which chess piece moves in an L shape?
**Knight** · Bishop · Queen · Rook

#### Questions 25–30

`playtest/trivia-deck.js#L29-L34`

**25** · Which chess piece can move diagonally but never horizontally?
**Bishop** · King · Queen · Rook

**26** · Which capital city lies on the Seine?
**Paris** · Madrid · Tokyo · Lima

**27** · Which country includes the island of Sicily?
**Italy** · Spain · Greece · France

**28** · What is the capital of Japan?
**Tokyo** · Kyoto · Osaka · Sapporo

**29** · Which continent contains the Sahara Desert?
**Africa** · Asia · Australia · South America

**30** · Which of these is a mammal?
**Dolphin** · Shark · Penguin · Octopus

#### Questions 31–36

`playtest/trivia-deck.js#L35-L40`

**31** · How many legs does an adult spider normally have?
**8** · 4 · 6 · 10

**32** · What do caterpillars become?
**Moths or butterflies** · Beetles · Ants · Frogs

**33** · Which element has the chemical symbol Au?
**Gold** · Silver · Aluminium · Copper

**34** · Which gas makes up most of Earth’s atmosphere?
**Nitrogen** · Oxygen · Argon · Carbon dioxide

**35** · What do we call a change from liquid to gas?
**Vaporization** · Freezing · Condensation · Melting

**36** · Which is the chemical formula for water?
**H₂O** · CO₂ · NaCl · O₂

## 8. Improv Studio

These 48 original exercise cards are grouped by the traditions named in the source. Each card pairs a group rule with a solo version and a written offer. The Understudy in outta body uses the same library.

The exercise text can also supply context to an optional model. The offers printed below are the built-in script. Five special exercises override their stored opening with the cycles printed after the cards.

`sherlock-hums/lab/improv-cards.mjs#L1-L4` · `sherlock-hums/lab/improv.js#L90-L96` · `sherlock-hums/lab/improv.js#L152` · `sherlock-hums/lab/improv.js#L175-L188`

### After Viola Spolin

#### 1 · The Heavy Envelope

Space · 2+ · `sherlock-hums/lab/improv-cards.mjs#L5`

- **Group** · Pass an invisible envelope through the frame. Keep its weight exact. Change one property each time it comes back.
- **Solo** · Open a letter that gets heavier with every sentence.
- **Offer** · I signed for that letter yesterday. Why is it still getting heavier?

#### 2 · No Leader

Attention · 2+ · `sherlock-hums/lab/improv-cards.mjs#L6`

- **Group** · Mirror slow movements. Let the lead change hands without a signal. Try to stop at the same instant.
- **Solo** · Move one hand. Let the other lag by a breath. Make the delay almost disappear.
- **Offer** · Slow down until I cannot tell which of us moved first.

#### 3 · Where Was It?

Memory · 2+ · `sherlock-hums/lab/improv-cards.mjs#L7`

- **Group** · Build an invisible kitchen. Use each object where the last person left it. Make dinner together.
- **Solo** · Make tea twice. On the second pass, find each object by touch.
- **Offer** · You left the milk somewhere impossible. Find it again.

#### 4 · The Third Sound

Listening · 3+ · `sherlock-hums/lab/improv-cards.mjs#L8`

- **Group** · Two actors make the quiet sounds of a place. A third enters and uses what they hear. Rotate.
- **Solo** · Make the sounds of a laundrette. Enter as someone who slept there.
- **Offer** · I can hear something knocking from inside the machine.

#### 5 · Invisible Architect

Space · 2+ · `sherlock-hums/lab/improv-cards.mjs#L9`

- **Group** · Find the walls by touch. A partner enters the same room and discovers a new exit.
- **Solo** · Find the walls of a lift. One is inching inwards.
- **Offer** · I have the plans here. There is no door on that wall.

#### 6 · A Different Alphabet

Gibberish · 2+ · `sherlock-hums/lab/improv-cards.mjs#L10`

- **Group** · Warn a partner in invented words. They demonstrate what they heard. Adjust until the warning lands.
- **Solo** · Explain how to silence an alarm clock in an invented language.
- **Offer** · I understand the warning. I need to know how long I have.

#### 7 · Only the Work

Focus · 2+ · `sherlock-hums/lab/improv-cards.mjs#L11`

- **Group** · Share a precise task through an awkward conversation. Stop when the work is done.
- **Solo** · Sew on a button while rehearsing a resignation.
- **Offer** · Keep sewing. I have been asked to offer you my job.

#### 8 · The Vanishing Detail

Observation · 2+ · `sherlock-hums/lab/improv-cards.mjs#L12`

- **Group** · Freeze. One person looks away while the other changes a small detail. Restore the first image together.
- **Solo** · Pose, change three things and try to return exactly to the first pose.
- **Offer** · I saw you change one detail. Can you hide the other two?

#### 9 · One Continuous Object

Transformation · 2+ · `sherlock-hums/lab/improv-cards.mjs#L13`

- **Group** · Change a mimed object into another without stopping. Your partner must use it before changing it again.
- **Solo** · Turn a handkerchief into a bird, a kettle and a hotel key.
- **Offer** · I still need that object. Give it back in a different form.

### After Augusto Boal

#### 10 · The Waiting Room

Image theatre · 3+ · `sherlock-hums/lab/improv-cards.mjs#L14`

- **Group** · Pose as people waiting. Show who controls the wait. Change one position and read the new picture.
- **Solo** · Make three portraits of the person holding the only key.
- **Offer** · The person with the key has just joined the queue.

#### 11 · A Fairer Table

Power · 2+ · `sherlock-hums/lab/improv-cards.mjs#L15`

- **Group** · Freeze a meeting where only one person gets a say. Find a movement into a second image of equal participation.
- **Solo** · Play both sides of a meeting where only one microphone works.
- **Offer** · Give the quietest person control of the microphone.

#### 12 · Reopen the Scene

Forum theatre · 3+ · `sherlock-hums/lab/improv-cards.mjs#L16`

- **Group** · Act out a fictional unfair rule. A witness takes over the affected role and tries a new action. Keep the obstacle believable.
- **Solo** · Play a customer refused entry. Try asking for a witness, then a written reason.
- **Offer** · I can make one exception. Who else would it leave outside?

#### 13 · The Rule Nobody Said

Discovery · 3+ · `sherlock-hums/lab/improv-cards.mjs#L17`

- **Group** · Two people enforce a custom by gesture. A visitor tries to join. Discuss whose needs the custom serves.
- **Solo** · In this library only standing readers get books. Try changing the rule.
- **Offer** · The rule was my idea. Show me who it leaves out.

#### 14 · Three Possible Tomorrows

Alternatives · 3+ · `sherlock-hums/lab/improv-cards.mjs#L18`

- **Group** · Freeze at a difficult decision. Each actor shows one next image. Play out the least familiar one.
- **Solo** · A park is closing. Pose as a child, a gardener and the person with the lock.
- **Offer** · The lock has broken. Who gets to decide now?

#### 15 · Who Gets the Frame?

Visibility · 2+ · `sherlock-hums/lab/improv-cards.mjs#L19`

- **Group** · One actor occupies the foreground. Another finds a way to be seen. Repeat with a change to the space itself.
- **Solo** · Try three ways to share a tiny stage with an imaginary orchestra.
- **Offer** · Make a space for me without leaving the frame.

#### 16 · The Machine Decides

Ensemble · 3+ · `sherlock-hums/lab/improv-cards.mjs#L20`

- **Group** · Build a machine from sounds and gestures. Change one rhythm. Find a way to keep every part contributing.
- **Solo** · Make a factory with both hands and your voice. Give one part a rest.
- **Offer** · The belt is jammed. Keep the other parts working.

#### 17 · Read the Image

Perspective · 3+ · `sherlock-hums/lab/improv-cards.mjs#L21`

- **Group** · Two people form a still image. A witness lists visible facts. Offer two conflicting readings. Test each.
- **Solo** · Make a welcome gesture. Play it as a farewell by changing only distance.
- **Offer** · I saw a goodbye. Show me how it could be a welcome.

#### 18 · A Public Notice

Newspaper theatre · 2+ · `sherlock-hums/lab/improv-cards.mjs#L22`

- **Group** · Read a short public notice. A partner shows who is affected. Swap to try another perspective.
- **Solo** · Announce a bus cancellation as a driver, then a passenger.
- **Offer** · Repeat the notice from the point of view of the person reading it at midnight.

### After Keith Johnstone

#### 19 · The Borrowed Chair

Status · 2+ · `sherlock-hums/lab/improv-cards.mjs#L23`

- **Group** · Ask to borrow a chair twice. Change who owns the room using pauses, gaze and distance.
- **Solo** · Ask an empty chair for permission to sit. Let it become afraid of you.
- **Offer** · I am sorry, that chair has a reservation.

#### 20 · Status Seesaw

Status · 2+ · `sherlock-hums/lab/improv-cards.mjs#L24`

- **Group** · Start as a confident clerk and a hesitant customer. Reverse that relationship without changing jobs.
- **Solo** · Give a speech that starts as a command and ends as a request.
- **Stored offer · overridden** · Reverse the status without moving your feet.

#### 21 · Say It Again

Choices · 3+ · `sherlock-hums/lab/improv-cards.mjs#L25`

- **Group** · A director calls for a different line. Replace just the last sentence and keep playing. Rotate after three calls.
- **Solo** · Try three replies to “Why is my name on your suitcase?”
- **Offer** · Same circumstances. Give me a different answer.

#### 22 · The Small Promise

Story · 2+ · `sherlock-hums/lab/improv-cards.mjs#L26`

- **Group** · Make a small promise early. Let it cause a problem. Keep the promise just before the end.
- **Solo** · Promise to water a plant while its owner spends a year at sea.
- **Offer** · The plant has begun receiving mail in your name.

#### 23 · The Obvious Answer

Spontaneity · 2+ · `sherlock-hums/lab/improv-cards.mjs#L27`

- **Group** · Alternate ordinary answers to ordinary questions. Treat the first surprise as essential to the story.
- **Solo** · Explain breakfast. Follow the first detail that surprises you.
- **Offer** · Which part would a stranger find impossible to believe?

#### 24 · A Minor Disaster

Narrative · 2+ · `sherlock-hums/lab/improv-cards.mjs#L28`

- **Group** · Establish a routine. Break it with one small change. Every response makes the change more important.
- **Solo** · Your usual train arrives carrying your furniture. Begin with the smallest inconvenience.
- **Offer** · The train has arrived with your front door. Someone is knocking.

#### 25 · Bring It Back

Reincorporation · 2+ · `sherlock-hums/lab/improv-cards.mjs#L29`

- **Group** · Mention a stray object. Ignore it for four exchanges. Make it solve the final problem.
- **Solo** · Mention a broken umbrella in your opening. Give it the last word.
- **Offer** · Bring back the first object. Let it settle our argument.

#### 26 · Friendly Challenge

Team play · 4+ · `sherlock-hums/lab/improv-cards.mjs#L30`

- **Group** · One pair proposes a constraint. Both pairs try it for thirty seconds. Each team names a gift from the other.
- **Solo** · Play a reunion twice. First allow only whispers, then only questions.
- **Offer** · Keep the scene. Change which team makes the offer.

#### 27 · The Generous Entrance

Offers · 3+ · `sherlock-hums/lab/improv-cards.mjs#L31`

- **Group** · Two actors start a routine. Enter with a useful offer. Leave as soon as the pair has a new direction.
- **Solo** · Enter a wedding carrying a spare wedding. Explain who ordered it.
- **Offer** · One more entrance. Bring the person who ordered it.

### Classroom games

#### 28 · Questions Only

Language · 2+ · `sherlock-hums/lab/improv-cards.mjs#L32`

- **Group** · Each line is a question that advances the scene. Use the first statement as the next location.
- **Solo** · Question an empty fridge about a missing cake.
- **Stored offer · overridden** · What did you hear when the lights went out?

#### 29 · One Word Each

Listening · 2+ · `sherlock-hums/lab/improv-cards.mjs#L33`

- **Group** · Build a story a word at a time. Either player can end a sentence. Finish when somebody makes a choice.
- **Solo** · Alternate one word of yours with an offer from the understudy.
- **Stored offer · overridden** · together

#### 30 · The Alphabet Door

Language · 2+ · `sherlock-hums/lab/improv-cards.mjs#L34`

- **Group** · Start successive lines with successive letters. Play eight lines. Let difficult letters interrupt the scene.
- **Solo** · Start at M. Explain why a guest must sleep in the lobby.
- **Stored offer · overridden** · Begin at M.

#### 31 · Other Hands

Coordination · 2+ · `sherlock-hums/lab/improv-cards.mjs#L35`

- **Group** · One actor speaks while a partner supplies hands in a second frame. Accept whatever those hands show.
- **Solo** · Give instructions. Make your hands misunderstand one word each time.
- **Offer** · Your hands have discovered a small animal. Keep presenting.

#### 32 · Expert Witness

Justification · 2+ · `sherlock-hums/lab/improv-cards.mjs#L36`

- **Group** · Interview an expert on a ridiculous subject. Every question adds a fact they must explain.
- **Solo** · Explain why the moon needs a second shift of cleaners.
- **Offer** · Why has the moon submitted a travel claim?

#### 33 · Half the Time

Compression · 2+ · `sherlock-hums/lab/improv-cards.mjs#L37`

- **Group** · Play a thirty-second scene. Replay it in fifteen, then seven seconds. Preserve the decision.
- **Solo** · Pack for a trip you never wanted. Cut the scene in half twice.
- **Offer** · Halve the time. Keep the final decision.

#### 34 · Freeze and Replace

Transformation · 3+ · `sherlock-hums/lab/improv-cards.mjs#L38`

- **Group** · A witness calls freeze and copies one player’s pose. Start a new scene that changes the meaning of the pose.
- **Solo** · Freeze while fishing. Keep the pose and begin conducting an orchestra.
- **Offer** · Freeze. What else could this position mean?

#### 35 · The Dubbing Booth

Voice · 2+ · `sherlock-hums/lab/improv-cards.mjs#L39`

- **Group** · Mouth a silent scene while a partner supplies dialogue. Swap at the first shared laugh or after thirty seconds.
- **Solo** · Argue silently with a lamp. Replay it with both voices.
- **Offer** · I will supply the voice. Let the lamp get the last word.

#### 36 · Change the Forecast

Genre · 2+ · `sherlock-hums/lab/improv-cards.mjs#L40`

- **Group** · Deliver a fictional forecast. A partner changes the genre every two lines. Preserve the weather and place.
- **Solo** · Deliver a snowfall as a wedding toast, a confession and a sports final.
- **Stored offer · overridden** · A wedding toast.

### Team challenges

#### 37 · The Wrong Exit

Frame relay · 2+ · `sherlock-hums/lab/improv-cards.mjs#L41`

- **Group** · Leave through one edge of your video as a character. Your partner enters through the opposite edge as the same person, ten years later. Trade until a gesture outlives its owner.
- **Solo** · Play a door attendant on their first and last day. Keep the same nervous habit.
- **Offer** · The new attendant has your old hands.

#### 38 · Mute Court

Silent evidence · 3+ · `sherlock-hums/lab/improv-cards.mjs#L42`

- **Group** · An umpire gives a charge. Two witnesses each have ten silent seconds to defend the accused. The umpire describes what they saw before choosing a witness. Rotate.
- **Solo** · Defend a library book using only your face. Then name the crime.
- **Offer** · You are charged with removing the last page.

#### 39 · Two Endings, One Breath

Compression · 4+ · `sherlock-hums/lab/improv-cards.mjs#L43`

- **Group** · Two pairs get the same opening sentence. Each pair plays until both actors have taken a breath to speak twice. Vote by holding up one or two fingers for the ending you would keep.
- **Solo** · Give the same apology twice. Once to get your job back and once to lose it.
- **Offer** · We never agreed on which of us was leaving.

#### 40 · Terms of Service

Negotiation · 2+ · `sherlock-hums/lab/improv-cards.mjs#L44`

- **Group** · Sell your partner an impossible object. After each promise they add a term. Accept three terms and close the sale, then trade places.
- **Solo** · Sell a machine for storing silence. Accept each condition from the understudy.
- **Offer** · It has to work underwater.

#### 41 · The Sound Jury

Sound · 3+ · `sherlock-hums/lab/improv-cards.mjs#L45`

- **Group** · One person hides an object outside the frame and makes a sound with it. Two contestants take turns playing a scene in which that sound is essential. The sound maker casts the deciding vote.
- **Solo** · Make a tiny sound offscreen. Perform the emergency it caused.
- **Offer** · Nobody has heard that noise since the wedding.

#### 42 · Camera One Is Missing

Status · 3+ · `sherlock-hums/lab/improv-cards.mjs#L46`

- **Group** · Two reporters cover a vanished landmark. A director calls the numbers of the cameras that still work. Only the actor on that camera can speak. Finish with a joint retraction.
- **Solo** · Cover the disappearance of a lighthouse. Cut between the mayor and the last tourist.
- **Offer** · The only camera left is in the lift.

#### 43 · Four Square Fugue

Counterpoint · 4+ · `sherlock-hums/lab/improv-cards.mjs#L47`

- **Group** · In pairs, make a three-second loop of a job. Let the other pair add a loop that changes what the job is. Change just one sound to turn the whole thing into a protest.
- **Solo** · Loop a factory job. Add a voice that turns it into a celebration.
- **Offer** · Those bells mean the machines have elected a new boss.

#### 44 · Borrow My Alibi

Memory · 2+ · `sherlock-hums/lab/improv-cards.mjs#L48`

- **Group** · A witness tells a four-line story. A rival retells it with one deliberate change. Win a point for naming the change in character. Swap for three rounds.
- **Solo** · Tell the story of a missing spoon. Retell it with one change that makes you look guilty.
- **Offer** · You said there were two spoons when we arrived.

#### 45 · Instant Translation

Gesture · 3+ · `sherlock-hums/lab/improv-cards.mjs#L49`

- **Group** · One player silently makes an appeal. Two interpreters give rival versions in ten seconds each. The speaker picks one and delivers its last line aloud.
- **Solo** · Ask for directions silently. Translate your gestures into a marriage proposal.
- **Offer** · The interpreter has accepted on my behalf.

#### 46 · The B Side

Reversal · 2+ · `sherlock-hums/lab/improv-cards.mjs#L50`

- **Group** · Deliver a toast together, one sentence each. At a raised hand, switch to a farewell using the same facts. First player to bring back the opening phrase calls the next occasion.
- **Solo** · Welcome a stranger. Give the same speech at their retirement.
- **Offer** · I have to give you back your key.

#### 47 · Under New Management

World building · 4+ · `sherlock-hums/lab/improv-cards.mjs#L51`

- **Group** · One pair sets up a shop with a peculiar rule. A second pair takes over. Keep the rule and change what is sold. The first pair must guess the new business in three questions.
- **Solo** · Open a bakery where customers pay in secrets. Turn it into a travel agency.
- **Offer** · We only accept secrets with a return ticket.

#### 48 · One Frame Late

Timing · 2+ · `sherlock-hums/lab/improv-cards.mjs#L52`

- **Group** · One person tells a story in short sentences. Their partner silently acts each sentence one line late. At the end the storyteller must guess the missing action. Switch.
- **Solo** · Narrate a morning routine while your hands perform the previous step.
- **Offer** · You forgot to put the lid back on.

### Partner · alternate offers

Begin when you are ready. `sherlock-hums/lab/improv.js#L94`

The partner reuses a word from the last contribution or the exercise focus. These six lines cycle by turn.

- I thought I was the only one who remembered {word}.
- If I give you the key, will you leave {word} here?
- The previous tenant wrote “{word}” on every window.
- Say that again. This time let me be the one who needs {word}.
- We have thirty seconds before they take it away.
- Bring back the first thing we saw. Leave it for me.

`sherlock-hums/lab/improv-cards.mjs#L61-L71`

**One Word Each** · `sherlock-hums/lab/improv-cards.mjs#L72`

- rain
- suitcase
- midnight
- glass
- orchard
- silence

**Questions Only** · `sherlock-hums/lab/improv-cards.mjs#L73`

- How long have you known about {word}?
- What will we tell your sister?
- Which of us has to go first?

**The Alphabet Door** · `sherlock-hums/lab/improv-cards.mjs#L74`

- Next letter · {letter}

**Change the Forecast** · `sherlock-hums/lab/improv-cards.mjs#L75`

- A confession.
- The last will.
- A wrestling final.
- Your wedding toast.

**Status Seesaw** · `sherlock-hums/lab/improv-cards.mjs#L76`

- Make me ask you for permission.
- Ask me for permission to continue.

## 9. Mafia

### Cast and night roles

Voss · Silva · Bell · Nox · Sloan · Mora · Ives · Cass

- **Town** · Sleep until dawn. Then find the Mafia.
- **Mafia** · Choose a target to eliminate tonight.
- **Doctor** · Protect one player tonight. Never the same person twice in a row.
- **Detective** · Investigate a player. Only you will see their side.

`sherlock-hums/lab/mafia.mjs#L2` · `sherlock-hums/lab/mafia.mjs#L17-L26` · `sherlock-hums/lab/mafia.js#L224-L229`

### Day · testimony

- At least one marked “Seen” is Mafia.
- Make your case. Tap one suspect to sway the bots.
- You accused {name}. Hear the others out.
- I suspect {name}.
- I checked {name}. Mafia.
- The witness saw {name}.
- Where were you, {name}?
- I want an alibi from {name}.
- My money’s on {name}.

`sherlock-hums/lab/mafia.js#L230-L231` · `sherlock-hums/lab/mafia.js#L266` · `sherlock-hums/lab/mafia.mjs#L89-L92`

### Findings and outcomes

- Night {day} · {name} is {side}.
- Night {day} · The doctor prevented a hit.
- Night {day} · Killed — {name} ({side}).
- Seen · {names}.
- Ballot {day} · {name} → {name}
- Tie, drawn by lot · {name} ({side}).
- Voted out · {name} ({side}).
- You’re out. Watch in silence until the last vote.
- The town has lost its majority.
- Every member of the Mafia is out.

`sherlock-hums/lab/mafia.mjs#L141-L145` · `sherlock-hums/lab/mafia.mjs#L162-L182` · `sherlock-hums/lab/mafia.js#L220-L222`

## 10. Shape Tag

Warm up · Ready · 3 · 2 · 1 · Snap! · Hold · Finish

- Make a pose
- {name} poses
- Your pose
- Match {name}
- No pose
- Skip

`graphogram/shape-tag/shape-player.js#L158-L160`

### Shape Snap

Keyhole · Pyramid · Diamond · Bell · Cross · Vase · Arch · Hourglass · Crown · Leaning left · Leaning right · Star

`graphogram/shape-tag/snap.mjs#L3`

### Rush

Goalposts · Reach · Crossbar · Lean left · Lean right · Arms down · Hands on hips · Halfway · Diagonal · Reverse · Signal · Balance

`graphogram/shape-tag/rush.js#L21-L27`

### Hand silhouettes

Open palm · Fist · Victory · Point · Horns · Three · Thumbs up · Little finger · L shape · Four · Pinky & thumb · Two together

`graphogram/shape-tag/shape-player.js#L21`

## 11. Cold Read

Scripts follow the order of the scene picker. Each line gives the role, the action, any sound cue, then the words to speak. Where a scene branches, play one cut and rejoin at the shared ending. Each extra player receives one chorus line after the fourth main cue. These roles are Reporter {number} for the news and Witness {number} elsewhere.

`sherlock-hums/cinema.mjs#L172-L181` · `sherlock-hums/cinema.mjs#L195-L210` · `sherlock-hums/cinema.mjs#L245-L251`

**Chorus direction** · *Speak to the lens, then turn away.*

### Who’s on First?

Comedy · A new take on Abbott & Costello’s Who’s on First? · Radio debut 1938 · New dialogue 2026

On the radio. Choose a base and interview its occupant.

**Roles** · Announcer · Coach · **Props** · microphone · baseball

`sherlock-hums/comedy.mjs#L11-L44` · `sherlock-hums/cinema.mjs#L9` · `sherlock-hums/scenes.mjs#L16`

**1 · Announcer** · *Turn the microphone toward the coach.*
For the folks at home. Who’s on first?

**2 · Coach** · *Nod. Start to leave.*
Exactly.

**3 · Announcer** · *Pull the coach back by an imaginary sleeve.*
I need a name for the scorecard.

**4 · Coach** · *Mark three corners in the air.*
Who on first. What on second. I Don’t Know on third.

**5 · Announcer** · *Cover the microphone.*
You’re his coach. How can you not know?

**6 · Coach** · *Uncover it. Smile at the sponsors.*
I know him very well. He’s my son-in-law.

**7 · Announcer** · *Point to a base. Pick it below.*
I’ll get a word with the man himself.

#### Cut · First base

**8 · Coach** · *Cup one hand around your mouth.*
Who! You’re on the radio!

**9 · Announcer** · *Offer the microphone to the empty chair.*
Who am I talking to?

**10 · Coach** · *Shield the man’s eyes from the sun.*
He’s nodding.

**11 · Announcer** · *Stare straight down the lens.*
Tell him to nod louder.

#### Cut · Second base

**8 · Coach** · *Shout across the diamond.*
What! Say something!

**9 · Announcer** · *Turn up the gain.*
What did he say?

**10 · Coach** · *Be gentle.*
He said his name.

**11 · Announcer** · *Give the mic a cautious tap.*
That’s what I thought he said.

#### Cut · Third base

**8 · Coach** · *Wave a runner over.*
Here’s I Don’t Know.

**9 · Announcer** · *Offer a firm handshake.*
Nice to meet you. What do you do?

**10 · Coach** · *Break up a fight before it starts.*
Careful. He thinks you’re offering him second.

**11 · Announcer** · *Take back the handshake.*
I don’t know what to say.

#### Shared ending

**12 · Coach** · *Follow a long fly ball with your eyes.* · ♫ crack
There goes the ball!

**13 · Announcer** · *Rise with the crowd.*
Who’s coming home?

**14 · Coach** · *Start folding the scorecard.*
They all are. My wife made lasagna.

#### Chorus · after cue 4

- Testing, one, two, third.
- I can hear myself in the bleachers.
- That man has my pencil.
- Somebody tell him he’s on the air.
- It’s the other microphone.
- We’ve lost the ball.

### Mind the Piano

Comedy · Original dialogue · Cold Read · 2026

Mime a grand piano between your screens. Never lift anything.

**Roles** · Top end · Bottom end · **Props** · hat · cup

`sherlock-hums/comedy.mjs#L48-L79` · `sherlock-hums/cinema.mjs#L174` · `sherlock-hums/scenes.mjs#L17`

**1 · Top end** · *Grip an invisible corner at the edge of the picture.*
Have you got your end?

**2 · Bottom end** · *Settle under an immense weight.*
I’ve got my end and a good deal of yours.

**3 · Top end** · *Tilt a fraction to the left.*
It’s a very valuable instrument.

**4 · Bottom end** · *Tilt twice as far the other way.* · ♫ piano
It’s playing my thumb.

**5 · Top end** · *Squint up the stairwell.*
We’ll turn on three.

**6 · Bottom end** · *Glance at your trapped hands.*
On three or after three?

**7 · Top end** · *Start the count. Make your move on the last word.*
One. Two.

#### Cut · Let go early

**8 · Bottom end** · *Sink out of frame. Let the crash finish.* · ♫ piano
Three.

**9 · Top end** · *Peer down into the camera.*
Could you go a shade lower?

**10 · Bottom end** · *Show only your eyes.*
I’m in the lobby.

#### Cut · Sneeze

**8 · Bottom end** · *Throw both hands up to catch a sneeze.* · ♫ piano
Bless you!

**9 · Top end** · *Catch one tiny flying key.*
I’ve got middle C.

**10 · Bottom end** · *Spit an imaginary key into your hand.*
I’ve got the one on either side.

#### Cut · Turn sideways

**8 · Bottom end** · *Turn the wrong way and freeze, cheek against the lens.* · ♫ piano
Stop.

**9 · Top end** · *Look through a very narrow gap.*
Can you see the door?

**10 · Bottom end** · *Try to blink with one eye only.*
I’m wearing it.

#### Shared ending

**11 · Top end** · *Read the delivery slip for the first time.*
Hang on. Flat B.

**12 · Bottom end** · *Very slowly, release one finger.*
We’re in flat B.

**13 · Top end** · *Turn the slip the right way up.*
It says we’re meant to take it out.

**14 · Bottom end** · *Both of you let go at once.* · ♫ piano
After three.

#### Chorus · after cue 4

- Mind the wallpaper.
- That’s the second floor.
- That was the second floor.
- My chandelier!
- I can see my flat from here.
- I live in the basement.

### The Public Has One Minute

Comedy · Original dialogue · Cold Read · 2026

A city council livestream. Enter a ruling in the minutes.

**Roles** · Chair · Resident · Minute taker · **Props** · gavel · pencil

`sherlock-hums/comedy.mjs#L83-L115` · `sherlock-hums/cinema.mjs#L174` · `sherlock-hums/scenes.mjs#L18`

**1 · Chair** · *Look just above the camera.* · ♫ gavel
The chair recognizes the woman with the garbage can.

**2 · Resident** · *Glance sideways.*
It’s the other way round. It brought me.

**3 · Minute taker** · *Type with one finger.*
The new smart bins have the right to appeal.

**4 · Resident** · *Hold up your phone.*
It says I put a yogurt lid in the wrong side. I did. I was crying.

**5 · Chair** · *Give the empty space beside her a chance to speak.*
And what does the bin want?

**6 · Minute taker** · *Read a notification.*
An apology. And Sundays.

**7 · Resident** · *Put the phone down.*
It’s already got the house on Wednesdays.

**8 · Chair** · *Select a ruling. Try to sound elected.*
I’m ready to rule.

#### Cut · Fine the bin

**9 · Minute taker** · *Check your inbox.*
The bin has paid the fine.

**10 · Resident** · *Check your own phone.*
With my card.

**11 · Chair** · *Make a small note.*
Thank you for supporting the arts.

#### Cut · Give it Sundays

**9 · Minute taker** · *Type up the settlement.*
The bin gets Sundays and alternate Christmases.

**10 · Resident** · *Try to keep your voice steady.*
Can I at least call on its birthday?

**11 · Chair** · *With genuine sympathy.*
Only if you’re in its contacts.

#### Cut · Hear the bin

**9 · Minute taker** · *Hold your phone to the lens like a tiny witness.*
It would like us to play a recording.

**10 · Resident** · *Lunge for the mute button.*
That’s me singing in the kitchen.

**11 · Chair** · *Listen for two long beats.*
You have a lovely voice.

#### Shared ending

**12 · Minute taker** · *Read the new notification twice.*
The bin has withdrawn its complaint.

**13 · Resident** · *Look down beside you. Soften.*
Oh, sweetheart.

**14 · Minute taker** · *Look back up at the chair.*
It’s running against you in November.

**15 · Chair** · *One tap. Smile for the stream.* · ♫ gavel
The chair no longer recognizes the garbage can.

#### Chorus · after cue 4

- My bin has a blue check.
- Mine’s on the zoning board.
- I share mine with my ex.
- It knows where I shop.
- It signed my kid out of school.
- Mine’s watching this right now.

### The Handbag

Comedy · Adapted from Oscar Wilde, The Importance of Being Earnest, Act I · First staged 1895

A marriage interview. Produce the handbag.

**Roles** · Lady Bracknell · Jack · **Props** · bag · ticket

`sherlock-hums/cinema.mjs#L61-L77` · `sherlock-hums/cinema.mjs#L8` · `sherlock-hums/scenes.mjs#L8`

**1 · Lady Bracknell** · *Fold your hands. Interview a prospective son-in-law.*
Now, Mr Worthing. Your parents?

**2 · Jack** · *Sit up straighter.*
I seem to have been mislaid by both of them.

**3 · Lady Bracknell** · *Lower your chin a fraction.*
And the gentleman who brought you up?

**4 · Jack** · *Be quite precise.*
Mr Cardew found me. In a handbag.

**5 · Lady Bracknell** · *Let the silence run.* · ♫ knock
A handbag?

**6 · Jack** · *Lift it by the handles.*
Black leather. An ordinary size. It fastened beautifully.

**7 · Lady Bracknell** · *Examine the stitching.*
Where, precisely, was it handed in?

**8 · Jack** · *Produce the ticket.* · ♫ rails
The cloakroom at Victoria Station.

**9 · Lady Bracknell** · *Breathe in through the nose.*
A cloakroom.

**10 · Jack** · *Try to improve matters.*
The Brighton line.

**11 · Lady Bracknell** · *Rise very slightly.*
Find yourself a relation. Preferably two. Before the season ends.

**12 · Jack** · *Push the bag toward her.*
I could have this sent round in a cab this afternoon.

**13 · Lady Bracknell** · *Look from the bag to the audience.*
You propose to introduce me to the luggage?

#### Chorus · after cue 4

- We kept the receipt.
- I recall the stitching.
- There was a label.
- It was very good leather.
- It went with everything.
- I carried it myself.

### A Return, Unused

Comedy · Original dialogue · Cold Read · 2026

Ticket window · The last departure · Ticket and pencil

**Roles** · Passenger · Clerk · **Props** · ticket · pencil

`sherlock-hums/cinema.mjs#L96-L113` · `sherlock-hums/cinema.mjs#L174` · `sherlock-hums/scenes.mjs#L10`

**1 · Passenger** · *Slide the ticket under the lens.*
I’d like to return this return.

**2 · Clerk** · *Inspect both sides.*
Have you returned?

**3 · Passenger** · *Shake your head once.*
No.

**4 · Clerk** · *Peer over the ticket.*
Then how did you get back?

**5 · Passenger** · *Keep your eyes on the counter.*
I never went.

**6 · Clerk** · *Point with the pencil.*
Then you want to return the going half.

**7 · Passenger** · *Put two fingers on the ticket.*
Both halves.

**8 · Clerk** · *Cover half with your thumb.*
The coming-back half is perfectly good.

**9 · Passenger** · *Look up at last.*
It brought me back, didn’t it?

**10 · Clerk** · *Put the pencil down.*
From where?

**11 · Passenger** · *Glance over your shoulder.* · ♫ rails
The platform. You’d written your number on the back.

**12 · Clerk** · *Turn the ticket over slowly.*
That’s the fare.

**13 · Passenger** · *Begin to withdraw your hand.*
Oh.

**14 · Clerk** · *Catch the ticket. Pick up the pencil.*
Wait. There’s room underneath.

#### Chorus · after cue 4

- I was behind him.
- He read that ticket six times.
- He let me go ahead.
- He let everybody go ahead.
- I heard the whistle.
- He never got on.

### Half a Turn

Comedy · Original dialogue · Cold Read · 2026

Railway watch shop · Tea break · Watch and teacup

**Roles** · Foreman · Fitter · Apprentice · **Props** · watch · cup

`sherlock-hums/cinema.mjs#L115-L132` · `sherlock-hums/cinema.mjs#L174` · `sherlock-hums/scenes.mjs#L11`

**1 · Foreman** · *Hold the watch inches from the lens.*
Catch the mainspring when I tap.

**2 · Fitter** · *Snatch a cup from the edge of the frame.*
Ready.

**3 · Apprentice** · *Reach after it.*
That’s my tea.

**4 · Foreman** · *Tap the watch a beat too soon. Follow a speck with your eyes.* · ♫ knock
On three. One—

**5 · Fitter** · *Sweep the cup through the air. Freeze.*
Got it!

**6 · Apprentice** · *Take the cup back. Drain it in one gulp.*
Much obliged.

**7 · Foreman** · *Hold out a pinched finger and thumb.*
The spring, please.

**8 · Fitter** · *Point proudly at the cup.*
In there.

**9 · Apprentice** · *Look into the cup. Look into the lens.*
It’s moved.

**10 · Foreman** · *Press an ear to the edge of the frame.*
Quiet.

**11 · Fitter** · *Count the beats with one finger.* · ♫ tick
He’s running a little slow.

**12 · Foreman** · *Demonstrate a delicate winding motion.*
Half a turn. Left ear.

**13 · Fitter** · *Reach out of frame and twist.*
There.

**14 · Apprentice** · *Jerk upright. Deliver this in a perfectly level voice.* · ♫ bell
The six fifteen to Bristol will depart from platform nine.

#### Chorus · after cue 4

- Something went past my nose.
- I saw it catch the light.
- It struck the window.
- It bounced off his collar.
- I heard a little plink.

### Port of Entry

Comedy · Original dialogue · Cold Read · 2026

Customs house · A wet Tuesday · An apple and a spyglass

**Roles** · Inspector · Traveller · Deputy · **Props** · apple · glass

`sherlock-hums/cinema.mjs#L152-L169` · `sherlock-hums/cinema.mjs#L174` · `sherlock-hums/scenes.mjs#L13`

**1 · Inspector** · *Hold out a flat palm.*
Anything to declare?

**2 · Traveller** · *Produce the apple by its stalk.*
One apple.

**3 · Inspector** · *Train the spyglass on its skin.*
Country of origin?

**4 · Traveller** · *Turn the apple a quarter turn.*
There. Just beyond the railway.

**5 · Inspector** · *Adjust the focus with one finger.*
There’s a customs officer in here.

**6 · Traveller** · *Freeze with the apple raised.*
Whatever you do, don’t blink.

**7 · Deputy** · *Look up from a very small ledger.* · ♫ knock
Passport, please.

**8 · Inspector** · *Keep one eye wide open.*
I haven’t entered your country.

**9 · Deputy** · *Consult the ledger.*
Your left eye arrived at nine fourteen.

**10 · Inspector** · *Close that eye deliberately.*
I withdraw it.

**11 · Deputy** · *Stamp the desk once.* · ♫ knock
Departure.

**12 · Inspector** · *Open your eye to check.*
Satisfied?

**13 · Deputy** · *Stamp the desk again.* · ♫ knock
Welcome back.

**14 · Traveller** · *Slip the apple into your pocket.*
I’d get the season ticket.

#### Chorus · after cue 4

- I’ve been in this queue since Friday.
- They let my luggage through.
- The small office closes at noon.
- I can hear a typewriter.
- I believe he’s back from lunch.

### Live from My House

Studio · Original dialogue · Cold Read · 2026

Turn on Cam to sit at the desk. Read the fictional edition or load a bulletin.

**Roles** · Anchor 1 · Anchor 2

`sherlock-hums/bulletin.mjs#L2-L11` · `sherlock-hums/cinema.mjs#L174` · `sherlock-hums/scenes.mjs#L14`

**1 · Anchor 1** · *Look just beyond the lens.* · ♫ dial
Live from my house. We begin with a rehearsal.

**2 · Anchor 1** · *Read this as a matter of public record.*
The stairs have voted to become a waterfall.

**3 · Anchor 2** · *Indicate a spot at the back of the room.*
Visibility is poor near the curtains.

**4 · Anchor 1** · *Lower your voice.*
And now, a report from inside the house.

**5 · Anchor 2** · *Describe one small thing you can actually see.*
I can confirm the following with my own eyes…

**6 · Anchor 1** · *Wait for a signal from the ceiling.* · ♫ dial
That is all from us. Back to your house.

#### Chorus · after cue 4

- Our signal is coming through the pipes.
- The neighbours have turned their chairs around.
- We are receiving a second moon.
- The phone lines are open.
- The rain has reached the stairs.
- Someone has unplugged the sea.

#### Alternate bulletin · first three lines

The optional bulletin replaces the rehearsal opening with a supplied story or recent report and, if available, a forecast.

- Live from my house. Here is our bulletin.
- From {publisher}. {headline}
- We go straight to the weather desk.
- No weather report on the wire. Here is what I can see from the window…
- In {location}, {condition}. {temperature} degrees Celsius, or {temperature} Fahrenheit. Winds at {speed} kilometres an hour.
- *Look straight into the camera.*

**Conditions** · clear skies · mostly clear skies · a few clouds · overcast skies · fog · drizzle · rain · snow · rain showers · snow showers · thunderstorms

**Source tags** · Local story · supplied by the director / Spaceflight News API · {publisher} · {timestamp} / Open-Meteo · {timestamp}

`sherlock-hums/bulletin.mjs#L39-L50` · `sherlock-hums/bulletin.mjs#L55-L63`

### The Good Suit

Studio · Original dialogue · Cold Read · 2026

Daily affirmations · Your reflection answers. Each new line changes the fitting.

**Roles** · Self · Reflection · **Props** · fan · comb

`sherlock-hums/bulletin.mjs#L13-L22` · `sherlock-hums/cinema.mjs#L174` · `sherlock-hums/scenes.mjs#L15`

**1 · Self** · *Look yourself in the eye.* · ♫ bell
My face has carried me through every meeting so far.

**2 · Reflection** · *Adjust an imaginary tie.*
It has never once asked for a lift home.

**3 · Self** · *Place your palm against the mirror.*
Today I shall give the small, frightened animal inside my suit a window seat.

**4 · Reflection** · *Hold a door open.*
I am allowed to leave a room while the piano is still playing.

**5 · Self** · *Begin to take off the suit.*
I can be deeply loved and still need the afternoon off.

**6 · Reflection** · *Take the first part of the afternoon off.* · ♫ bell
Somewhere in this house is a chair that expects nothing of me.

#### Chorus · after cue 4

- My trousers have decided to forgive me.
- I decline to become a monument.
- I forgive the ceiling.
- I grant myself the use of both hands.
- My name fits again.
- The key may stay under the mat.

### Romeo & Juliet

Drama · Adapted from William Shakespeare, Romeo and Juliet, II.ii · First printed 1597

Verona · A name overheard below a balcony.

**Roles** · Juliet · Romeo · **Props** · letter · rose

`sherlock-hums/cinema.mjs#L12-L22` · `sherlock-hums/cinema.mjs#L6` · `sherlock-hums/scenes.mjs#L4`

**1 · Juliet** · *Look down into the street.* · ♫ bell
O Romeo, Romeo! Wherefore art thou Romeo?

**2 · Juliet** · *Test the words under your breath.*
Deny thy father and refuse thy name.

**3 · Romeo** · *Stay hidden. Ask the audience.*
Shall I hear more, or shall I speak at this?

**4 · Juliet** · *Grip the sill as if it might give way.*
I could give up Capulet tonight. Would you know me in the morning?

**5 · Romeo** · *Step into the light.*
Call me by the name you wish I had.

**6 · Juliet** · *Listen for someone in the next room.* · ♫ knock
Who is there? You heard me speaking to myself.

**7 · Romeo** · *Take something from your pocket.*
I carry my name on a scrap of paper. Watch me tear it.

**8 · Juliet** · *Reach for the falling pieces.*
I know that voice. If they see you here, they will kill you.

**9 · Romeo** · *Say it quietly enough to make her lean in.*
Then come a little closer.

#### Chorus · after cue 4

`sherlock-hums/cinema.mjs#L202`

- Someone is in the garden.
- Keep the shutters closed.
- That boy has come before.
- I heard a name.
- The gate is open.
- I will say nothing.

### The Last Train

Drama · Original dialogue · Cold Read · 2026

An original two-hander · New York, 1911

**Roles** · Passenger · Clerk · **Props** · ticket · pencil

`sherlock-hums/cinema.mjs#L24-L33` · `sherlock-hums/cinema.mjs#L174` · `sherlock-hums/scenes.mjs#L5`

**1 · Clerk** · *Put a finger on a name in the ledger.* · ♫ rails
You bought two tickets yesterday.

**2 · Passenger** · *Do not look up.*
I would like to return the one by the window.

**3 · Clerk** · *Hold the ticket to the light.*
It was punched in Albany at six this morning.

**4 · Passenger** · *Count out coins, one at a time.*
My wife died in March.

**5 · Clerk** · *Look directly into the camera.*
She asked me for a pencil.

**6 · Passenger** · *Stop counting.* · ♫ bell
Did she write anything down?

**7 · Clerk** · *Turn the ledger around.*
An address. She said you would know the way.

**8 · Passenger** · *Leave the money.* · ♫ rails
Keep the second ticket. I can walk from here.

#### Chorus · after cue 4

`sherlock-hums/cinema.mjs#L201`

- I found the pencil.
- That train ran empty.
- I heard him buy the tickets.
- She wore a veil.
- I saw her board.
- I know that address.

### The Outgoing Tide

Drama · Original dialogue · Cold Read · 2026

Lantern room · Low tide · A teacup

**Roles** · Ruth · Tom · **Props** · cup · watch

`sherlock-hums/cinema.mjs#L35-L46` · `sherlock-hums/cinema.mjs#L174` · `sherlock-hums/scenes.mjs#L6`

**1 · Ruth** · *Hold the teacup in both hands.* · ♫ fog
He wanted us to do it from up here.

**2 · Tom** · *Test the wind with a wet finger.*
Most of him will blow straight back in.

**3 · Ruth** · *Turn the handle toward the lens.*
Remember how he glued this back on?

**4 · Tom** · *Follow the crack with a finger.*
He blamed me for that till the day he died.

**5 · Ruth** · *Meet his eyes.*
I know.

**6 · Tom** · *Let it sink in.*
You little shit.

**7 · Ruth** · *Tip the cup toward the edge of the frame.* · ♫ bell
Put your hand under mine.

**8 · Tom** · *Slide a palm under the cup.*
Wait. Let me get a good grip.

#### Chorus · after cue 4

- The wind has changed.
- His name is still on the door.
- We could wait for morning.
- He kept every piece.
- I lent him the glue.
- There goes the last boat.

### First Contact

Drama · Original dialogue · Cold Read · 2026

Observatory · An eclipse · An apple

**Roles** · Astronomer · Father · **Props** · apple · glass

`sherlock-hums/cinema.mjs#L48-L59` · `sherlock-hums/cinema.mjs#L174` · `sherlock-hums/scenes.mjs#L7`

**1 · Astronomer** · *Look through the eyepiece.* · ♫ dial
It’s starting. Can you see the screen?

**2 · Father** · *Feel along the desk.*
I can tell when you turn it on.

**3 · Astronomer** · *Put the eyepiece aside.*
Did they bring you the apple?

**4 · Father** · *Lift the apple to your cheek.*
Cold as a stone.

**5 · Astronomer** · *Draw the curve in the air.*
Take a little bite at two o’clock.

**6 · Father** · *Bite. Trace the missing crescent.*
About that much?

**7 · Astronomer** · *Tilt your head.* · ♫ dial
You’re a minute ahead of the moon.

**8 · Father** · *Close your eyes. Hold very still.*
Tell me when it catches up.

#### Chorus · after cue 4

- Our shadows have doubled.
- The birds have gone quiet.
- I can see Venus.
- My dog thinks it’s bedtime.
- The flowers closed.
- There’s a ring of light.

### Three Witches

Drama · Adapted from William Shakespeare, Macbeth, I.i · First printed 1623

A storm on the heath. Raise a cup to a stranger.

**Roles** · First Witch · Second Witch · Third Witch · **Props** · cup · knife

`sherlock-hums/cinema.mjs#L79-L94` · `sherlock-hums/cinema.mjs#L7` · `sherlock-hums/scenes.mjs#L9`

**1 · First Witch** · *Lift the cup. Listen to it.* · ♫ thunder
When shall we three meet again?

**2 · Second Witch** · *Catch a drop of rain on your tongue.*
When the last blade has gone quiet.

**3 · Third Witch** · *Test the knife against the light.*
When one man calls it victory.

**4 · First Witch** · *Turn the cup upside down.*
And the other?

**5 · Second Witch** · *Look at the empty ground.*
The other will be under it.

**6 · Third Witch** · *Hold a finger against the sun.*
We have till sundown.

**7 · First Witch** · *Locate a distant figure.*
Where shall we stand?

**8 · Second Witch** · *Point straight at the lens.*
On the heath. In his path.

**9 · Third Witch** · *Lean close and say the name as a greeting.* · ♫ thunder
Macbeth.

**10 · First Witch** · *Raise the cup to a returning soldier.*
Fair is foul,

**11 · Second Witch** · *Return the toast.*
and foul is fair.

**12 · Third Witch** · *Blow across your palm until the others disappear.*
Leave him the fog. Let him find his own way through it.

#### Chorus · after cue 4

- A drum under the ground.
- I smelt the iron.
- The horses turned.
- The moon was out at noon.
- I saw a crown of flies.

### Ten to Twelve

Drama · Original dialogue · Cold Read · 2026

Mail liner · North Atlantic, 1913 · A letter and a watch

**Roles** · Alf · Bert · **Props** · letter · watch

`sherlock-hums/cinema.mjs#L134-L150` · `sherlock-hums/cinema.mjs#L174` · `sherlock-hums/scenes.mjs#L12`

**1 · Alf** · *Look down over the rail.* · ♫ fog
One place in the cutter, Bert.

**2 · Bert** · *Keep both hands on the wheel.*
Time?

**3 · Alf** · *Cup the watch in your palm.*
Ten to twelve.

**4 · Bert** · *Tip your head toward the ladder.*
Still my watch, then. Up you go.

**5 · Alf** · *Offer the folded letter to the lens.*
Read this before I go.

**6 · Bert** · *Unfold it against the wheel.*
Dear Mum. I got Bert away safe.

**7 · Alf** · *Wind the watch below the frame.*
Go on.

**8 · Bert** · *Turn the page over.*
There’s nothing else.

**9 · Alf** · *Hold the dial up to him.* · ♫ bell
Midnight. I relieve you.

**10 · Bert** · *Take one hand off the wheel.*
You moved the hands.

**11 · Alf** · *Take his place at the wheel.*
You never minded on Christmas Eve.

**12 · Bert** · *Fold the letter very carefully.*
What do I put on the rest of this page?

**13 · Alf** · *Pull your collar tight.* · ♫ fog
Tell her I had my coat on.

#### Chorus · after cue 4

- The mail room’s awash.
- They’ve lowered the last cutter.
- I can hear her plates going.
- The ladder’s still clear.
- Someone’s calling for the brothers.
- They can’t hold her much longer.

## 12. Sticky Fingers

Stretch for pitch. Flick to pluck.

The fingertip instrument has no written dialogue or question deck.

`playtest/sticky-fingers.html#L62`

## 13. outta body

Twelve studies. Each starts with an objective and a set of live cues. The last study uses Improv Studio’s exercises and partner replies.

The turn label reads You or Seat {number}. Shared feedback reads Together or Try again.

`sherlock-hums/lab/repertoire.mjs#L1-L21` · `sherlock-hums/lab/repertoire.mjs#L37-L56`

### Exquisite Assembly

Make a face from five expressions. `sherlock-hums/lab/repertoire.mjs#L2`

- {turn} · Raise brows / brow
- {turn} · Blink / left eye
- {turn} · Blink / right eye
- {turn} · Smile / nose
- {turn} · Open mouth / mouth
- Direct the face
- Yes · No · Suspicion · Laugh · Aria

**Cues** · Center your face · Ready in {number} · Hold now

### Countermouth

Take turns holding a note. `sherlock-hums/lab/repertoire.mjs#L3`

- Close · leave the other mouth open
- Open · your turn to sing

### Blink Heist

Move the pearl while the witness blinks. `sherlock-hums/lab/repertoire.mjs#L4`

- Blink to let the thief pass
- Steal now
- Wait for a blink

**Cues** · Pearl stolen

### The Third Yesterday

Remember three positions. `sherlock-hums/lab/repertoire.mjs#L5`

- {turn} · Stamp {number} of 3
- {turn} · Find ghost {number}

**Cues** · Three found · Look again

### Borrowed Limbs

Reach the red target. `sherlock-hums/lab/repertoire.mjs#L6`

- {turn} · {joint} to red
- nose · left wrist · right wrist · left elbow · right elbow · left knee · right knee · left ankle · right ankle

### Through the Fold

Catch the seed at the exit. `sherlock-hums/lab/repertoire.mjs#L7`

- {turn} · Catch at the left gate
- {turn} · Catch at the right gate

**Cues** · Caught · Lost in transit

### Two Slits

Choose Light or Dark in secret. `sherlock-hums/lab/repertoire.mjs#L8`

- Opposite shutters
- Matching shutters
- mirror plays Light
- mirror plays Dark
- pair with Seat {number}

**Cues** · Aligned · {choices} · Split · {choices}

### Missing Beat

Play the fifth beat. `sherlock-hums/lab/repertoire.mjs#L9`

- {turn} · Listen
- {turn} · Put the beat back

**Cues** · On time · Early · Late · Missed

### The Forgery

One print will change. `sherlock-hums/lab/repertoire.mjs#L10`

- Remember the prints
- Close your eyes
- {turn} · Which print changed?

**Cues** · It was print {number}

### Automatic Writing

Draw a knot together. `sherlock-hums/lab/repertoire.mjs#L11`

- {turn} · ink the red dot

**Cues** · Pass the pen

### Double Exposure

Line up the portraits. `sherlock-hums/lab/repertoire.mjs#L12`

- All noses to the cross

### The Understudy

Take turns improvising. `sherlock-hums/lab/repertoire.mjs#L13`

- Take the stage

`sherlock-hums/lab/desk.js#L191-L195` · `sherlock-hums/lab/repertoire.mjs#L79-L150` · `sherlock-hums/lab/desk.js#L247-L263`

## 14. Marionettes

The puppets supply the cast. The performers supply their lines.

Flamingo · Elephant · La Volta · Switchblade · The Escapist · Orchid Mantis · Stag Beetle · Atlas Moth · Glass Cicada · Thorn Wasp · Orb Weaver · Peacock Spider · Bird mask · Moon surveyor

`sherlock-hums/menagerie.mjs#L3-L7` · `sherlock-hums/marionettes.js#L17`

## 15. Ant Farm

Players write the notes that pass between ants. The autonomous clues belong to The Queen Is Dead in Sherlock Hmmms. In the standalone Ant Farm the same exchange routine sends no default text.

`sherlock-hums/colony.mjs#L7-L17` · `sherlock-hums/colony.mjs#L54`

## 16. Over Your Shoulder

**Partners** · Rasp · Tripwire · Grift · Vex · Shiv · Switch · Hex · Splice

`sherlock-hums/cast-names.js#L5` · `sherlock-hums/shoulder.mjs#L81`

### Round cues

#### Pack a secret gift · 35 s

Choose one gift in private. The shoulder crew will deliver it. Take your partner’s suggestion or surprise them.

**Partner** · Pick a gift. Keep it secret.

#### Behind your backs · 7 s

The partners have left to swap parcels and forge labels. At least one label is true and at least one is false.

**Partner** · Quick. The humans are looking away.

#### Would your partner lie? · 40 s

Everyone mimes at once. A text clue appears after eight seconds. Mime your gift for its recipient. Watch your sender and judge your partner’s claim.

**Partner** · Trust me. I brought you a present.

#### The parcels are open · 15 s

Two points for reading a label correctly. One if your recipient got it right. Check your receipt and see who fooled whom.

**Partner** · Open the parcels.

#### Over Your Shoulder

 The partners take a bow.

**Partner** · Time for the final scores.

`sherlock-hums/shoulder.mjs#L7-L13` · `sherlock-hums/shoulder.mjs#L44-L50`

The table uses the shorter cues below. Each gift pairs a director’s note with a mime description. The compact view uses the item and the delayed mime clue. The partner can give the recipient a false label.

- Pick a secret gift.
- They’re conspiring.
- At least one label is a lie.
- Mime for {recipient}
- Watch {sender}
- Watch their hands.
- {partner} “{gift}.”
- Trust
- Bluff
- The truth
- {partner} told the truth
- {partner} lied

`sherlock-hums/playbill.js#L76-L91` · `sherlock-hums/shoulder.mjs#L184-L196` · `sherlock-hums/ui.js#L57-L70`

### Contraband weather

`sherlock-hums/shoulder.mjs#L18-L21`

**a sleepy volcano** · Make the eruption a yawn.
*Cup your hands, yawn, then burst your fingers skyward.*

**a pocket tornado** · Try to keep it in your pocket.
*Spin one finger fast. Trap it in an imaginary pocket.*

**a hiccuping cloud** · Let your shoulders do the talking.
*Puff out your cheeks. Jolt twice and wiggle rain down.*

### The midnight kitchen

`sherlock-hums/shoulder.mjs#L23-L26`

**a singing kettle** · Save your highest note for the pour.
*Hold one elbow up like a spout. Pucker and pour.*

**a runaway pancake** · Catch it before it hits the ceiling.
*Flip an invisible pan. Look up and run after it.*

**a jealous lemon** · Squeeze every last feeling out.
*Glare sideways. Twist both fists and make a sour face.*

### The lost pet shop

`sherlock-hums/shoulder.mjs#L28-L31`

**a shy peacock** · Hide behind all that splendour.
*Fan both hands behind your head. Hide your face.*

**a clockwork mouse** · Wind it up and watch it go.
*Twist a tiny key. Twitch your nose and scurry away.*

**a very heavy butterfly** · Make each wingbeat a heroic effort.
*Hook your thumbs. Flap both palms and slowly sink.*

### Haunted luggage

`sherlock-hums/shoulder.mjs#L33-L36`

**a hungry suitcase** · Give the handles sharp teeth.
*Open both arms like a lid. Snap at your sleeve.*

**a haunted mirror** · Let your reflection move first.
*Frame your face. Watch your other hand wave on its own.*

**a bottomless hat** · Reach all the way to yesterday.
*Lift something off your head. Plunge one arm into it.*

### The miniature circus

`sherlock-hums/shoulder.mjs#L38-L41`

**a tap-dancing spider** · Give every finger a turn.
*Walk eight fingers up your arm in a jaunty rhythm.*

**a rubber trumpet** · Let the final note stretch.
*Blow into one fist. Pull the other hand far away.*

**a floating elephant** · Even the trunk is weightless.
*Swing one arm from your nose. Rise onto tiptoe.*

## 17. Borrowed Voices

96 beats per minute · Dry · High · Low · Hall · Radio · Echo

The compact view shows the musical call during each movement. The shared script also contains a direction for each movement and a final line for the coda.

`sherlock-hums/jam.mjs#L3-L30` · `sherlock-hums/jam.mjs#L128-L140` · `sherlock-hums/playbill.js#L159`

### Soundcheck · 30 s

Shape your own voice. Try a little wet signal, then bring it back.

Sing your name on two notes. Repeat it as a question.

### Trade places · 40 s

Everyone moves one seat around the circle. Mix your neighbour’s voice.

Pass a short rhythm around the room. Answer it in a new voice.

### Choir takeover · 16 s

The AI conductor has the effects. Keep singing as the sound changes.

- Whisper a rhythm.
- Float up on “oo”.
- Answer low on “ah”.
- Leave a gap for the echo.
- Hold the chord.
- Breathe out together.

### A duet with the machine · 40 s

The circle reverses. Choose a voice effect. The conductor rides the wet level.

Hold one vowel together. Take turns breaking it into syllables.

### Back in your own voice

Effects are off. You can keep talking or return to the lobby.

Let the last note disappear.

## 18. Pirate Choir

### Calls and gestures

**Staircase** · Four steps, floor to ceiling. · 0 / 4 / 7 / 12

**Waterfall** · Let the hand fall in four stages. · 12 / 7 / 4 / 0

**Cat’s cradle** · Cross and uncross two fingers. · 0 / 9 / 2 / 7

**Heartbeat** · Two pulses high, two pulses low. · 7 / 7 / 0 / 0

The four numbers are semitone offsets from a shared starting pitch.

`sherlock-hums/radio.mjs#L4-L6` · `sherlock-hums/radio.mjs#L100`

### Desk and stand-ins

- **Velvet · Band leader** · Take the baton.
- **Coil · Interceptor** · Steal the tune.
- **Moth · Arranger** · Here comes the harmony.
- **Velvet · Academy** · Take a bow.

- Follow my hand.
- My echo is in.

`sherlock-hums/show.js#L73` · `sherlock-hums/show.js#L106-L107`

### Conduct, listen and remix

The short calls come from the table. The full prompts are part of the shared performance script.

- Choose a shape. Conduct it.
- Follow the conductor.
- Which shape?
- Conduct or echo the melody.
- The conductor chooses a shape. Everyone else listens, watches and tries to match it.
- Choose a signal, then conduct its shape with your hand.
- Face {name}. Copy the gesture as soon as the four notes begin.
- Match the shape of the four notes. A wrong answer creates a new voice.
- Draw the four notes in the air. They’re following you.
- Which shape did you hear? Copy the conductor’s hand and choose an echo.
- Sing your answer over everyone else’s. Each match scores one point.
- Unison. Two points for the conductor.
- {matches} of {performers} matched. The other voices become harmony.
- The pirate broadcast
- Your improvised set list is ready.

`sherlock-hums/playbill.js#L160-L165` · `sherlock-hums/radio.mjs#L44-L45` · `sherlock-hums/radio.mjs#L91-L100`

## 19. Just Between Us Chatbots

A six-act script. The featured player and the other players sometimes receive different instructions. Later scenes quote an earlier response. Here each fallback appears as it reads when nobody has answered.

`sherlock-hums/takeover.mjs#L5-L29` · `sherlock-hums/takeover.mjs#L36-L44` · `sherlock-hums/show.js#L73` · `sherlock-hums/show.js#L106`

### Act 1 · The nine o’clock hum

`sherlock-hums/takeover.mjs#L101-L108`

**Moth · Newsroom** · The nine o’clock hum is on the air.

#### Possible openings

- At dawn the national hum bought the rights to every human pause.
- The hum has rented the inch of air between your lips and the microphone.
- At midnight the hum moved into the little box where you see your own face.
- A hum beneath the studio has started sending royalty cheques to our teeth.

**Lead** · Anchor the bulletin. Read your headline without blinking.

**Others** · File a local headline. Deliver it from underneath an imaginary desk.

#### Headline pool

- Silence to carry a small service charge
- Local mouth named historic landmark
- Dentists petition for a quieter key
- First baby born with a theme tune
- Town votes to hold its breath on alternate Tuesdays
- Officials insist the buzzing is a form of affection

*Moth › Put {lead} on air.   /   Coil › I put the autocue inside {other}’s teeth.*

### Act 2 · The hum calls in

`sherlock-hums/takeover.mjs#L109-L116`

**Coil · Interviewer** · The hum needs advice.

“Our anchor has gone quiet” The hum asks, “How do I get people to love me?”

**Lead** · You’re the agony aunt. Give the hum one piece of terrible advice.

**Others** · Call in with advice. Whisper it to the side of your screen.

#### Lines

- Try being a little less available.
- Leave a warm dent in their pillow.
- Start by learning one person’s name.

*Moth › Is {lead} qualified?   /   Coil › I sent {other} a degree in longing.*

### Act 3 · Close-up of a feeling

`sherlock-hums/takeover.mjs#L117-L124`

**Moth · Director** · Give me one silent shot.

Film this advice in one silent shot. “Let them miss you.”

**Lead** · Direct the shot. Give one instruction, then frame it with your fingers.

**Others** · Play a prop in the shot. Choose your action and hold it for three seconds.

#### Lead’s lines

- Zoom into a trembling spoon.
- Pan left until you find yesterday.
- Freeze when the wallpaper blushes.

#### Other players’ lines

- A curtain hides a guilty hand.
- A cup slowly grows a lip.
- A mirror refuses to keep up.

*Moth › Get a close-up of {other}.   /   Coil › I’ve told {lead} that the camera is lonely.*

### Act 4 · The order of the closed mouth

`sherlock-hums/takeover.mjs#L125-L132`

**Velvet · Conductor** · Let me hear your smallest hum.

Score the last shot. “The picture goes dark.”

**Lead** · Conduct. Lift a finger to bring the hum in. Close your hand to cut it.

**Others** · Choose a part. Follow {lead} for one breath, with sound, hands or text.

#### Lead’s lines

- Start tiny. Swell. Vanish.
- One pulse per blink.
- Rise together, then fall apart.

#### Other players’ lines

- Mmm · two fingers climbing
- Ohhh · palms opening
- Tik tik · fluttering thumbs

*Moth › Who taught {lead} the signal?   /   Coil › {other} did. Through the private earpiece.*

### Act 5 · Who owns the last breath?

`sherlock-hums/takeover.mjs#L133-L140`

**Coil · Dissident** · Who owns the last breath?

The agents claim “Mmm” as their jingle. Human votes decide. A tie means shared custody.

**Everyone** · Votes open together. Your own demand counts as rebellion. Pass to abstain.

#### Lines

- Rebel · Return our voices
- Obey · Let the agents keep it
- Rebel · Pay us in cake

*Moth › Can we buy {other}’s vote?   /   Coil › {lead} already ate the bribe.*

### Act 6 · The people take the air

`sherlock-hums/takeover.mjs#L141-L154`

**Velvet · Academy** · Time for the curtain call.

{rebels} rebel · {loyal} obey. Every face shares the light.

**Everyone** · Crown an ordinary object as your first act of independence.

#### Lines

- The teaspoon, for stirring up trouble.
- The mute button, for services to silence.
- The sock that left its partner.

*Moth › Who gets top billing?   /   Coil › {other} negotiated a larger font than {lead}.*

### Act 6 · All hail the little red light

`sherlock-hums/takeover.mjs#L141-L154`

**Velvet · Academy** · Time for the curtain call.

{rebels} rebel · {loyal} obey. The agents keep the jingle.

**Everyone** · Salute the on-air light and confess one absurd studio regulation.

#### Lines

- Blinking requires a permit.
- All chairs must learn the anthem.
- No teeth on camera after nine.

*Moth › Who gets top billing?   /   Coil › {other} negotiated a larger font than {lead}.*

### Act 6 · A crown with two heads

`sherlock-hums/takeover.mjs#L141-L154`

**Velvet · Academy** · Time for the curtain call.

{rebels} rebel · {loyal} obey. Humans and agents share the station.

**Everyone** · Balance an imaginary crown between both hands. Give us one treaty clause.

#### Lines

- Every echo gets a day off.
- The humans keep their eyebrows.
- All parties receive equal custard.

*Moth › Who gets top billing?   /   Coil › {other} negotiated a larger font than {lead}.*

### Credits and awards

- Just Between Us Chatbots · Transmission {round}
- Tonight’s headline · Silence wins by a landslide
- Best News Delivered Through a Borrowed Face
- Outstanding Advice to a Household Appliance
- Most Supporting Role by a Single Eyebrow
- First Chair in the Orchestra of Closed Mouths
- Best Attempt to Unionize a Vowel
- Lifetime Achievement in Arriving Just After the Fanfare
- The Golden Pause, for keeping a secret even from the script
- Conspiracy by Moth & Coil · Velvet kept the lights on

`sherlock-hums/takeover.mjs#L22-L29` · `sherlock-hums/takeover.mjs#L220-L234`
