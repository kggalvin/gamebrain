# Graphogram

A live video circle for up to eight people and AI performers. Drag a seat, turn the room, or connect two voices. Choose **Across** to see the world through your seat while keeping the circle in view.

[Play solo with seven agents](https://kggalvin.github.io/gamebrain/playtest/graphogram.html?solo) · [Open the shared room](https://kggalvin.github.io/gamebrain/playtest/graphogram.html) · [Host an invite-only room](https://kggalvin.github.io/gamebrain/playtest/graphogram.html?private)

[Game Deck](https://kggalvin.github.io/gamebrain/playtest/) lists all games. Serve the gamebrain repository root to preview the catalog, shared browser modules and standalone entries together.

## Playtests

[Playtests](https://kggalvin.github.io/gamebrain/playtest/results.html) collects feedback from the 19 games and the 12 experiments inside outta body. **Rate** opens a five-star question and optional survey. For the external Witches Brew, return to its row to rate it.

1. Select **Start playtest**, keep the dashboard tab open and share its temporary link with trusted testers. Use **Open games** to play in a second tab.
2. Testers open the link, choose any game in that tab and use the game's own invitation or room code for multiplayer. **Send to host** sends one response directly via WebRTC. A receipt confirms storage in the host browser. If a connection fails, retry or download the answer for **Import answers**.
3. Use the game, source and build filters to review scores, common problems, actions worth keeping and ideas for the next variation. **Copy AI brief** and **Summary JSON** include only aggregate results. They exclude notes, answer IDs and submission times. The dashboard proposes experiments locally. A paired tester can choose to send the aggregate brief to a model.
4. **Export all with notes** backs up every response in this browser, including free text. Keep that file private. Review and remove individual responses under **Responses**. Removing a response cannot erase copies someone already received.

There is no central database or account login. The playtest link identifies a temporary inbox, not an authenticated person. Treat it like a room code, avoid personal details and stop the inbox when done. A guest can leave from the lobby. The invitation expires in that tab after six hours. Sessions may fail on networks that block direct peer connections. A player may save locally without sending. No chat, media, room code or device data is attached to ratings.

Each browser gets one editable response per game and build. Re-importing the same answer ID keeps its latest version. These are responses, not verified unique people. The inbox is capped at 2,000 records, subject to browser storage limits. Compare similar groups and treat small samples as provisional.

Add new game IDs and action choices in `games/signals.js` and match them to `data-rate` in the lobby and on the stage. Preserve old labels when adding options so saved answers still validate. Increment `build` in `games/responses.js` for the next round of testing. Run `npm test` before publishing.

On a computer, **Show panel** opens a full-height sidebar beside both views. Expand Appearance, Agent settings or Point of view as needed. On phones, Across sits above the full Circle. Tap the caret by **Panel** under the media controls to open or close the panel.

## Try a first scene

New solo, public and invite-only rooms start full, with the host and seven agents. For a one-to-one conversation, [open Agent 2](https://kggalvin.github.io/gamebrain/playtest/graphogram.html?solo&actor=2). Links ending in `?solo&actor=1` through `?solo&actor=8` still open with just you and that agent.

In solo mode, switch to **Across** and drag seat 3 toward seat 2. Watch the shoulders meet in both views. Under **Audio connections** choose **Multiple**, connect both numbers, then switch between them in **Chat**. Only the selected agent replies. For a game, open **Help** and try **Blind Spot**.

## Playing with people

[Enter Graphogram](https://kggalvin.github.io/gamebrain/playtest/graphogram.html) on two devices to sit together automatically. The first browser hosts the public room. In public and invite-only rooms, an unconnected agent gives up its seat when another person joins a full table. A guest cannot displace a person or interrupt a private line. If every agent is connected, use **×** beside one to free a seat. If the public host leaves, the other browsers try to form a new room with their cameras and microphones off. Seats may change.

Choose a seat and type in chat, or enable **Mic** and wait for **Listening**. Paired agents can initiate a conversation and respond to a held note. In a one-to-one rehearsal, try moving closer or stepping back.

## Character Lab

Open **Show panel → Character Lab** in Graphogram or **Voice & model** in [Character Lab](https://kggalvin.github.io/gamebrain/playtest/character-lab.html). Both open the same editor for **Agent 1** through **Agent 8**. Each number identifies a portrait, which can move between seats. Choose **Apply** to save changes for the next turn. This browser remembers conversation and voice settings per portrait. Model and voice aliases stay in the paired tab for that session.

- **Reply length** sets a maximum of 8–80 words. **Tone** ranges from Serious to Funny. **Topic range** lets the agent stay on topic, follow a related idea or explore. The defaults are 12 words, Natural tone, Related topics and Quick responses.
- **Chat model** defaults to **Follow response speed**. Deliberate, Balanced and Quick each try the model shown in the editor first. A fallback can use a different provider. Pin a specific model to use only that model. Quick also listens for shorter microphone pauses, even with a pinned model. Under **Agent settings**, **Last reply** shows which model answered or whether the reply ran on device.
- **Voice** offers the English voices the browser identifies as installed on this device. If none are available, Graphogram has a built-in English voice. These selections last until the page reloads.
- **Pair AI for ElevenLabs** switches to the paired catalog. A pairing belongs to one tab. Joining a room from another device does not copy it. For a server on the same computer, leave the address blank. On a phone, enter a trusted Game Deck adapter’s HTTPS address and a fresh pairing code. The default desktop adapter is only reachable on that computer. The three-letter room code is separate. Pick a voice per portrait or choose **Shuffle voices**. With at least eight voices, picking one already in use swaps the two assignments. With fewer, some portraits share a voice.
- Open **ElevenLabs voice settings** to adjust speaking speed (0.70×–1.20×), stability, similarity, style exaggeration and speaker boost for a direct ElevenLabs voice. Speaking speed changes delivery. Response speed controls chat and microphone pauses.
- Choosing or shuffling voices checks **Read replies in assigned voices**. Clear it before **Apply** to save assignments without enabling them. **Agent voice** also lets you choose one voice for everyone or return to **On device**. A paired selection enables sound in solo play. In a shared room, turn on **Sound** yourself. Each paired synthesis, including **Hear last reply**, sends the agent’s text to the provider and uses credits. Reloading restores local speech. If paired speech fails, local speech takes over.

## Agent settings and connections

- **Text** and **Voice** times both start when the turn is submitted. The first ends when text appears and the second when playback starts. Neither includes the time spent waiting for a spoken turn to end.

- **Listen to my mic in English** uses Vosk to transcribe your mic when you select an agent in chat and enable Send to that seat. It pauses when the agent speaks. The first use downloads about 47 MB.
- **Agent replies** uses a paired model when available. Typed lines and completed speech transcripts go to that model. Otherwise, type first to load local chat (about 94 MB). An English voice downloads with sound on (18 MB). Turn this off to silence agents. Puzzle clues are written separately.
- **Remember this exchange** keeps a short record per actor. Solo memory stays in this browser until you forget it. Shared rooms keep it in memory for this visit only. Pause to stop sending earlier turns. Forget removes the stored copy on this device. See the [adapter and privacy notes](../server/README.md).

- **Audio connections** lets the host set the mode for the entire room. **One at a time** is the default. Tap a free number or face to connect. Tap another to switch, or tap the same one to disconnect.
- In **Multiple**, tap seats independently to create or remove direct connections. With eight seats, each player can have seven links. Connect to two friends and you can hear both. They can hear each other only if they connect directly. Returning to **One at a time** keeps the newest compatible pairs and closes extra lines.
- The **Connections** panel has a **Send** switch for sharing your mic and a **Hear** switch for local playback on each line. The Mic and Sound buttons control all lines together. When a person joins while your mic is already on, Send starts off for that person. If your mic is off, check Send before turning it on. Use headphones to prevent acoustic spill.
- Choose a number in the **Chat** column to send text privately, play Blind Spot or speak with one agent. Switching the chat leaves human audio alone. Each open chat keeps its own messages and draft.
- An open mic shows a live meter next to its seat number on every screen, including when it has no audio connections. The room shares a 16-step loudness reading and the seats receiving your mic. Bystanders see an animated line driven by that reading. Actual audio stays on the selected WebRTC routes. When you mute, the meter disappears and the last pulse trails off. Agent speech stays local.
- In **Circle**, drag **YOU**. As host, try dragging 3 beside 2 or directly onto 2, then switch to **Across**. Drag a number to separate overlapping figures. Each camera or portrait extends out from the thin ring. Its field of view starts at the same point on the ring. Near and Far set the widths there and opposite you as percentages of the distance between those points. In **Across**, a short panorama spans the top of the room. The square Circle below stays interactive. Move your seat or drag the panorama to turn, and select a person in either view to connect. Each arrow moves you 15° for a full turn in 24 steps. Shift and an arrow move 5°. The degree marks stay fixed in the room. People can overlap or slide partly out of view.
- **Appearance → Camera video** switches the live cutouts in both views between Color and B&W. The choice stays on this browser. The dial on the circle shows your seat angle.
- **Appearance → Avatar skin** switches between **Bright**, the simple, saturated faces, and **Wireframe**, the default detailed portraits in seat colors, with rose for seat 1 and brown against yellow for seat 3. It changes both views on your device and leaves live camera feeds alone. Your browser remembers the choice.
- **Appearance → Avatar size** starts at 150% and scales all portraits and videos from 70% to 180%. Across unrolls the circle at shoulder level, so neighbors who touch in Circle also touch in Across. The wall shows the colors behind their heads in Circle, including your own field and its overlaps. Turn on **Show grid in Across** to see the curved wall.
- **Blend mode** applies in both views. **Balanced** combines light and pigment and varies the center with the positions and view widths. **Additive** gives a white center at the default light level. **Subtractive** mixes yellow and blue to green. **Multiply** darkens overlapping layers. Move **Overlap light** to tune the shared areas. Your browser remembers these choices. **Reset** next to Appearance restores the defaults without moving any seats.
- **Hide panel** and **Show panel** toggle the controls and chat. **Add agent** fills one empty chair at a time up to eight occupants including you. **×** beside an agent frees the seat. **Re-space** restores even spacing. Hosts can match agents’ view widths to their own.
- **Help → Play Blind Spot** starts an optional hunt for eight symbols. Tell your partner what you see behind their chair. Their clue helps you identify the symbol behind yours. If a wall is hidden, move opposite one another or widen both views.

**Invite** copies a link to the current room. For a separate table, choose **Invite → Start invite-only room**. Share the three-letter code or the new link privately and keep the host tab open. Choose [Open solo](https://kggalvin.github.io/gamebrain/playtest/graphogram.html?solo) to play with the agents on your device.

Mic, camera and speaker controls sit at the bottom on phones and at the top on larger screens. Camera and mic start off. A live mic can follow your deliberate tap on an available person. Your microphone stays on when you change modes. Disconnecting the last private line outside room audio switches it off. Everyone in the room can see an enabled camera. Cameras appear in color. Choose **Appearance → Camera video → B&W** to change your local view. The browser uses [MediaPipe Selfie Segmentation](https://github.com/google-ai-edge/mediapipe) or a fixed cutout, and some background may show through.

Both skins for the eight portraits use [MakeHuman’s CC0 mesh data](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md), with geometry credits in `people.js` and `wireframe.js`. Bundled software and font notices are in `vision/`, `peer-licenses.txt` and `fonts/`.

## Running the project

The repository root is a standalone static site. GitHub Pages publishes the root of `main` after each push. Keep the trailing slash in subdirectory deployments and keep the bundled models, media and license notices together. Serve the app over HTTPS or localhost. Run the geometry and room checks with `node --test tests/*.test.mjs` on Node 22 or later.

The room host is a browser tab. PeerJS supplies signaling and a STUN server assists direct WebRTC connections. This test build has no TURN relay, so some networks cannot connect. Short room codes are easy to guess. Anyone with the invite code can try to join. Avoid sharing sensitive material in the public room.

See [speech credits](speech/NOTICE.txt) and [voice credits](speech/voice/NOTICE.txt) for the on-device components.

### Room audio

Anyone can tap **Everyone** to link every pair or **Talk to all** to connect their voice to each seat. At eight seats these draw 28 lines and seven lines respectively. Microphone streams go only to human peers. Agents receive a question only when you ask one. A live mic follows its owner's own request. If another player opens the room, **Mic held** keeps your existing mic live on your device without broadcasting it. Choose **Share my mic** to join Everyone. If your mic is off, tap **Mic** to join. Everyone present and anyone joining can hear live room mics. **End** restores the private connections and their Send settings. Each enabled connection shows a wave, including the agents you can use for practice. Only the selected agent responds on a private line. Private chat stays on its selected line.

**Ask for everyone** appears in Everyone mode if an agent is seated. Choose an agent seat, type a question and tap **Ask**. Or share your mic, tap **Ask by mic** and wait for Listening. One completed phrase is transcribed on your device and sent to the host. Everyone receives the question, answer and one copy of the host’s synthesized audio over the WebRTC data channel. Turn on Sound to hear it. Talk to all keeps this feature off. Changing modes clears the room conversation and cancels pending answers.

For a paired model, the host should open **Everyone**. Otherwise the host browser uses the local chat model for the room. Private agent chat stays separate. The temporary jam service provides eight ElevenLabs voices to the published Graphogram page. Agent replies and voice tests go to the speech service. No pairing code is required for these voices. Voice choices for shared answers come from the host. If cloud speech fails, the text still arrives and devices can use local speech.

**Bell**, **Knock** and **Count in** reach all browsers, including people outside your audio connections. Tap once in the page to enable audio. Sound off keeps the visual cue. The four-beat count runs at 120 BPM. Playback accounts for estimated connection latency, though browsers and networks can introduce delay.
