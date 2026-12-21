# Game Brain model adapter

Run this companion on the computer with access to your LiteLLM gateway. GitHub Pages serves the games. The adapter runs separately and keeps the model key out of game files.

## Start

Use Node 22 from the repository root. No package installation is needed.

1. Obtain a virtual key from the gateway operator. Game Brain can use any chat model available to that key. Set provider access and spending limits in LiteLLM. Store the key alone in a private file outside the repository. Only your account should be able to read the file.
2. Set the service URL and key file. Leave `GAMEBRAIN_MODELS` unset to use the gateway’s order.

```sh
export GAMEBRAIN_KEY_FILE="$HOME/.config/gamebrain/litellm.key"
export GAMEBRAIN_LITELLM_URL="http://127.0.0.1:4200/v1"
node server/gateway.mjs
```

3. In a second local terminal, use `cat` on the temporary file path printed by the adapter. Paste its **single-use code** into **AI** in [Game Deck](https://kggalvin.github.io/gamebrain/playtest/). Use `http://127.0.0.1:8954` as the adapter address. A browser may request permission to access the local network. Check the site and adapter address first.
4. Open a game in the paired tab. In Semantic Systems, open **Cue settings**, opt into AI for manual lines and send a short fictional line. The page indicates when model tags arrive. Live cues use local tags immediately. You can opt into sending finished phrases for the current live session. The game limits those requests to one every 3.2 seconds. Stop live AI ends transcription. The next session starts with local tags only.
5. Stop with Control+C. To pair another tab without restarting, run `kill -HUP PID` with the printed process ID and read the new file. The code expires after ten minutes or one successful pairing. Restarting revokes all temporary sessions.

## Configuration

| Setting | Default or behavior |
| --- | --- |
| `GAMEBRAIN_KEY_FILE` | Path to the virtual key. An operator may instead inject `GAMEBRAIN_LITELLM_KEY` as a private environment variable. Set only one. |
| `GAMEBRAIN_LITELLM_URL` | `http://127.0.0.1:4200/v1`. Plain HTTP is restricted to loopback. A remote gateway must use HTTPS. |
| `GAMEBRAIN_MODELS` | Optional comma-separated preferences, such as `stage-local,provider/chat-model`. Use exact aliases. An alias can have any provider prefix or none. Other chat models remain available for fallback. |
| `GAMEBRAIN_LAB_MODELS` | Optional ordered preferences for Quick in Character Lab and Graphogram. The general order applies when unset. |
| `GAMEBRAIN_DELIBERATE_MODELS` | Optional comma-separated preferences for **Deliberate** replies. **Balanced** in Graphogram uses the normal order. All three preferences keep the same timeout and memory policy. |
| `GAMEBRAIN_SEMANTIC_MODELS` | Optional comma-separated aliases to prefer just for Semantic Systems. Other tasks retain the usual order. |
| `GAMEBRAIN_DEFAULT_SAMPLING_MODELS` | Aliases that reject temperature. Omit the parameter and reserve 320 extra output tokens for reasoning. |
| `GAMEBRAIN_LOW_EFFORT_MODELS` | Aliases tested with low reasoning effort and `max_completion_tokens`. Uses the same extra allowance. |
| `GAMEBRAIN_FAST_MODELS` | Optional comma-separated aliases tested with `chat_template_kwargs.enable_thinking=false`. The adapter omits this provider option on all other routes. |
| `GAMEBRAIN_ORIGINS` | Exact comma-separated browser origins. Defaults are `https://kggalvin.github.io`, `http://localhost:8000` and `http://127.0.0.1:8000`. Override to allow only your trusted origin. |
| `GAMEBRAIN_PORT` | 8954. The listener always binds to `127.0.0.1`. |

Browser origins cover every project under that hostname, including other GitHub Pages projects. Use a dedicated trusted hostname when isolating a show. Keep the pairing code and temporary session private. Room invites do not confer AI access. A different device needs its own companion or separately administered private service. Do not expose this listener on a public network.

## How a model is chosen

The adapter reads the [LiteLLM model list](https://docs.litellm.ai/api-reference) with the server key and caches it for up to one minute. It checks [supported endpoints and model mode](https://docs.litellm.ai/docs/proxy/model_cost_map_fields) when present. Some gateways return only model names. In that case, the adapter skips wildcard routes and recognizable names for other tasks, such as embeddings and speech. Pairing requires at least one candidate. A model can still reject a chat request.

The adapter tries available aliases listed in `GAMEBRAIN_MODELS` first, in the configured order, then the remaining chat candidates in gateway order. The adapter sends the browser a model count on pairing and only the generated text on a successful turn. Model aliases stay on the server.

Each turn allows one retry on the next candidate after a 404, 429, 503 or explicit model or endpoint rejection. A character response explicitly stopped for length with zero visible text also qualifies. Both attempts share a deadline. The adapter skips failed aliases until the next discovery. If the list is exhausted it refreshes on the next turn. Timeouts, malformed generations and other errors return control to the game’s local fallback.

**Provider choice affects privacy and cost.** A fallback can send the same input to a different provider. To keep a deployment local, use a key whose gateway permissions allow only local models. Changing the preference order does not change the key's permissions or budget.

## What can leave the browser

The endpoint accepts only the fields below. The [task instructions and limits](prompts.mjs) are server-owned. The configured provider may process or retain the text. Use fictional examples and follow your provider’s data rules. The adapter does not log request bodies or credentials.

| Task | Allowed input |
| --- | --- |
| `semantic` | `text` for an approved line. Three stage tags are validated. Private rehearsal notes require a supporting phrase copied from the line. Semantic requests have 14 seconds and a 320-token budget. |
| `improv` | `exercise` with rule, focus, constraints, turn and optional previous offer. `line` may be blank. Optional `memory` contains turns from the same exercise. |
| `review` | Player-requested review of a fictional take. Sends `motive`, `voice` and up to 2,400 characters of recent turns. Returns three scores and one observation. No route, slider positions or player scores. |
| `character` | `seat` selects a server card, `moment` is opening, gesture or reply, `text` is the current line and `previous` is the last paired line from this connection. Both lines are empty for an opening. Optional `context` gives public spatial details and interaction intent. Optional `memory` includes opted-in exchanges. A silent gesture needs context and an empty line. Graphogram passes `talk` as three levels from 1 to 3, with length, speed and topic range separated by colons. The server chooses casual conversation instructions and a generation budget. This option excludes `pace` and `kit`. The only legacy `pace` value is `deliberate`. The adapter removes it before inference. The lab also accepts a bounded `kit` with motive, voice and three dial levels. It uses the authored text as scene data and the levels to select fixed directions. Lab turns include short conversation memory for the current take. |
| `agent` | `role` and `text` for older clients |
| `trivia` | Published `question` and known `answer`, optional public `context` and prior generated aside as `memory` |
| `cue` | Public `game`, `phase` and optional `context` for acting or direction. Optional `memory` carries up to two generated cast lines. |
| `design` | Aggregate playtest `brief` without player notes or IDs |

A session lasts one hour, accepts at most 20 requests per minute and 300 requests total. The process caps work at three concurrent turns and 60 turns per minute, 32 KiB per request and 7.7 seconds per model operation including failover. Pairing a thirteenth tab revokes the oldest active session. The server forwards no client model parameters, tools or system messages.

## Check without a model key

```sh
node --test tests/gateway.test.mjs tests/semantic.test.mjs
```

The tests use a short-lived fake upstream on loopback. If pairing fails, verify the exact browser origin, local network permission, key scope, gateway address and alias names. Obtain a new code for an expired or already paired tab.

Game Deck can request an opening when a paired tab enters an agent conversation, a show phase or a built-in improv exercise. It requires separate approval for custom improv material. Cold Read keeps authored dialogue. Unpaired game rules still work and supported local partners can generate responses.

**Memory** is limited to four selected exchanges and a 2,400-character input. It is off by default for player lines. Graphogram saves opted-in solo turns as text in local browser storage per portrait. Shared visits keep separate in-memory records by partner. Improv retains the current scene in memory until a change of exercise, participants or mode. Forget removes the local record. This cannot undo a request already processed by a provider. The duplicate check stores digests of up to 256 generated lines per scope. Blocking site storage limits repeat protection to the current visit.

**Rehearsals** in `scripts/rehearse.mjs`, `scripts/audition.mjs` and `scripts/beat-check.mjs` send synthetic cases to a private operator-defined shortlist. Running them uses provider quota. They bypass discovery and failover so each response can be attributed to the tested route. They never accept arbitrary player prompts. Keep route aliases, raw results and keys outside this repository.

## Optional voices in Graphogram and Character Lab

Graphogram uses the same paired voice catalog and speech endpoint as Character Lab. The player chooses a voice each visit, or assigns ElevenLabs voices to portraits in catalog order. Only generated agent replies are sent to the speech provider. Microphone recognition stays on the device. If synthesis fails or exceeds 4.5 seconds, playback falls back locally.

### Character Lab

Browser voices and browser dictation work independently of the adapter where supported. Browser services may process speech remotely. A paired server can offer a private voice list, short synthesized replies, live transcription and two-second sound cues. Speech starts off and dictation defaults to editing before sending.

Install dependencies with `npm ci`. Load `ELEVENLABS_API_KEY` into the server process from a private environment file outside the repository. Set `GAMEBRAIN_VOICE_CONFIG` to a new, absolute, private JSON path. To choose built-in voices, set `GAMEBRAIN_SPEECH_MODEL` and `GAMEBRAIN_SCRIBE_MODEL` to the provider's appropriate speech and live transcription aliases in the private shell and run `node server/voice-catalog.mjs`. It uses the SDK to find stock voices and creates the catalog without credentials. Load the same private environment and catalog path when starting the adapter. Node supports `node --env-file=/private/path/to/.env server/gateway.mjs`. An adapter with a direct voice configuration and no chat key can pair for voice only. In that mode the dialogue stays on device.

A catalog contains `voices`, `fromEnvironment`, `effects` and `scribe`. Each voice has an opaque short `id`, display `label`, provider voice ID `voice`, speech route alias `model` and a `route` of `direct` or `gateway`. The gateway option posts to the configured speech endpoint with the server chat credential. Verify actual synthesis permission before enabling a route. No error triggers a second paid provider. Browser fallback prefers an installed voice.

Authenticated POST requests use the existing tab pairing. The browser can select only a catalog entry. The server limits a session to 80 short lines, 8 effects and 40 transcription tickets. It sends a maximum of 240 characters per audio request. The live microphone streams to ElevenLabs using a single-use ticket. A pause, cancellation or the 30-second local limit ends capture. The browser shows partial and final timings. Generated audio stays in memory until discarded or downloaded by the player. The provider's own retention and pricing terms apply.

See [speech](https://elevenlabs.io/docs/api-reference/text-to-speech/convert), [single-use tickets](https://elevenlabs.io/docs/api-reference/tokens/create) and [sound effects](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert).
