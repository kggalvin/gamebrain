import {studyGuides} from './experiments/help.js'
// Keep instructions usable before camera permission, a model download or a second player.
const guide = (steps,tech,ideas) => ({steps,tech,ideas})
const gateway = 'Optional AI uses a configured LiteLLM gateway. Any chat model available to the server key may receive the request.'
const lab = 'One to five players over PeerJS and WebRTC. Camera and mic are optional. The camera shares a masked portrait. When detection fails, a fixed crop can show background.'
const face = 'MediaPipe Face Landmarker runs in the browser. Manual controls work without it.'
const hand = 'MediaPipe Hand Landmarker tracks a fingertip locally. A pointer works too.'
const stage = 'The host runs the rules. PeerJS and WebRTC carry the room, with optional camera and mic.'
const cards = '48 exercise cards with rules and prompts. Add an exercise or use a built-in one.'
const offer = 'Play with people or enable an AI partner. Paired AI opens built-in exercises. Remember this scene shares up to four of your exchanges until you change cast or exercise.'

export const guides = {
  'singy-songy': guide(
    ['Turn on your mic, add an agent and hum a phrase. Pause to hear its reply.', 'Play the vocal pads or sample your own voice. Try Soft choir or Whisper, then record a loop.', 'Invite friends to trade sounds. Try Loop Parade together or solo.'],
    ['Each browser estimates the pitch of its own mic and synthesizes wordless replies locally. No AI account needed.', 'WebRTC carries your mix, optional video and pad activity to up to five friends. Sample files stay in this tab.'],
    ['Pass a sigh around the room.', 'Use a long vowel as a backdrop for someone else’s song.']),
  'foley-relay': guide(
    ['Share one screen. Pick A or B, or play both.', 'Press Play. Respond to each sound on your turn.', 'Let the final sound end the scene.'],
    ['Local Web Audio and a thirty-second clock. Use a downloaded Character Lab cue as the third sound. The file stays here.'],
    ['Repeat with the roles reversed.', 'Use the same cue in three locations. What changes its meaning?']),
  'five-mouths': guide(
    ['Press Play for sound. Drag to paint.', 'Choose Camera or Try demo.', 'Try Echo. Wave a hand, then hold still.'],
    ['The grid turns light into five competing species. Web Audio plays their captures. Video stays in the browser. The camera uses the Device Lab selection and mask. No microphone.'],
    ['In Devour, reprint a face on every downbeat.', 'Close your eyes and guess when the balance changes.']),
  ...studyGuides,
  graph: guide(
    ['Drag YOU around the circle.', 'Tap a player to connect. Tap again to disconnect.', 'Use the mic or type to an agent. Choose Show panel → Character Lab to assign voices, models and reply settings. Hosts can free seats with ×.'],
    ['PeerJS and WebRTC route voice links. Canvas draws the view. MediaPipe Selfie Segmentation cuts out camera backgrounds.',
      'Paired agents can start a conversation. Choose an optional paired voice to read replies using credits. English mic transcription runs locally. Remember this exchange shares up to four of your exchanges with this character. Solo memory stays in your browser until you forget it. Unpaired replies run on this device.', gateway],
    ['Preview who can hear you before the mic opens. Count unintended connections.', 'Compare dragging with two large step buttons on a phone.']),
  hmm: guide(
    ['Pick an object. Your role appears after the scream.', 'Share film or secretly frame two guests. Answer both questions about the victim.', 'An object in the photo means its owner was there. Vote for the guest whose answers contradict both photos. A tie lets the killer escape.'],
    [stage, 'The host deals private roles, develops the photos and counts votes. A six-voice choir and a recorded narrator follow the host clock.'],
    ['Can new players find the evidence without help?', 'Try a second case as the killer. Which guests would you frame?']),
  brew: guide(
    ['Tap the picture to start sound.', 'Stir with the ladle.', 'Pull the hair back to quiet the voice.'],
    ['A separate solo instrument on Morphazoid. Use touch or a mouse and speakers. No camera, mic or language model.', 'Return to Game Deck to leave feedback.'],
    ['Show a single curved stroke near the ladle. Time the first sound.', 'Try stirring by holding one spot for players with limited reach.']),
  green: guide(
    ['Turn on your camera. Pick one of 90 sets, such as the newsroom.', 'Drag and resize yourself. Try a hat, glasses or a moustache.', 'Pass a prop to a friend. Line up the cast, swap places or spotlight one person.'],
    ['One to five players share a stage over PeerJS and WebRTC. The mic is optional.', 'MediaPipe cuts out the background and tracks facial landmarks locally with Face Landmarker. A fallback crop can include some background. 30 accessories include museum photographs and theatrical wigs. No chat model.'],
    ['Pass one prop around the cast. Watch for missed handoffs.', 'Try a hat and glasses together. Check the fit when you lean or turn.']),
  shape: guide(
    ['Turn on the camera.', 'Fit the outline before the snap.', 'In Tag, take turns making the next outline.'],
    ['PeerJS and WebRTC. MediaPipe segments the body or tracks hands. Scoring compares the overlap with the total area of both shapes.', 'The beat runs at 100 BPM. The timer and scoring run in code.'],
    ['Compare the snap heard on two phones with the frame that scores.', 'Try the same outline seated, standing and in low light.']),
  film: guide(
    ['Pick a scene and press Read solo or Direct.', 'Press Action. Read the big line and play the italic direction.', 'In comedy, choose the next move. Use Back to try another.'],
    [stage, '15 scripts, layered photos, MediaPipe face fitting and Web Audio effects. Live from My House has two anchors. The director can put a cast member in the inset with Shot. Change Hair for a wig. Weather scenes can fetch a city forecast from Open-Meteo.'],
    ['Place lines near the camera. Compare eye contact between takes.', 'Let one actor call for a pause without losing the current line.']),
  strings: guide(
    ['Turn on Camera or drag a paper fingertip.', 'Play a duet with the mirror or invite up to seven friends.', 'Stretch to lower the pitch. Wiggle for vibrato. Flick or press 1–5 to pluck.'],
    ['WebRTC carries masked video and optional voice. Person + hands shows your cutout. Hands only shows tracked hands. Mask edges can include nearby objects.', 'MediaPipe tracks up to two hands per camera. Each browser plays the strings with Web Audio.'],
    ['Play the same three notes with paired and crossed fingers. Ask which mapping was easier to repeat.']),
  assemblage: guide(
    ['Pick an experiment.', 'Try the controls or turn on your camera.', 'Invite someone and trade turns.'],
    [lab, 'Canvas draws twelve experiments, including photo collage and Night press. Each loads only the tracking it uses. The Understudy can use a language model.'],
    ['Let the next player choose the experiment. Check that the call and camera survive every switch.']),
  doll: guide(
    ['Turn on Camera or drag a dot. Choose 2 hands and show both palms to play two puppets with one camera.', 'Move the palm to carry the puppet.', 'Lift individual fingers to pull its strings.'],
    ['Two cameras share silent video and hand positions over WebRTC. Mirror adds a stand-in.', 'MediaPipe tracks up to two hands per camera. Canvas draws simulated joints. The middle finger controls the head, the outer pair the wrists and the other two the knees.'],
    ['Try one lifted finger at a time. Record how often the wrong limb follows.', 'Cross hands in the middle to check for swapped puppets.']),
  trail: guide(
    ['Let your ant walk. Turn to change direction.', 'Switch on your mic to talk as you pass.', 'Leave a note for the next ant.'],
    [stage, 'A generated path determines encounters. Web Audio adjusts the outgoing mic gain separately for each listener by distance along the path.'],
    ['Try short and long fades. Ask how many words players hear on a pass.', 'Keep two ants on nearby bends and check for sound leaking across the wall.']),
  eye: guide(
    ['Let the creature perch on your shoulder.', 'Mime the gift.', 'Compare what you saw with its story.'],
    [stage, 'The creature follows the edge of a camera cutout. The game assigns gifts. A paired creature can improvise around them.'],
    ['Measure how often the creature loses its perch when you lean sideways.', 'Save the first surprise for the third exchange. Ask who noticed.']),
  patch: guide(
    ['Enable sound.', 'Use a test tone or speak into the mic.', 'Adjust one effect, then trade control.'],
    [stage, 'A 96 BPM score drives Web Audio effects. Each listener processes the incoming voice locally. The processed audio stays on that device.'],
    ['Play a short phrase dry and processed. Count words the listener misses.', 'Test the handoff with headphones and phone speakers.']),
  radio: guide(
    ['Turn on sound.', 'Listen to the four notes.', 'Echo the pattern when it is your turn.'],
    [stage, 'Web Audio synthesizes the choir. A clock drives the notes. A paired conductor can invite the next gesture.'],
    ['Compare a flashing beat with an audible count-in. Measure correct first echoes.']),
  bots: guide(
    ['Read the current cue.', 'Play your part or pass.', 'Vote on the ending.'],
    [stage, 'Six acts rotate roles and end in a vote. Paired stand-ins improvise from their role, phase and two recent generated cues.'],
    ['Compare two short acts with the full run. Ask when players wanted to switch roles.']),
  improv: guide(
    ['Choose an exercise.', 'Read its rule and play one turn.', 'Trade lines with a friend or tap Next cue.'],
    [lab, cards, offer, gateway],
    ['Try the same opening with a person and a model. Count replies that give the next actor something specific to do.', 'Test a one-minute version of a team exercise.']),
  mafia: guide(
    ['Check your private role.', 'At night, follow your own cue.', 'By day, discuss and vote.'],
    [lab, 'Scripted seats fill the group to five to eight players. The host deals roles and sends each player an individual view. Code resolves the night and the vote.'],
    ['Check a spectator screen for leaked roles during the first night.', 'Compare timed discussion with a ready vote.']),
  semantic: guide(
    ['Type a line or choose Speak, then Live cues.', 'Watch the tags change as you talk. The room gets the finished phrase.', 'Open Reading to see the shift, stakes and a direction to try.'],
    [lab, 'Local rules and optional AI choose from 17 tones, 18 intentions and 18 story beats. A paired reading can quote the line and suggest subtext, stakes and a playable choice. Those notes stay on your device after the reply.', gateway, 'Live speech uses immediate local tags. You can opt into AI for a single live session. The browser may use a speech service.'],
    ['Read the same line twice with different intentions. Ask the actor which cue fit.', 'Compare audience reactions to immediate and slow color changes.']),
  charades: guide(
    ['Use the deck or add your own prompts.', 'Act out your prompt in silence.', 'Everyone else guesses aloud or types.'],
    [lab, 'A host timer and a private prompt drive each turn. Typed guesses can match automatically. The actor can credit a spoken answer. No model judges the performance.'],
    ['Try an all-seated deck. Compare passes with the original deck.', 'Check that the answer stays hidden on every guessing screen.']),
  trivia: guide(
    ['Start a round.', 'Choose an answer before time runs out.', 'Read the reveal and play the next question.'],
    [lab, 'A five-question deck with sources determines the score. Voice uses browser speech synthesis. The optional model writes a short aside after the answer is revealed.', gateway],
    ['Compare a silent host with spoken questions. Count missed deadlines.', 'Ask players to explain one surprising answer after the round.']),
  specimen: guide(
    ['After 3, 2, 1, hold the expression or tap Print.', 'Collect all five pieces.', 'Drag the face and pick an action.'],
    [lab, face, 'Canvas cuts pieces from video or paper. When tracking fails, center your face and tap Print. Crops stay in memory during the assembly.'],
    ['Compare the countdown with a shutter flash. Count early poses.', 'Ask another player to guess the action from the assembled face.']),
  twins: guide(
    ['Open your mouth or hold Open.', 'Close when your partner opens.', 'Pass the note back and forth.'],
    [lab, face, 'Jaw movement and a timed overlap rule decide the handoff.'],
    ['Try a visual baton just before the handoff. Compare simultaneous openings.']),
  shutter: guide(
    ['The witness blinks.', 'The thief holds Steal while the eyes are shut.', 'Release before they open.'],
    [lab, face, 'The host compares the blink and steal intervals. Solo play supplies a timed witness.'],
    ['Try a longer blink window on slow connections. Compare missed steals.']),
  past: guide(
    ['Point or drag to a spot. Stamp it.', 'Place three marks.', 'The next player repeats the order from memory.'],
    [lab, hand, 'The host checks the order and distance of each mark.'],
    ['Try two marks before three. Count how many players complete the sequence unaided.']),
  knots: guide(
    ['Find the named joint.', 'Move it to the red disk or drag a dot.', 'Pass the turn.'],
    [lab, 'MediaPipe Pose Landmarker Lite locates joints. The host checks each position against the target.'],
    ['Try upper-body targets only. Compare seated and standing completion times.']),
  worm: guide(
    ['Watch the seed enter the fold.', 'Move up or down with a finger or drag.', 'Catch it at the exit.'],
    [lab, hand, 'A delayed trajectory determines where the seed returns.'],
    ['Compare a fixed delay with a variable one. Ask when the catch feels predictable.']),
  slit: guide(
    ['Check whether to match or oppose the lead.', 'Choose Light or Dark privately.', 'Wait for the reveal.'],
    [lab, 'Buttons commit each choice. The host resolves the pattern once everyone locks in. Camera portraits are optional.'],
    ['Alternate lead players after each reveal. Compare how often everyone agrees.']),
  echo: guide(
    ['Watch or listen to the pulse.', 'Find the gap.', 'Pinch or tap Beat on the missing beat.'],
    [lab, hand, 'Pinch detection and the Beat button feed the same timing check.'],
    ['Compare timing errors for touch and pinch on the same device.']),
  forgery: guide(
    ['Study five prints.', 'Watch for a change after the cut.', 'Pick the number of the altered print.'],
    [lab, 'Canvas draws the ornaments. The host picks one change and checks the selected number.'],
    ['Test small screens with sound muted. Check which ornaments are still distinguishable.']),
  spirit: guide(
    ['Follow the red dot with a finger or drag.', 'Trace your part of the knot.', 'Hand the pen to the next player.'],
    [lab, hand, 'A shared curve is split into timed arcs. Canvas draws successive strokes.'],
    ['Preview the first inch of the next arc. Compare gaps at handoffs.']),
  carbon: guide(
    ['Move your nose to the cross or drag your print.', 'Line up the portraits.', 'Hold together.'],
    [lab, face, 'Canvas layers portraits. The host checks the group’s distance from a common target.'],
    ['Test a larger target with three players. Time the first shared hold.']),
  class: guide(
    ['Pick an exercise.', 'Play the first line.', 'Take the next offer and respond.'],
    [lab, cards, offer, gateway],
    ['Compare a question with a statement as the first offer. Count how many turns the scene lasts.'])
}

