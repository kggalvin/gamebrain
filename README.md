# gamebrain · Play Test

[Play Test](https://kggalvin.github.io/gamebrain/playtest/) has 18 games. Open **outta body** to try another 12 camera experiments. Use a gear for instructions, the technology behind a game, ideas for a next test and results.

- [Dunno](https://kggalvin.github.io/gamebrain/playtest/dunno.html) plays five questions with Alec Tribeck from Neptune.
- [Charades](https://kggalvin.github.io/gamebrain/playtest/charades.html) accepts your own list of prompts.
- [Semantic Systems](https://kggalvin.github.io/gamebrain/playtest/semantic.html) turns lines into color, sound and cues.
- [outta body](https://kggalvin.github.io/gamebrain/playtest/outta-body.html) keeps your camera live when you change exercises within the room. You can also use the manual controls.
- [Ant Farm](https://kggalvin.github.io/gamebrain/playtest/ant-farm.html) lets you hear people as they pass.

## Test with people

Open [Results](https://kggalvin.github.io/gamebrain/playtest/results.html), start a playtest and leave that tab open. Share its link with testers. Each game has its own room invitation. Choose **Rate** to save a rating or send it to the host. Return to the lobby to rate Witches Brew, which runs on Morphazoid.

Answers are stored per browser. You can also exchange answer files. Free text travels with shared answers. The aggregate design brief excludes notes, identities and media. It goes to a model only when a paired tester chooses to send it. A game can be played without configuring any model. The paired server prefers NVIDIA by default and can use any chat model the key can access, including other providers.

- [Rubric and observation sheet](docs/rubric.md)
- [Shared tools, creator workflow and theater integrations](docs/tool-inventory.md)
- [Optional LiteLLM companion](server/README.md) and [prompt definitions](server/prompts.mjs)

## Develop

Use Node 22 and serve the repository root. No build or installation is needed to play.

```sh
npm test
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit http://127.0.0.1:8000/playtest/. The games share runtime code under `graphogram/` and `sherlock-hums/`. The public entries all live directly in `playtest/`. Edit the source templates for the older games, then run `npm run entries` to refresh their standalone pages. The three new games have their own HTML files in `playtest/`.

Serve camera pages from localhost or HTTPS. Direct browser connections can fail on restrictive networks. Keep room codes private, check who has joined, and turn off media before leaving a device unattended. The server companion runs separately. Keep all credentials, playtest answer files and private conversation archives outside the published repository.

GitHub Pages serves the root of `main`. Keep `.nojekyll` and the bundled media, software and font credits.

For the optional camera smoke test, use Python 3.9+, Playwright for Python and Chrome. Run `python3 scripts/cameras.py http://127.0.0.1:8000/playtest/` against a running site. This verifies that fake-camera frames reach each game and the same track survives all twelve outta body experiments. A real face, microphone, tracking accuracy, phone performance and fun require separate playtests.
