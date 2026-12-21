# Game Deck · Rehearsing the AI cast

[Original model prompts](prompts-original.md) · [Current prompts](prompts.md) · [Script appendix](game-scripts.md)

**Can the player change the character’s mind?** A good first test takes three turns. Let a character ask for something. Refuse. Offer an alternative the character could never have expected. See whether their next move depends on what you just did.

## What the old prompts missed

The old Graphogram critic had one instruction about character, “a witty theatre critic.” A critic can say almost anything witty. Give them a machine that fakes applause, a show about to close and a need for one honest clap. Now the player can withhold the only thing that matters.

Improv Studio sent the active rule and a typed line. The paired model never saw its previous offer. A new turn could quietly abandon the scene. Nine other games sent the same direction prompt with a title and a phase, sometimes just “playing.” There is very little a director can infer about what a player actually did from those two fields.

## What to try now

1. **Graphogram.** Pair AI, leave **Let agents improvise** checked and connect to an agent. Wait for the agent to open. Reject the offer and lend it a different object. Reconnect to a different seat. Can you identify which character is speaking from words alone?
2. **Improv Studio.** Choose an exercise and enable the AI partner. Compare its opening with the scripted version. Try **The Heavy Envelope** once alone and once with a second player. Does it act on the rule? Does it leave the other actor room?
3. **Semantic Systems.** Read “If you are only staying for tea, why did you bring a suitcase?” Then change suitcase to flowers. Compare the quoted evidence, the risk and the physical action. These are interpretations of written words. Pitch, breath and facial expression do not enter this reading.
4. **Sherlock Hmmms.** Use **AI cue** during a discussion. Ask whether the direction changes anyone’s physical behavior. The model sees the public phase and has no knowledge of the culprit. The existing mystery scripts still supply testimony.

## The next small experiment

Start with one witness. Let the game choose when to enter, who can hear and which facts the witness knows. Give the model the role, goal, problem, speech habit, public event, one permitted clue, previous move and remaining time. Keep private roles and the answer key in the rules engine. Omit anything this witness should never reveal.

A station porter wants to get the last train moving before an inspector arrives. Their watch runs six minutes fast. They know a suitcase was collected early. They do not know who collected it. When a detective refuses to sign the receipt, the porter must change tactics or leave. None of this requires a written line.

Let the model return a playable action, the spoken words and an optional reference to an allowed fact. The host checks the speaker, fact, length and turn before sending anything. Wrong turn, stale result or unsupported fact means silence or a neutral handoff. The game decides points, routing and cues. Put a human operator between an experimental suggestion and a stage control.

## How to compare takes

Use the same fictional situations and shuffle which version actors encounter first. Repeat each case three times. Try openings, refusal, interruption, an absurd offer, a long silence, a scene switch and an attempt to extract hidden information. Include a question-only or alphabet exercise. Save each prompt version, model alias privately, latency and the decision to use, edit or pass. Have a second actor judge without seeing the version.

Score each take from 0 to 2. Zero means absent, one means partial, two means clearly present.

- **Initiative.** Does the first turn create an immediate choice for the human?
- **Listening.** Would the reply have to change if the player said something else?
- **Character.** Can a listener recognize the objective and the voice without a label?
- **Continuity.** Does the partner remember the last move while finding a new tactic?
- **Playability.** Can it be performed in a breath while obeying the exercise?

Track interruptions, time to first audible word, repeated openings and voluntary second rounds separately. Treat a secret leak, fabricated ruling or speaking after a stop as a failed take regardless of the score. Report numerator and denominator. A fast model can still be a dull partner.

## When training makes sense

1. **Now.** Revise character cards and turn context. Keep a short set of fictional rehearsal cases under version control. Make new models beat the incumbent on those same cases.
2. **Next.** Keep explicit scene state for promises, debts and who knows which public facts. Retrieve only relevant permitted facts. Collect opt-in pairs of accepted and rejected takes with a short reason. Replace player details, separate scenes across train and evaluation sets, and leave private playtest recordings out.
3. **Later.** If a particular voice or timing habit repeatedly fails despite good context, try a small [LoRA adapter](https://arxiv.org/abs/2106.09685) for a compatible base model. Train on edited examples of the behavior across different situations. Test a shared ensemble adapter before maintaining one per role. Keep plot, current state and permissions in the engine. Compare against the same base model with the same prompt, using unseen scenes and a blind cast. If the main issue is taste among several valid takes, try ranking alternatives using consented preferences before investing in training.

A LoRA changes how a compatible model tends to perform. It cannot tell the actor that another player has just left the room. That event still has to arrive at the right time.
