# Game Deck release ledger

[Game Deck](../playtest/index.html) is the lobby. Game Brain is the shared engine. The current release includes 46 games, 12 studies within outta body and a separate [Character Lab](../playtest/character-lab.html). Both Movement prototypes have been retired.

**Delivered** means the listed feature, study or decision is available. **Plan delivered** identifies a design that still needs implementation. **Partial** identifies a remaining gap in the requested behavior. Browser checks use simulated media unless stated otherwise.

The first 45 entries preserve the original request numbers. Entries 46–60 cover the subsequent changes and tests. Of the 60 entries, 47 are delivered, five are plans, seven have open work and one requires local administration. Priority order appears at the end.

## Shared tools

| # | Status | Evidence | Next check |
| --- | --- | --- | --- |
| 1 | Delivered | The [room inventory](tool-inventory.md) compares invitations, identity, state ownership and reconnection. | Disconnect the host during a turn. |
| 2 | Delivered | The [media inventory](tool-inventory.md) maps capture, masking, tracking, speech, mixing and rendering across games. | Compare capture and release on two phones. |
| 3 | Delivered | The [shared defaults](tool-inventory.md) cover AI, rules, media, feedback and accessible alternatives. Older rooms retain distinct policies. | Audit each new game against the defaults. |
| 4 | Plan delivered | The [production plan](tool-inventory.md#reuse-the-production-tools) maps ControlBrain, AudioBrain and VideoBrain to operator tasks. | Pair two windows and acknowledge one cue. |
| 5 | Plan delivered | The [rehearsal plan](tool-inventory.md#a-small-production-test) specifies trials for Three.js, p5.js and NDI Webcam. | Switch camera sources without changing the mic. |

## Shared AI

| # | Status | Evidence | Next check |
| --- | --- | --- | --- |
| 6 | Delivered | A dedicated application credential supports [server-side discovery](../server/README.md#how-a-model-is-chosen). Chat login credentials stay separate. | Repeat discovery after credential rotation. |
| 7 | Delivered | [Browser pairing](../playtest/ai.js) and the [adapter](../server/gateway.mjs) restrict sessions, requests and fallback attempts. | Exercise expiry during a scene. |
| 8 | Delivered | The [task registry](../server/prompts.mjs) routes paired generation. Game code owns scoring, secrets, timing and media. | Interrupt generation during a private vote. |
| 9 | Delivered | The [prompt book](prompts.md), [data boundaries](../server/README.md#what-can-leave-the-browser) and [failure tests](../tests/gateway.test.mjs) document inputs and recovery. | Check a delayed answer after a scene change. |

## Lobby and navigation

| # | Status | Evidence | Next check |
| --- | --- | --- | --- |
| 10 | Delivered | The [project entry](../index.html) forwards to [Game Deck](../playtest/index.html) on GitHub Pages. | Open an older invitation in a fresh browser. |
| 11 | Delivered | The [catalog](../playtest/index.html) links directly to each game and all 12 studies. Witches Brew runs externally. | Return from each study using browser navigation. |
| 12 | Delivered | [Page generation](../scripts/entries.mjs) gives shared stages their own starting title and markup. | Watch the first frame on a slow connection. |
| 13 | Partial | [Game guides](../playtest/guide.js) condense first actions. Scripted scenes and case choices remain. | Watch new players start without coaching. |
| 14 | Delivered | [Ant Farm](../playtest/ant-farm.html) uses trail encounters, messages and [proximity audio](../sherlock-hums/earshot.mjs). | Listen through three simultaneous crossings. |
| 15 | Delivered | The [lobby](../playtest/index.html) offers gallery, table, group filters, shuffle, ratings and [live collection](../playtest/results.html). | Run a narrow-screen session with guests. |
| 16 | Delivered | The [lobby naming decision](../README.md) settled on Game Deck. | Check name recognition on a shared invite. |

## Feedback and evaluation

| # | Status | Evidence | Next check |
| --- | --- | --- | --- |
| 17 | Delivered | [Survey notes](../graphogram/games/feedback.js) accompany shared answers. The [aggregate brief](../graphogram/games/signals.js) excludes free text. | Round-trip an edited note through export and import. |
| 18 | Delivered | All 55 [settings panels](../playtest/settings.js) provide instructions, technology, suggested changes and results. | Navigate the four tabs using a keyboard. |
| 19 | Delivered | [Entry guides](../playtest/guide.js) identify devices, libraries and AI behavior. [Integration plans](tool-inventory.md) are separate. | Check each guide when a dependency changes. |
| 20 | Delivered | [Results](../graphogram/games/playtest.js) show sample sizes, replay intent, survey answers and build comparisons. | Compare an empty build with a rated build. |
| 21 | Delivered | The [field rubric](rubric.md) covers learning, access, fun, mechanics, accuracy, timing and media. | Run child and grandparent sessions with consent. |
| 22 | Plan delivered | The [comparison protocol](rubric.md) and [design brief](../graphogram/games/signals.js) support one change per test. People choose revisions. | Measure voluntary replay in matched groups. |

## New games and stage cues

| # | Status | Evidence | Next check |
| --- | --- | --- | --- |
| 23 | Delivered | [Semantic Systems](../playtest/semantic.html) combines video chat, typed lines, speech input and optional paired analysis. | Rejoin with only the camera enabled. |
| 24 | Delivered | [Scene controls](../playtest/semantic.js) translate a reading into color, sound and marks with Hold and Blackout. | Apply Blackout while analysis is pending. |
| 25 | Delivered | The optional [browser cue event](../playtest/semantic.js) carries stage data without transcript text. Physical output remains unconnected. | Test a virtual fixture and manual disarm. |
| 26 | Delivered | [Charades](../playtest/charades.html) supports custom prompts, solo rehearsal, private actor views, timed turns, guesses and scoring. | Inspect a guest screen at handoff. |
| 27 | Delivered | [Dunno](../playtest/trivia.js) adds optional host commentary to timed trivia. The [answer bank](../playtest/trivia-deck.js) determines correctness. | Finish five rounds with AI unavailable. |

## outta body

| # | Status | Evidence | Next check |
| --- | --- | --- | --- |
| 28 | Delivered | [Camera checks](checks.md) cover all 12 studies, continuity, permission denial and retry. | Repeat on physical devices after backgrounding. |
| 29 | Delivered | [Collage rendering](../sherlock-hums/lab/collage.js) adds photographic cutouts and paper layers alongside optical and print treatments. | Compare manual and tracked framing. |
| 30 | Delivered | [Study guides](../playtest/guide.js) give starting actions, outcomes and manual alternatives. | Complete each study one-handed on a phone. |

## Creation, rehearsal and release

| # | Status | Evidence | Next check |
| --- | --- | --- | --- |
| 31 | Plan delivered | The [creator workflow](tool-inventory.md#first-creator-prototype) describes versioned recipes, remixing, validation and draft sharing. | Play one remix in two browsers. |
| 32 | Plan delivered | The [production rehearsal](tool-inventory.md#a-small-production-test) covers writing, video, lighting, sound, recording and operator overrides. | Run one cue sequence with fixtures disconnected. |
| 33 | Delivered | A private searchable conversation snapshot includes the visible requests and replies, with a previous copy kept separately. The [public rehearsal guide](character-rehearsal.md) shares reusable techniques. | Refresh the private snapshot at the next release. |
| 34 | Partial | All 42 camera games passed the [simulated video check](../scripts/cameras.py), including all 12 studies. [Browser results](checks.md) document earlier checks. | Validate physical devices, real networks and human play. |
| 35 | Delivered | [Catalog and survey IDs](../graphogram/games/signals.js) preserve older ratings under Dunno and outta body. | Import an older response for each title. |

## Follow-up releases

| # | Status | Evidence | Next check |
| --- | --- | --- | --- |
| 36 | Delivered | [Cold Read](../playtest/cold-read.html) includes 15 credited, dated scripts with branching wordplay, slapstick and satire. | Retake each comedy fork. |
| 37 | Delivered | [Private routing preferences](../server/gateway.mjs) prioritize eligible chat routes and allow alternatives within existing permissions. | Compare the same role after a forced handoff. |
| 38 | Delivered | The [news studio](newsroom.md) offers two anchors, a reporter inset, camera cuts and optional hair. | Switch shots mid-line with three participants. |
| 39 | Delivered | [Green Screen](../playtest/green-screen.html) has 90 sets, 30 wearables, shared props and five seats. [Wigs](hair.md) also work in Cold Read. | Test wardrobe fit and prop handoff at capacity. |
| 40 | Delivered | [Game Brain and Game Deck](../README.md) distinguish engine and lobby while retaining established links. | Review exported names on the next release. |
| 41 | Delivered | [Graphogram](../graphogram/club.js) opens with Across above the circle and settings collapsed. | Rotate a phone during a call. |
| 42 | Partial | [Opt-in recording](recording.md) supports selected actions, public text and AI events. Screen capture requires separate permission and saves locally. | Measure timeline gaps during reconnects and long sessions. |
| 43 | Delivered | [Marionettes](../sherlock-hums/marionettes.js) starts silent with one puppet. A second hand and Mirror are optional. | Cross and hide hands under uneven light. |
| 44 | Partial | [Speech handling](../playtest/semantic-speech.mjs) supports interim words and restarts. [Feedback](../playtest/semantic.js) distinguishes local and paired readings. | Time real speech through the first visible cue. |
| 45 | Delivered | [Improv Studio](../sherlock-hums/lab/improv.js) separates the exercise, partner offer, reply and settings. | Switch exercises on a phone during a call. |

## Rooms, media and characters

| # | Status | Evidence | Next check |
| --- | --- | --- | --- |
| 46 | Delivered | The [shared input chooser](../playtest/devices.js) offers device names, a local level meter, camera preview and saved preferences across three engines. | Verify the physical Brio and test macOS, Safari and Android. |
| 47 | Delivered | [Graphogram](../graphogram/README.md) keeps active media through layout and routing changes, supports individual sending, hearing, group audio and timing cues. | Try a real four-way conversation with a late join. |
| 48 | Delivered | [The shared audio map](../graphogram/room.js) and [tests](../graphogram/tests/room-audio.test.mjs) cover seven spokes and all 28 pairs. Remote mic sharing remains opt-in. Bot seats demonstrate the routes. | Test packet loss with several speaking at once. |
| 49 | Delivered | Graphogram centers its title, keeps the Game Deck link left and aligns the two views beside one full-height panel. Phone controls remain below the circle. [Standalone](https://kggalvin.github.io/graphogram/) and [Game Deck](../playtest/graphogram.html) are deployed independently. | Compare both after future changes. |
| 50 | Delivered | [Sticky Fingers](../playtest/sticky-fingers.html) handles eight seats, two hands per seat and 40 strings. [Marionettes](../playtest/marionettes.html) has two-hand selection and a silent stage. | Compare simultaneous tracking with eight physical devices. |
| 51 | Delivered | [Camera cutouts](../sherlock-hums/lab/camera-masks.js) are shared across new rooms, Improv Studio, Mafia, outta body, Semantic Systems, Charades and Dunno. [Tests](../sherlock-hums/cameras.browser.py) exercise aspect ratio and fallback. | Measure mask failure in backlight and on narrow portrait cameras. |
| 52 | Partial | [Semantic Systems](../playtest/semantic-scene.mjs) uses evidence, intent and stage cues. Interim speech still relies on browser recognition. | Compare a continuous local speech engine with the browser, including end-of-phrase latency. |
| 53 | Delivered | [Character Lab](../playtest/character-lab.html) edits portable roles, motive, voice, humor, mystery and tactics. Takes support player and AI ratings separately. | Compare role recognition with players who did not write the card. |
| 54 | Delivered | [Graphogram memory](../graphogram/agent-memory.js) preserves selected exchanges by character and supports forgetting. [The shared memory module](../playtest/memory.js) supplies bounded context. | Check identity and correction boundaries over longer sessions. |
| 55 | Partial | [Acting directions](../server/performance.mjs), [freshness checks](../playtest/fresh.js) and live cue generation replace many fixed introductions. Cold Read retains scripts. | Test paraphrased repetition and role transfer across all games. A different opening on every device forever cannot be guaranteed. |
| 56 | Delivered | [Blind comparisons](agent-lab.md) include 280 character requests across five routes and three roles. [Handoff checks](cast-handoff.md) include seven routes. | Recruit players for blind comparisons. |
| 57 | Partial | [The dial comparison](lab-dials.md) records response times, direction following, missing replies and reviewed pairs. [The study runner](../scripts/lab-trial.mjs) also covers voice, continuity, status, correction and grounding. | Complete and examine the additional takes before changing defaults. |
| 58 | Delivered | Both Movement entries were removed in `046507c` after the scope changed. | Keep the old links out of the menu. |
| 59 | Blocked | The legacy local stack remains separate from Pages and the paired adapter. Shutdown requires a local administrator. | Verify stopped services without deleting persistent data. |
| 60 | Delivered | [24 new games](new-games.md) include eight social games, eight art games and eight sound and timing games. Each has a flat address, solo opponents or collaborators, optional video, gear, ratings and notes. | Measure first joint action, completion and voluntary replay. |

## Keep the next work in order

1. **Make a room hold up.** Measure time to join, first useful picture, usable two-way speech, recovery after a drop and who can hear whom. Test TURN on networks where direct connections fail. Verify mic consent and local recording boundaries after every reconnect.
2. **Decide which games earn another iteration.** Pair a new player with a familiar one and compare games with similar goals. Check the [field rubric](rubric.md) and the [new comparison sheet](new-games.md). Treat automated checks as engineering evidence. Get human reactions before ranking fun, humor or replay value.
3. **Develop roles through controlled comparisons.** Keep one set of approved role facts and one test for each game action. Change one instruction per run. Track correction, motive, consequence, time to first audible syllable and willingness to continue. Keep recordings and identity separate from character memory.
4. **Make one reusable production.** Use the [creator plan](tool-inventory.md#first-creator-prototype) to change cast and scene while retaining rules. Test one operator-approved cue in rehearsal. Broad fixture control, open-ended game publishing and a full opera production remain longer projects.
