# Browser checks for Game Deck

These checks used Chrome with simulated media on 20 December 2026. They are separate from user ratings. No player opinions or physical-device measurements are inferred.

| Area | Result |
| --- | --- |
| Lobby | Opened all 31 settings panels locally and checked all four tabs. Table and gallery fit 320, 375, 390, 768 and 1120 CSS pixels. A Green Screen survey appeared in both local results views. |
| Green Screen | Two Chrome contexts exchanged masked cameras, moved and swapped actors, changed sets, passed a prop and used Spotlight. Tested camera denial and retry, microphone toggling and blocked autoplay. |
| Graphogram | Verified the Across strip above a centered circle with settings collapsed at 375, 770 and 1400 pixels, including panel toggling. |
| Cold Read | Directed two anchors and a third reporter across three Chrome contexts. Cut to each inset and back on one cue. A guest changed wigs while on screen. Checked all three new comedy branches and retakes. |
| Improv Studio | Tested the exercise library, scripted and people-only modes, camera toggling and sending a guest reply at desktop and mobile widths. |
| Marionettes | Two browser contexts tracked two hands each. Verified 5, 10, 15 and 20 strings, all 14 puppet choices, silent video and no mic requests. |
| Sticky Fingers | Eight Chrome windows joined via PeerJS, synchronized 16 paper hands and 40 strings, changed a custom pair and recovered after a departure. Separate WebRTC loopback used eight simulated cameras and mics. Also checked solo two-hand and one-hand photo inputs and phone widths. No physical eight-device test. |
| Published cameras | The previous release received moving frames in 18 camera games on GitHub Pages. The masking revision passed the 18-game local run. Witches Brew opened externally and does not use a camera. |
| outta body | Changed among all 12 experiments with the same live camera, at desktop and phone widths. Tested denied access, manual controls, retry and two feeds in a room. The two-feed check used a local signaling stand-in. |
| Exquisite Assembly | Blocked the face model, used the center crop and completed the five timed prints, movement, actions and reset. |
| Ant Farm | Linked two Chrome contexts through PeerJS. A synthetic mic faded from silence to full level near a crossing. A note reached the other player. Tried turning, adding stand-ins and leaving. |
| Charades and Dunno | Two contexts joined by code. Checked media, private prompt visibility, actor change, scoring and five-question rounds. |
| Semantic Systems | Tested two peers, manual cues, Hold, Blackout, simulated interim speech, restart after silence, recent lines and a simulated gateway. Three fictional lines returned seven fields on the paired local model after tuning. Checked that only finished speech reached the other tab or model, with fresh opt-in for live AI. |
| Event timeline | Connected two testers to one host through PeerJS. Checked separate text consent in Improv Studio, player filtering, stop, leave, reload, JSON download and deletion. |
| Survey | Two published tabs sent and edited a Dunno rating. The host saw a single updated response and its note. The aggregate brief omitted the note. |
| AI | Exercised the local adapter against a simulated LiteLLM upstream. Tested model ordering, unavailable aliases, timeouts and malformed replies. Production inference needs a server-side LiteLLM key. |

## Repeat with people

Use the [observation sheet](rubric.md). Try separate networks, actual phones and external microphones. Check whether people find the camera button, see where their image goes and can tell who hears them. Ask for one improvement after a second round. Save observations privately. The camera smoke test does not evaluate facial tracking, voice intelligibility or how much anyone enjoyed a game.
