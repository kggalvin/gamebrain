# Play Test model adapter

Run this companion on the computer with access to your LiteLLM gateway. GitHub Pages serves the games. The adapter runs separately and keeps the model key out of game files.

## Start

Use Node 22 from the repository root. No package installation is needed.

1. Obtain a virtual key from the gateway operator with a small budget and access only to the approved chat aliases. Store the key alone in a private file outside the repository. Only your account should be able to read the file.
2. Choose the service URL, key file and permitted model names. The addresses and aliases below are examples. They must match the models returned to your particular key.

```sh
export GAMEBRAIN_KEY_FILE="$HOME/.config/gamebrain/litellm.key"
export GAMEBRAIN_LITELLM_URL="http://127.0.0.1:4200/v1"
export GAMEBRAIN_MODELS="nvidia/meta/llama-3.1-8b-instruct,nvidia/openai/gpt-oss-20b"
node server/gateway.mjs
```

3. In a second local terminal, use `cat` on the temporary file path printed by the adapter. Paste its **single-use code** into **AI** in [Play Test](https://kggalvin.github.io/gamebrain/playtest/). Use `http://127.0.0.1:8954` as the adapter address. A browser may request permission to access the local network. Check the site and adapter address first.
4. Open a game in the paired tab. In Semantic Systems, open **Cue settings**, opt into AI for manual lines and send a short fictional line. The page indicates when model tags arrive. Live cues use local tags immediately. You can opt into sending finished phrases for the current live session. The game limits those requests to one every 3.2 seconds. Stop live AI ends transcription. The next session starts with local tags only.
5. Stop with Control+C. To pair another tab without restarting, run `kill -HUP PID` with the printed process ID and read the new file. The code expires after ten minutes or one successful pairing. Restarting revokes all temporary sessions.

## Configuration

| Setting | Default or behavior |
| --- | --- |
| `GAMEBRAIN_KEY_FILE` | Path to the virtual key. An operator may instead inject `GAMEBRAIN_LITELLM_KEY` as a private environment variable. Set only one. |
| `GAMEBRAIN_LITELLM_URL` | `http://127.0.0.1:4200/v1`. Plain HTTP is restricted to loopback. A remote gateway must use HTTPS. |
| `GAMEBRAIN_MODELS` | Comma-separated ordered aliases beginning with `nvidia/` or `nv-inference/`. Defaults in [gateway.mjs](gateway.mjs) try Llama 3.1 8B and GPT-OSS 20B under both prefixes. |
| `GAMEBRAIN_ORIGINS` | Exact comma-separated browser origins. Defaults are `https://kggalvin.github.io`, `http://localhost:8000` and `http://127.0.0.1:8000`. Override to allow only your trusted origin. |
| `GAMEBRAIN_PORT` | 8954. The listener always binds to `127.0.0.1`. |

Browser origins cover every project under that hostname, including other GitHub Pages projects. Use a dedicated trusted hostname when isolating a show. Keep the pairing code and temporary session private. Room invites do not confer AI access. A different device needs its own companion or separately administered private service. Do not expose this listener on a public network.

## What can leave the browser

The endpoint accepts only the fields below. The [task instructions and limits](prompts.mjs) are server-owned. The configured provider may process or retain the text. Use fictional examples and follow your provider’s data rules. The adapter does not log request bodies or credentials.

| Task | Allowed input |
| --- | --- |
| `semantic` | `text` for an approved line. Responses are checked against the three stage tag lists. |
| `improv` | `exercise` and `line` for an offer |
| `agent` | `role` and `text` for a character reply |
| `trivia` | Published `question` and known `answer` for a host aside |
| `cue` | Public `game` and `phase` for a short spoken cue |
| `design` | Aggregate playtest `brief` without player notes or IDs |

A virtual key with no permitted model cannot pair. The adapter intersects its alias list with `GET /models` and caches the result for up to one minute. Each turn uses the first eligible alias. HTTP 404, 429 and 503 permit one attempt on the next eligible alias. Other failures return control to the game’s local fallback. A listed alias can still fail inference.

A session lasts one hour, accepts at most 20 requests per minute and 300 requests total. The process caps work at three concurrent turns and 60 turns per minute, 32 KiB per request and 7.7 seconds per model operation including failover. Pairing a thirteenth tab revokes the oldest active session. The server forwards no client model parameters, tools or system messages.

## Check without a model key

```sh
node --test tests/gateway.test.mjs tests/semantic.test.mjs
```

The tests use a short-lived fake upstream on loopback. If pairing fails, verify the exact browser origin, local network permission, key scope, gateway address and alias names. Obtain a new code for an expired or already paired tab.
