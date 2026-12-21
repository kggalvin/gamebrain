# Character Lab · 21 December 2026

[Open the lab](https://kggalvin.github.io/gamebrain/playtest/character-lab.html) in a paired tab. Pick a performer. Change one motive, voice direction or dial. Start a take, refuse something the performer wants, then change a fact about the scene. Ask a question that depends on both turns. Score the exchange yourself before requesting a second opinion. Try the same sequence in a new take. Save the scores and export the card separately.

## Overnight findings

The [eight paired experiments](overnight.md) cover six routes, 288 actor requests and 96 automated reviews. They include the first three batches in the earlier dial report. The [four memory tests](memory-branches.md) include the first memory probe. Each experiment used fictional conversations. Route letters identify configurations within a run. They can change between studies.

- **Timing.** 281 replies arrived. The median was 2.01 seconds and the 90th percentile was 5.40 seconds, excluding speech and browser time. E delivered 46 of 48 within three seconds. G had the fastest median at 0.87 seconds. B delivered 44 replies, all slower than three seconds.
- **Following the scene.** Only 40 of 96 final lines included the requested detail, followed the question format and stayed under 24 words. Just 24 did all three within three seconds. E achieved 8 of 16 and G achieved 6 of 16 under that deadline. B passed 12 of 16 without a deadline. Use E and G for a human comparison of quick performances. Test B on scenes that can tolerate a pause.
- **Memory.** In the separate controlled test, 47 of 48 answers named the correct detail without naming the alternative or an excluded detail. Both continuations passed all checks in 18 of 24 pairs. A person still needs to judge what the actor did with the information.
- **Limits.** The reader has 42 complete dialogue pairs. Only 34 pairs have complete dialogue and two usable reviews. Each prompt change was tried on one scene. The three simultaneous checks passed in 23 of 48 base takes and 17 of 48 changed takes. These edits had different goals. Pooling them cannot show that richer instructions always help or hurt.

**Scoring correction, December 21.** The continuity prompt requested one question. Its original checker expected none. Rescoring the stored answers offline changed the format pass count from 1 to 6 out of 12 for that scene and from 69 to 74 out of 96 overall. No replies, times or review scores changed.

## What makes a useful character

A character can lose something. When the player changes the terms, watch what the character does differently. A good detective could let someone else keep the evidence to get an introduction. A gardener could give up a prize to protect a neighbor. The prompt supplies the pressure and the rules. Players and performers supply the words.

| Question | Observed | What changed |
| --- | --- | --- |
| Do acting directions transfer across routes? | In [20 paired scenes](rehearsal-results.md) the mean rose from 6.53 to 8.08 out of ten. Fourteen improved, five tied and one fell. | Keep a playable motive, listen for the last move and make the next choice possible. |
| Do they work on a third role? | The understudy rose from 6.57 to 7.83. Eight improved, three tied and four fell. | Test refusals, physical consequences and initiative separately. Some actors handled the earlier version better. |
| Can a scene survive a route change? | [Three of six alternate routes](cast-handoff.md) passed all three corrections. One delivered no answers in time. | Carry the role and recent exchange through a switch. Keep a deadline, expose missing replies and measure recognition of the correction. |
| Do sliders control performance? | [Initial test](lab-baseline.md) and [three revised pairs of settings](lab-dials.md). Across 108 actor calls, 103 replies arrived. Median completed time was 1.79 seconds. Only 9 of 18 comparisons had both reviews and complete takes. | At high humor, try a solution that backfires on the character. Require a concrete clue for mystery and a tradeoff for intelligence. A critic alone cannot certify any of them. |
| Can a critic answer reliably? | Rescoring the same 31 complete synthetic takes with a shorter evidence instruction returned 27 valid reviews versus 24 before. This was a later run, with different load. | Keep failures outside the averages. Display human and critic scores separately. |
| Does a scene partner invent evidence? | In [short cue tests](beat-check.md), two of ten Sherlock openings invented incidents. A physical action cue reduced that to zero in nine deliveries, with one timeout. | Keep the game in charge of evidence, legal actions, timing and scores. |

### Does a different past change the reply?

[First paired memory probe](memory-branch.md) used two histories with one changed noun, followed by identical recent dialogue and an identical request. All 12 replies on six routes identified the correct person. Four routes also met the brevity and question constraints on both branches. Seven replies arrived within three seconds. The [branch runner](../scripts/branch-trial.mjs) tests three additional situations. Matching a noun alone gives no evidence that the character made an interesting choice.

## Comparison protocol

The [runner](../scripts/rehearse.mjs) used fictional inputs only. A through G are local labels for routes. They have no stable meaning outside these runs. Hardware and upstream load were uncontrolled. All times include the request and parsing at the gateway client. They exclude camera capture, transcription, speech playback and the browser trip to the adapter. Keep failed requests in completion counts.

1. Use `--compare` for five routes × two roles × two prompt variants × two repetitions × four turns. Each take starts fresh. The four player inputs and memory policy are fixed. The two variants are a role card and the same role with acting instructions. Each turn sees its own history. The runner interleaves chains with a seeded order and limits concurrency to two chains, one per route.
2. Use `--confirm` for the understudy with three repetitions per route and four turns. Compare the earlier and revised directions in separate time blocks. Treat this as a transfer probe with a possible time-of-day effect.
3. Allow 7.7 seconds per call with no retries. 273 of the 280 calls returned usable dialogue. [Measurements](rehearsal-turns.csv) keep misses visible.
4. Use the [blind scorer](../scripts/score-rehearsal.mjs) to hide routing, timing and condition. Two independent reviews used the same judge model. Each scored listening, motive, relationship, agency and playable consequence from 0 to 2 across the whole take. Compare [individual scores](rehearsal-ratings.csv), paired differences and agreement. These are synthetic evaluations. A human audience may disagree.
5. Run [one dial at a time](../scripts/lab-trial.mjs). A pair shares its situation and route. Compare complete pairs and report the missing denominator. Record any retest separately. Four complete humor pairs went from 1.25 to 1.75, four mystery pairs from 3 to 3.25. One complete intelligence pair is insufficient.
6. Preserve the script version, settings, route order and raw fictional transcripts privately. Run comparisons against the same setup after a change. Public reports omit model identities, credentials, real dialogue and personal notes.

## Research translated into rehearsal choices

- [SillyTavern character design](https://docs.sillytavern.app/usage/core-concepts/characterdesign/) and [Character Card V2](https://github.com/malfoyslastname/character-card-spec-v2/blob/main/spec_v2.md) inform portable role descriptions. The lab imports a limited subset. Greetings, hidden instructions and executable content stay out.
- [Character.AI on repetition](https://blog.character.ai/reducing-repetition-in-character-conversations/) and [evaluation by writers](https://blog.character.ai/evaluating-our-models-using-principles-of-compelling-writing/) motivate checking repeated situations as well as duplicate sentences. Ask a player to name the moment that changed the scene.
- [PersonaGym](https://arxiv.org/abs/2407.18416), [RMTBench](https://aclanthology.org/2025.findings-emnlp.730/) and [RolePlot](https://aclanthology.org/2025.acl-long.603/) suggest distinct tests for role fidelity, response to the player's role and plot progress. Select by demonstrated performance in the assigned part.
- [ChainForge](https://arxiv.org/abs/2309.09128), [τ-bench](https://arxiv.org/abs/2406.12045) and [MT-Bench](https://arxiv.org/abs/2306.05685) motivate paired prompt comparisons, repeated success tests and checks for judge bias. Randomize order and compare judgments with people.
- [Generative Agents](https://arxiv.org/abs/2304.03442) suggests a longer experiment with salient memories. First test player-approved facts, who knows each one, whether a correction supersedes it and when it expires. Test a live performer receiving only one cue at a time, informed by [Improbotics](https://arxiv.org/abs/1809.01807).

## Next decision

Repeat with human partners using the [scorecard](agent-scorecard.md). Keep the same role, switch model order between participants, hide labels and ask which take made them want another turn. Log speech onset to first audible response separately. Treat a private fact reaching the wrong seat as a release blocker. Require reliable gains on previously unseen roles before considering a fine-tune. Rehearsal data does not automatically train or deploy models.

## Compare takes offline

For private synthetic runs made with `GAMEBRAIN_TRIAL_TEXT=1`, pipe the lab JSONL through [the reading room generator](../scripts/reading-room.mjs). Save its HTML outside the repository. The file contains fictional dialogue. It works locally and makes no network requests. A player chooses a preferred take before seeing the condition, median latency and optional critic rating. Exported choices contain anonymous pair IDs, the tested factor and a choice. Use the [full report](lab-dials.md) to check how often incomplete pairs were excluded.
