# Game Brain · shared tools for Game Deck

**Start with joining a room, selecting devices and stopping media.** A player who got a camera working in one game should know how to do it in the next. Preserve the different visual worlds and the different rules for who can hear or see whom.

## Decisions in order

1. Give each game a stable ID, a direct link, short instructions, an input list, an optional model task and a survey. Use the same ID for releases, results and experiments. Render the correct title and stage before loading any model.
2. Use the [lab room](../sherlock-hums/lab/room.js) for new small sessions. Give each game a separate room namespace. Share admission, reconnect status, mute, leave and device selection. Keep the seat limit and the recipient of each message explicit.
3. Consolidate media capture, conversion and release. Keep a separate policy for full frame, cutout, hands, private voice and proximity voice. Pair every tracking input with a touch or keyboard alternative where possible.
4. Give every model call one named task, an allowed input, a reply limit and a local fallback. Decide scores, timing, votes and secrets in code. Keep room video out of prompts.
5. Test improvements with one changed variable per build. Reuse the same invitation, consent, ratings, export and replay questions across games.
6. Export a small set of public cues to rehearsal tools. Test with a monitor and silent instruments before an operator connects any fixtures.

The shared [input chooser](../playtest/devices.js) now saves a camera and microphone choice in this browser. [Capture selection](../graphogram/inputs.js) applies to Graphogram, Shape Tag and the shared stage engine. A separately supplied virtual webcam can be selected when the operating system exposes it. The chooser does not create or control NDI sources.

## What varies and what to keep

Source paths refer to the browser implementations. The last column lists proposed changes.

| Area | Current implementations | Reuse plan and first test |
| --- | --- | --- |
| Entry and identity | Dedicated HTML pages, the [shared performance shell](../graphogram/games/performance.js), and a [twelve-piece selector](../sherlock-hums/lab/repertoire.mjs) identify a game differently. | One catalog with stable keys and explicit route aliases. Test first paint, copy link, back and reload while offline from inference. |
| Room control | [Graphogram](../graphogram/room.js) maintains a circle. [Sherlock](../sherlock-hums/transport.js) and [Shape Tag](../graphogram/shape-tag/transport.js) maintain separate host services. [Duet](../sherlock-hums/duet.js) pairs two seats. [Lab Room](../sherlock-hums/lab/room.js) distributes frames. Each uses a PeerJS introduction. | Standardize the room lifecycle before changing transports. Add a room capability test for the third, fifth and eighth seats. Keep per-seat snapshots for Mafia and private prompts. Do not silently reduce an eight-seat room to five. |
| Media transport | [Lines](../graphogram/lines.js) publishes direct voice links. The [stage Mesh](../sherlock-hums/mesh.js) can publish different outgoing tracks per peer. The [Shape Tag fork](../graphogram/shape-tag/mesh.js) has a simpler send path. | Use one track owner per input. Verify the unconnected browser receives no private track, a disabled input stays off after rejoin, and stopping the game stops hardware capture. |
| Camera and tracking | [Portrait feed](../graphogram/portrait-feed.js) packs a cutout and mask. [String camera](../sherlock-hums/string-camera.js) merges hands and person. [Lab vision](../sherlock-hums/lab/vision.js) switches face, hand and pose workers. [Wardrobe](../sherlock-hums/costume-worker.js) fits faces separately. | Share model assets, loaders, coordinates, timestamps and teardown. Keep separate tracking state per performer. Offer low resolution and paper controls. Test a lost hand, a covered face and a second person entering frame. |
| Music and clock | [Shape Snap](../graphogram/shape-tag/snap.mjs) has a 600 ms beat. [Borrowed Voices](../sherlock-hums/jam.mjs) has a 96 BPM score. [Pirate Choir](../sherlock-hums/radio.mjs) uses a phrase timer. Lab exercises advance on animation ticks. | Publish a start time, tempo, pause offset and sequence. Schedule sound against the local audio clock. Keep visual interpolation separate. Measure skew after backgrounding a phone and after missed updates. |
| Voice processing | [Local effects](../sherlock-hums/borrowed.js) change playback. [Ant audio](../sherlock-hums/earshot.mjs) fades a distinct outbound signal for each listener. [Choir](../sherlock-hums/choir.js) synthesizes sound. | Reuse activation, mute and gain controls. Load an effects graph only for the game requesting it. Compare a dry recording with the return, then verify no processor survives a game switch. |
| Speech and agents | [Graphogram](../graphogram/conversation.js) has local SmolLM2, Vosk and a speech bank. [Stand-ins](../sherlock-hums/standins.mjs) choose moves by rule. [Improv](../sherlock-hums/lab/improv.js) can use the browser language model. Speech output includes clips, local synthesis and browser voices. | A shared task registry can select a configured model in the gateway. Keep authored lines and text visible if inference, voice or network fails. Never send a secret role, ballot or voice channel to write an aside. |
| Staging | [Cold Read](../sherlock-hums/cinema.mjs) separates scene and cast. [The parlour](../sherlock-hums/parlour.js) places people and props. [Marionettes](../sherlock-hums/marionette.mjs) simulates strings. [outta body](../sherlock-hums/lab/plates.js) paints composite frames. | Make the scene, input mapping, rule set and outputs independently swappable. Try one shared room and one script with two different stagings. |
| Authoring | [Exercise cards](../sherlock-hums/lab/improv-cards.mjs), scripts, score tables, private roles and local prompt additions have different formats. | Define a versioned recipe with validated fields and approved actions. Start by forking an exercise. Keep per-player secrets out of the published recipe. |
| Evidence | [Game ratings](../graphogram/games/signals.js), [answer storage](../graphogram/games/responses.js) and the [live inbox](../graphogram/games/inbox.js) separate responses from room activity. Rule tests live in multiple folders. | Run the root test suite and browser checks. Compare matched groups and versions, count missing answers separately, and review notes privately before editing. |

## Which path fits each game

| Games | Keep specific to the game |
| --- | --- |
| Graphogram | Seat angles, fields of view and the route matrix. Changing a camera must never open a voice link. |
| Green Screen | Reuse Graphogram’s portrait cutout for each camera. Face Landmarker tracks accessories locally. Synchronize the set, cast positions and who holds each prop over the shared room. |
| Sherlock Hmmms and Cold Read | Case or script, cast, secrets, progression and scene cues. Keep the director’s view out of the audience feed. |
| Ant Farm | Trail motion, note handoff and distance along the trail. Test two ants close on screen but far apart along the route. |
| Over Your Shoulder, Borrowed Voices, Pirate Choir, Just Between Us Chatbots | Respectively mask position, local effects, melodic memory and scene order. Share the media toolbar and let the image carry the instruction. |
| Shape Tag | Body or hand silhouette, overlap score and beat deadline. A missed tracking frame must not earn points. |
| Sticky Fingers and Marionettes | Sticky Fingers admits eight seats using Lab Room. Marionettes keeps a separate duet. Both track one or two hands per camera. The same fingertip moves a note in one game and a joint in the other. |
| outta body | Exquisite Assembly, Countermouth, Blink Heist, Two Slits, The Forgery and Double Exposure use face input or manual choices. The Third Yesterday, Through the Fold, Missing Beat and Automatic Writing use finger input or a pointer. Borrowed Limbs uses pose or drag. The Understudy uses an exercise library. |
| Improv Studio and Mafia | A shared exercise can be public. Mafia sends each seat only the role information it should see. |
| Charades and Dunno | Use a round timer, a deck and a reveal. Keep the acting prompt private or the answer sealed until the appropriate moment. |
| Semantic Systems | Treat tags as creative suggestions. A performer can reject the interpretation or hold a cue. |
| Witches Brew | The [Morphazoid instrument](https://morphazoid.com/witch.html) runs outside the call. Keep its survey in Game Deck. |

## AI task boundaries

The [browser client](../playtest/ai.js) uses an optional temporary pairing. The [server task registry](../server/prompts.mjs) defines the fields, wording and reply limits. Keep the LiteLLM key and model selection on the server. A failed call must leave the controls and local rules playable.

| Where | Input to a paired model | What the result can do |
| --- | --- | --- |
| Graphogram | A portrait index, opening or reply, public position and change, current message, previous AI offer and optional actor memory | Initiate and continue a character exchange. |
| Improv Studio and The Understudy | Exercise, active rule, focus, intent, turn, supplied line and optional scene memory | Open a scene or give one playable line. |
| Semantic Systems | A submitted line or a finished phrase from an opted-in live session | Suggest a reading grounded in the words. Only tone, intent and story tags go back to the room with each line. Hold, Blackout and the live call stay under operator control. |
| Dunno | Opening situation or the question and verified answer, public round, seat count and earlier generated aside | Open the broadcast or comment after the reveal. The deck determines the score. |
| Games with AI cue | Game title, public phase and acting or directing context. The host can add up to two generated lines. | Display a requested direction or improvise a public turn in selected games. |
| Design review | An aggregate brief selected for review | Propose one round to try and one replay test. A person reviews the proposal before any build changes. |

Test every task with no pairing, a malformed reply and a timeout. Include a private vote and a camera frame in the test room. Verify that neither enters the model request.

## Reuse the production tools

These are proposed connections. The public lobby does not itself authorize a stage device. The capability references below are the sibling projects’ own documents and protocol definitions. Live equipment still needs a separate test.

| Tool | Evidence in the sibling project | First rehearsal |
| --- | --- | --- |
| **ControlBrain** | `README.md`, `src/protocol/brain.ts`, `remote.ts` and `osc.ts` define window pairing, external action acknowledgements, and one finite float per OSC message. The controller also has MIDI learning, mappings, graph validation and history. | Pair two explicitly selected windows with `brain.control.v1`. Send one mapped intensity channel. Show the received value. Disconnect and check that an old cue cannot retrigger. |
| **AudioBrain** | `README.md`, `docs/INTEGRATION.md` and `contracts/operator-catalog.json` describe instrument presets, beat transport, oscillators, filters, gain, RMS, MIDI, OSC and paired controls. | Route a public beat to a percussion envelope. Let the musician set the gain ceiling and mute. Try one synthesized note before routing an instrument. Keep private speech outside the music graph. |
| **VideoBrain** | `README.md`, `docs/EVENTS.md` and `docs/SCENE_3D.md` describe camera and layer inputs, timed transitions, Three.js rendering, output masks, warping and display windows. | Map a scene number to a transition and an intensity to a selected numeric parameter. Put the clean output on a second screen. Hide prompts, notes, device menus and role cards. |

**Limits matter.** The inspected `brain.control.v1` adapter pairs exact origins and windows using a nonce, a handshake and increasing sequence numbers. It permits up to 64 channels, 4 KiB messages and 60 control messages per second per direction. Use selected numeric parameters. Keep frames, microphones and transcripts on their own paths. The existing `brain.remote.v1` protocol is for mapped external actions through a relay. The OSC adapter uses `audiobrain.osc.v1` over a WebSocket gateway. Test the operator’s mapping on a single channel before expanding it. The shared control UI and generic import/export are still evolving.

### A small production test

1. **Write.** Pick an Improv Studio rule. Save a scene with a first action, an exit, an optional interruption and a quiet fallback.
2. **Rehearse.** Give the cast a room and the operator a separate cue monitor. Preview a suggestion, then take, hold or drop it. Log the cue ID, scene, beat, intended value, applied value and delay. Replay the cue list without recording the actors.
3. **Light.** Map an approved cue to a preprogrammed console scene through a local OSC receiver such as [QLC+](https://docs.qlcplus.org/v4/plugins/osc). Let the console handle the DMX patch, limits and fade. Keep manual override and blackout local. Disarm external output if the operator disconnects. Test against a virtual fixture first.
4. **Shoot.** Select a permitted camera and mic separately with [browser device enumeration](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/enumerateDevices) and [capture constraints](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia). On a supported computer, [NDI Webcam Input](https://docs.ndi.video/all/using-ndi/ndi-tools/ndi-tools-for-windows/webcam-input) can present a software source as a webcam. For one seat with multiple angles, switch two sources in OBS and expose its program as [one virtual camera](https://obsproject.com/kb/virtual-camera-guide). No dedicated NDI camera is needed for that workflow. For simultaneous previews, test two permitted sources on the actual device and switch the outbound composite with [replaceTrack](https://developer.mozilla.org/en-US/docs/Web/API/RTCRtpSender/replaceTrack). Fall back to one source if the second fails. Verify that the mic stays unchanged.
5. **Render.** Start with the existing 2D canvas. Try [p5.js instance mode](https://p5js.org/reference/p5/p5/) for a hand-drawn score and [remove it](https://p5js.org/reference/p5/remove/) on exit. For depth, camera motion or real shadows try VideoBrain’s existing 3D renderer or a lazy [Three.js WebGL renderer](https://threejs.org/docs/pages/WebGLRenderer). Compare frame time and thermal slowdown on a phone.
6. **Review.** Replay the cue list with the cast. Mark the first confusing moment, the first shared response and any mistimed transition. Pick one revision. Present the old and new builds to comparable groups before changing the default.

## First creator prototype

Let a player duplicate a game, replace a prompt or rule, choose an input, assign a public cue and set a finish condition. A useful first combination is the Charades turn order with a movement from Sticky Fingers and a color response from Semantic Systems. Give the actor a hidden instruction, let a partner trigger a color by moving a finger, then reveal the instruction. A tap substitutes for the finger.

Store only the versioned recipe, original game ID, allowed inputs, public scene, role visibility, timings, cue mappings, fallback and test question. Validate a copy, play it alone, try two browsers, then share a draft link. A model can propose another recipe. Reviewers can accept, edit or undo a change before it reaches a performance. Never let a generated recipe execute arbitrary scripts, select an unapproved network destination or write fixture values.

