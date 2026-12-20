# Game Deck field guide

**Can someone join, make one move, see its effect on another person and want another turn?** Run a ten-minute session. Keep three kinds of evidence separate.

## 1. Watch a first round

- Note the game, build, mode, devices, browsers, network, number of people and AI seats. Define one meaningful move and its expected result before starting.
- Invite first-time players. Include a phone user, an older beginner and, for age-appropriate games, a child with their guardian present. Get consent, offer a way to stop and keep the room private. Skip recording and identifying details.
- Start at the lobby. Give no demonstration. Time entry and first successful move separately. If someone stalls, ask what they expected, offer one hint and count it.
- Play two rounds, changing roles. Leave a pause to see who voluntarily starts another. Ask each person privately which moment they would repeat and what they would cut.

**Manual scorecard** — Score each applicable row from 1 to 5. Use 2 or 4 for intermediate cases. Mark untested items as unknown and irrelevant ones as N/A. Keep the underlying observations.

| Check | 1 | 3 | 5 | Record by hand |
|---|---|---|---|---|
| Entry and clarity | Cannot start | Needs a hint | Joins and acts unaided | Seconds to join, seconds to act, hints |
| Learning curve | Still lost in round two | Copies a move | Can teach the next player | First attempt and teach-back for each beginner |
| Mobile and access | Essential control unreachable | Needs zoom or rotation | Plays and exits comfortably | Missed taps, keyboard or caption obstruction, portrait and landscape |
| Fun | Asks to stop | Finishes when prompted | Initiates a repeat | Voluntary repeats / opportunities, favorite moment |
| Mechanics | Stuck or conflicting outcomes | Facilitator resolves disputes | Everyone can change the result and explain why | Turns per person, idle time, contested outcomes |
| Accuracy | Often wrong | Occasional misses | Reliable across roles | Try ten known actions and ten non-actions. Count misses and false triggers separately |
| Timing | Misses the turn | Noticeable lag, recoverable | Partners keep a beat | Tap ten beats together. Count late or lost cues on each screen |
| Voice | Cannot follow | Needs repetition | Clear at normal volume | Repeat five short phrases in each direction. Count misheard words, echo and dropouts |
| Picture | Action invisible | Occasional lost gesture | Motion readable throughout | Count freezes and lost crops during a minute of movement |

For creative AI cues, ask whether the performer could **use** the cue. Count usable suggestions and unexpected delays. A tone tag is a staging suggestion, never evidence about someone's feelings.

## 2. Collect player feedback

Choose **Rate**. Only the overall 1–5 stars are required. Invite players to answer **Play again?** (Yes, Maybe, No), choose mechanics to keep and leave **Thoughts & improvements** (400 characters). The optional **Short survey** adds group size (Just me, Two, Three or more), friction such as *Unclear rules* or *Too slow*, and requests such as *More teamwork*.

Open the game's **Results** tab for ratings saved here, imported or received as host. A local save stays in that browser until shared. Show counts with each question's denominator. Skips stay missing and multiple selections can overlap. Compare stated replay intent with observed repeats.

## 3. Check the build and change one thing

Run `node --test tests/*.test.mjs` from the repository root. Log the build, command and actual failures separately. Automated checks cover cases such as private prompts, late answers, stage cue changes and gateway behavior against a simulated provider. Real devices, speech clarity, shared rhythm and enjoyment need the session above.

Fix privacy failures, broken joins and stalled rounds first. Then pick one repeated snag. For example, if players miss the first turn, try a single practice move. Compare both builds with similar first-time groups, alternating which build gets tested first. Look for fewer hints without fewer voluntary repeats. Keep, revise or revert. Small groups suggest what to test next.

For a future game brief, carry forward the mechanic players kept, the observed obstacle, one proposed change and a measurable prediction. Share aggregate counts only. Keep private notes and player media out of model prompts.
