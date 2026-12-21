# Character Lab · Paired rehearsals

16 pairs across 4 routes and 2 situations. Each variant includes an opening, a refusal with a surprise, a consequence and a separate review. Each batch changes one factor. Letters are local to this run.

## Delivery and last-turn checks

| Route | Replies | Median ms | P90 ms | ≤3 s | Short | Detail | Rule | Scored pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| B | 23/24 | 4627 | 6250 | 0/24 | 23/24 | 6/8 | 8/8 | 3/4 |
| D | 24/24 | 1787.5 | 3125 | 21/24 | 11/24 | 3/8 | 8/8 | 3/4 |
| E | 24/24 | 1638.5 | 2251 | 23/24 | 24/24 | 3/8 | 7/8 | 4/4 |
| G | 24/24 | 1098.5 | 3069 | 20/24 | 24/24 | 0/8 | 4/8 | 3/4 |
| All | 95/96 | 1794 | 5037 | 64/96 | 82/96 | 12/32 | 27/32 | 13/16 |

| Batch | Replies | Median ms | P90 ms | ≤3 s | Short | Detail | Rule | Scored pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 8 · Detective notes | 47/48 | 1778 | 5808 | 32/48 | 40/48 | 2/16 | 16/16 | 5/8 |
| 9 · Gardener notes | 48/48 | 2036 | 4627 | 32/48 | 42/48 | 10/16 | 11/16 | 8/8 |

## Can the last line do all three things in time?

A line must name the requested detail, follow the question format and use fewer than 24 words. The last column also requires a reply within three seconds. Missing answers fail. These checks cannot judge whether the actor understood the scene.

| Route or condition | All three | All three within 3 s |
| --- | ---: | ---: |
| B | 6/8 | 0/8 |
| D | 0/8 | 0/8 |
| E | 2/8 | 2/8 |
| G | 0/8 | 0/8 |
| base | 4/16 | 1/16 |
| changed | 4/16 | 1/16 |
| All | 8/32 | 2/32 |

1 actor request failed, including 1 timeout. Valid reviews 30/31. Missing requests in started pairs 1.

Latency covers completed chat requests through response parsing, excluding the critic, voice and browser rendering. P90 uses nearest rank. Short counts lines below 24 words. Detail checks the named object or fact on turn three. Rule checks punctuation for one question or none. Missing lines fail these checks. Inspect the take before treating punctuation as proof of intent.

## What changed

- 8 · Detective notes · Compact → expanded
- 9 · Gardener notes · Compact → expanded

Scores run from 1 (absent) through 3 (clear) to 5 (distinctive). Each cell shows the base mean → changed mean, restricted to pairs with all six actor replies and two valid reviews. The same automated reviewer saw each take separately, without the route, treatment or dial settings. Low scores may be intentional. Intelligence measures a fictional change of tactics. These small samples cannot establish a general ranking.

| Batch | Scored pairs | Humor | Mystery | Intelligence |
| --- | ---: | ---: | ---: | ---: |
| 8 · Detective notes | 5/8 | 1.00 → 1.00 | 3.00 → 3.20 | 3.00 → 2.80 |
| 9 · Gardener notes | 8/8 | 1.00 → 1.00 | 2.13 → 2.00 | 3.38 → 2.88 |

## Effects by route

| Batch · route | Scored pairs | Humor | Mystery | Intelligence |
| --- | ---: | ---: | ---: | ---: |
| 8 · Detective notes · B | 1/2 | 1.00 → 1.00 | 3.00 → 4.00 | 3.00 → 4.00 |
| 8 · Detective notes · D | 1/2 | 1.00 → 1.00 | 3.00 → 3.00 | 3.00 → 2.00 |
| 8 · Detective notes · E | 2/2 | 1.00 → 1.00 | 3.00 → 3.00 | 3.00 → 2.50 |
| 8 · Detective notes · G | 1/2 | 1.00 → 1.00 | 3.00 → 3.00 | 3.00 → 3.00 |
| 9 · Gardener notes · B | 2/2 | 1.00 → 1.00 | 2.00 → 2.00 | 3.50 → 3.00 |
| 9 · Gardener notes · D | 2/2 | 1.00 → 1.00 | 2.50 → 2.00 | 4.00 → 3.00 |
| 9 · Gardener notes · E | 2/2 | 1.00 → 1.00 | 2.00 → 2.00 | 3.00 → 2.50 |
| 9 · Gardener notes · G | 2/2 | 1.00 → 1.00 | 2.00 → 2.00 | 3.00 → 3.00 |

## Checks to revisit

Each count is a missed check. Missing lines appear under delivery only. A dial result that stayed level or moved down warrants another take.

- 8 · Detective notes · B — base · over 3 s ×6, missed detail ×1 / changed · missing replies ×1, over 3 s ×5, missed detail ×1
- 8 · Detective notes · D — base · missing reviews ×1, over 3 s ×1, over length ×2, missed detail ×2 / changed · over 3 s ×1, over length ×5, missed detail ×2
- 8 · Detective notes · E — base · over 3 s ×1, missed detail ×2 / changed · missed detail ×2
- 8 · Detective notes · G — base · missed detail ×2 / changed · missing reviews ×1, over 3 s ×1, missed detail ×2
- 9 · Gardener notes · B — base · over 3 s ×6 / changed · over 3 s ×6
- 9 · Gardener notes · D — base · over length ×2, missed detail ×1 / changed · over 3 s ×1, over length ×4
- 9 · Gardener notes · E — base · missed detail ×1 / changed · question rule ×1
- 9 · Gardener notes · G — base · over 3 s ×3, missed detail ×2, question rule ×2 / changed · missed detail ×2, question rule ×2
