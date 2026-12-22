# Game Deck

Game Brain is the shared engine for rooms, media, AI interactions and playtests. Game Deck is its lobby.
Choose **Devices** to test a microphone or camera and save the inputs in this browser. If a name is missing, run the corresponding test and allow access. Each game uses the saved device the next time you enable it. A missing device leaves that input off until you choose another or restore Browser default.

[Game Deck](https://kggalvin.github.io/gamebrain/playtest/) has 46 games. Open **outta body** to try another 12 camera experiments. Use a gear for instructions, the technology behind a game, ideas for a next test and results.

- [27 new games](https://kggalvin.github.io/gamebrain/playtest/?collection=new) test social deduction, asymmetric roles, collective drawing, rhythm and live sound. Try the [playtest notes](docs/new-games.md).
- [Character Lab](https://kggalvin.github.io/gamebrain/playtest/character-lab.html) lets you write a role, try different tactics, compare ratings and latency, and take the character with you. See the [experiment log](docs/agent-lab.md).
- [Chat with a character](https://kggalvin.github.io/gamebrain/playtest/graphogram.html?solo&actor=2) in Graphogram. Select one of eight roles. Pair AI in Game Deck first for generated openings. Select **Remember this exchange** for continuity. **Forget** clears the saved turns.
- [Green Screen](https://kggalvin.github.io/gamebrain/playtest/green-screen.html) puts one to five people on the same stage. Search 90 sets, try 30 accessories, swap places and pass a prop. See [locations](docs/green-places.md), [panoramas](docs/poly-sets.md), [museum scenery](docs/art-sets.md) and [wig designs](docs/hair.md) and [photographed costumes](playtest/green-wear-photos/README.md).
- [Cold Read](https://kggalvin.github.io/gamebrain/playtest/cold-read.html?scene=news) has 15 scripts. In Live from My House, the director can move a cast member into the inset with **Shot**. Use **Hair** for wigs. The desk starts with your own clothes and hair.
- [Improv Studio](https://kggalvin.github.io/gamebrain/playtest/improv.html) offers 48 exercises. Respond aloud or in movement, then choose **Next cue**. You can also type a reply and send it.
- [Sticky Fingers](https://kggalvin.github.io/gamebrain/playtest/sticky-fingers.html) opens as a duet with a mirror or partner. Invite up to eight players with two hands each.
- [Marionettes](https://kggalvin.github.io/gamebrain/playtest/marionettes.html) starts silent with one puppet. Select **2 hands** and show both palms to control two puppets with one camera. **Mirror** adds a stand-in.
- [Dunno](https://kggalvin.github.io/gamebrain/playtest/dunno.html) plays five questions with Alec Tribeck from Neptune.
- [Charades](https://kggalvin.github.io/gamebrain/playtest/charades.html) accepts your own list of prompts.
- [Semantic Systems](https://kggalvin.github.io/gamebrain/playtest/semantic.html) turns lines into color, sound and cues. Select **Speak** then **Live cues** for interim captions and local clues. The room sees only finished phrases and tags. A paired reading offers private notes on subtext, stakes and a playable choice. Browser recognition may rely on a speech service.
- [outta body](https://kggalvin.github.io/gamebrain/playtest/outta-body.html) keeps your camera live when you change exercises within the room. You can also use the manual controls.
- [Singy Songy](https://kggalvin.github.io/gamebrain/playtest/singy-songy.html) lets up to six players add samples, effects and loops. Choose **Loop Parade** to repeat a pattern and pass it on. See [audio and room notes](playtest/loop-parade/README.md).
- [Ant Farm](https://kggalvin.github.io/gamebrain/playtest/ant-farm.html) lets you hear people as they pass.

## Test with people

Open [Results](https://kggalvin.github.io/gamebrain/playtest/results.html), start a playtest and leave that tab open. Share its link with testers. Each game has its own room invitation. Choose **Rate** to save a rating or send it to the host. Return to the lobby to rate Witches Brew, which runs on Morphazoid.

### Optional event timeline

In **Results**, check **Offer event recording** before starting the playtest. Open the invitation in another tab to participate yourself. Each tester can choose **Share events** for clicks, control changes and AI activity. **Include supported gameplay text and AI replies** also shares submitted Improv Studio offers, Semantic Systems lines, Charades guesses and selected AI responses. Leave it off to share actions alone. Never enter private information during a recording.

A random player ID follows the tester between games in that tab for up to six hours. Use the playtest control on a game to stop sharing or leave. The host can stop the session for everyone. Only live events are sent, so navigation, a dropped connection or rapid actions can cause gaps. Witches Brew runs outside Game Deck.

The host’s browser keeps each timeline separately from ratings. Times indicate receipt on that device. Filter by player, download the matching events as JSON or stop the playtest and delete a whole session. The list displays the most recent 200 events and the download includes up to 3,000 per session, subject to storage space. Deleting a session cannot recall copies. The AI design brief excludes timelines.

**Record tab** uses a separate browser permission. Ask everyone first. Choose the game tab and avoid showing other windows, invitations or private data. Tab audio is optional where available. Stop and save the video on the recording device before changing pages. The timeline can show start and stop times. It never receives the video.

### Survey privacy

Answers are stored per browser. You can also exchange answer files. Free text travels with shared answers. The aggregate design brief excludes notes, identities and media. It goes to a model only when a paired tester chooses to send it. A game can be played without configuring any model. The paired server can use any chat model available to its key. Playtest timelines label these calls `gateway`.

- [Rubric and observation sheet](docs/rubric.md)
- [How to record a tab](docs/recording.md)
- [Shared tools, creator workflow and theater integrations](docs/tool-inventory.md)
- [AI performance scorecard](docs/agent-scorecard.md) for testing listening, continuity, character and playable choices.
- [Character Lab experiments](docs/agent-lab.md) with blind scores, delivery times, handoffs and limits.
- [Release ledger](docs/workstreams.md) for the status, evidence and next check for each workstream.
- [All model prompts](docs/prompts.md), [original edition](docs/prompts-original.md), [historical scripts with spoilers](docs/game-scripts.md) and [character rehearsal plan](docs/character-rehearsal.md). Run `node scripts/prompts.mjs` to refresh the current prompts.
- [Optional LiteLLM companion](server/README.md) and [prompt definitions](server/prompts.mjs)

## Develop

Use Node 22 and serve the repository root. No build or installation is needed to play.

```sh
npm test
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit http://127.0.0.1:8000/playtest/. The games share runtime code under `graphogram/` and `sherlock-hums/`. The public entries all live directly in `playtest/`. Edit the source templates for the older games, then run `npm run entries` to refresh their standalone pages. Green Screen, Charades, Dunno and Semantic Systems have their own HTML files in `playtest/`.

Serve camera pages from localhost or HTTPS. Direct browser connections can fail on restrictive networks. Keep room codes private, check who has joined, and turn off media before leaving a device unattended. The server companion runs separately. Keep all credentials, playtest answer files and private conversation archives outside the published repository.

GitHub Pages serves the root of `main`. Keep `.nojekyll` and the bundled media, software and font credits.

For the optional camera smoke test, use Python 3.9+, Playwright for Python and Chrome. Run `python3 scripts/cameras.py http://127.0.0.1:8000/playtest/` against a running site. This verifies that fake-camera frames reach each game and the same track survives all twelve outta body experiments. A real face, microphone, tracking accuracy, phone performance and fun require separate playtests.
