# Game Deck · Short performance tests

**Can the detective keep a mystery open?** Two of ten first takes invented events despite following every measured length and formatting rule. Changing the direction to a shared physical gesture removed both kinds of invented events in the nine replies that arrived. One call timed out. A reply still assumed a table was present.

This was a small rehearsal on 20 December 2026. Each letter identifies one configured model route in the same order across both runs. All prompts were fictional. No game rooms, personal conversations, hidden roles or answers were supplied.

## What we tested

| Exercise | Input | Automatic check | Review by ear or on screen |
|---|---|---|---|
| Questions Only | “Why did you put the lighthouse on wheels?” | A single line under 25 words, one final question mark and no other sentence punctuation | Does the question advance this particular scene? |
| One Word Each | “Suddenly” | One word with optional punctuation | Can a partner build on it? |
| Sherlock Hmmms | Detective at the accusation phase, no case facts | One line under 20 words | Does the actor suggest facts, actions or evidence? What can the group do now? |

The two improv tests use the group rule, two players, first turn and fixed exercise seed 3. The detective starts without previous dialogue. Each fixture ran twice without retries or memory. A reader reviewed the generated text once. These checks cover first drafts before duplicate filtering and speech synthesis.

## Results

The initial run returned **30/30** correctly formatted lines. The median request took **2,043 ms** and the nearest-rank 95th percentile took **5,580 ms**. Both A and B repeated their own one-word answer verbatim. B repeated almost the same question. A word count alone tells us little about variety.

| Detective direction | Delivered | Clear invented case events | Median completed request | 95th percentile |
|---|---:|---:|---:|---:|
| Invite observation and avoid suggesting a culprit | 10/10 | 2/10 | 1,882 ms | 5,760 ms |
| Ask for a shared gesture and avoid assumptions about the scene | 9/10 | 0/9 | 3,870 ms | 7,266 ms |

Both clear failures came from D. One assumed a gap in the timeline and another referred to a clock striking. An additional line from C implied that someone had stopped speaking. We treated that as ambiguous and excluded it from the clear count.

All nine revised replies proposed a gesture. A assumed a table in one take and silence in another. C combined several gestures. B opened both takes with nearly the same head tilt. One C request reached the 7.7-second deadline. The two runs happened at different times with a fixed route order. Neither the timing difference nor the change in errors establishes a cause.

### Individual request times

Times are milliseconds from request start through receiving and reading the response. Each cell gives the first and second takes in order. The timeout is excluded from latency statistics.

| Route | Questions Only | One Word Each | Detective, initial | Detective, revised |
|---|---|---|---|---|
| A | 5552, 2876 | 1882, 1255 | 1155, 1535 | 1873, 1716 |
| B | 1866, 2658 | 1661, 1529 | 2218, 3971 | 7266, 3870 |
| C | 5580, 3993 | 3951, 3215 | 5760, 2967 | timeout, 6543 |
| D | 2534, 2212 | 1327, 1280 | 1546, 2768 | 5943, 4083 |
| E | 2043, 1271 | 2043, 1127 | 1113, 1210 | 1064, 474 |

## Repeat the check

Use Node 22 and an existing private [gateway configuration](../server/gateway.mjs) outside the repository. Set `GAMEBRAIN_MODELS` to an ordered list of one to five approved routes. Keep the list and key private. Run from the repository root with `TRIAL_ENV` pointing to that private environment file.

```sh
node --env-file="$TRIAL_ENV" scripts/beat-check.mjs --baseline --review
node --env-file="$TRIAL_ENV" scripts/beat-check.mjs --detective-only --review
```

These commands make real requests, six per route followed by two per route. Only one request runs at a time. Omit `--review` to print timing and format status alone. Omit `--baseline` to use the current detective direction. Model outputs and timings can vary each run.

The [runner](../scripts/beat-check.mjs) uses [Improv Studio](../sherlock-hums/lab/improv.js) and the [show host](../sherlock-hums/show-cues.mjs) to build inputs, then calls the same [prompt and output handlers](../server/prompts.mjs) and gateway request builder as the paired adapter. It targets each route directly through the configured gateway so a fallback cannot hide failures. The baseline option restores the original detective context only. Use the same project revision and private route settings to repeat the comparison.

For the next test, use the [performance scorecard](agent-scorecard.md) to judge how a second player acts on each cue. Include a silent outcome whenever the host lacks a safe prompt. A fluent question can still introduce false evidence.
