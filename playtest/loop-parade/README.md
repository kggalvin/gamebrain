# Singy Songy

Open [Singy Songy](../singy-songy.html) via HTTPS or localhost. Try **Agent +**, turn on your mic and hum three notes. Leave a pause for a reply. Use headphones when monitoring. You can also play solo without a microphone or AI account.

## Voices

Each tab can add up to four wordless singers. They use local Web Audio synthesis with moving vocal resonances, breath and individual effects. A small Markov model learns from the timing and sequence of pad hits in the room. The singers estimate pitch from your own live mic, leave space for your phrase to finish and answer its shape in their vocal range. Your browser does this without transcription, a language model or a speech provider. **Agent −** removes the last singer. Tap a singer to cue it. Each singer gets a portrait in the room, even with the camera off. The mouth follows the rendered phrase. Peers receive a small envelope with each phrase and draw the animation locally.

Choose **Voices** or **Objects** for two overlapping banks of 32 pads. **Sample mic** captures up to eight seconds of your own dry microphone as a pad. Imported audio and recorded takes share eight slots. **Glide** changes pitch horizontally and moves from a closed vowel to an open one vertically. Try its FM, pulse and filtered noise generators too.

## Sound

The four samples in `audio/`, 54 impulse responses in `ir/` and original effect defaults come from [Singy Songy at 77e9ec3](https://github.com/kggalvin/singysongy/tree/77e9ec3). The pitch shifter retains the Jungle license in [pitch.mjs](pitch.mjs). Reverb presets load on demand. The voice gestures, synthesized percussion and XY controls take inspiration from Morphazoid’s [Hiccup Head](https://morphazoid.com/hiccup-head.html), [FM Drums](https://morphazoid.com/fm-drums.html) and [Cascading FM](https://morphazoid.com/cascading-fm.html).

Each player's effects shape their mic, pads, singers and Glide. The looper captures this mix and excludes previous layers, private game cues and other people. The first take sets a length of 0.35–16 seconds. Overdub records one pass. Files and recordings stay in the tab. Stop all clears your singers, stops the other sound sources, pauses the loop and turns off your mic.

## Rooms

The host shares a six-letter code or invite link with up to five other players. Anyone with the code can join an open seat. Each pair connects directly using WebRTC, public PeerJS signaling and Google STUN. Some networks require a TURN relay and may block connections. Room members hear your mix, see optional video and receive game state, pad activity and player status. The camera uses the same portrait mask as Graphogram, including your Device Lab green screen setting. Only the masked portrait and matte leave your browser. A fixed crop can show some background if the mask is unavailable or nobody is detected. Network delay varies. Pass a phrase to a friend and give them time to answer.

**Loop Parade** starts with one sound. Repeat the pattern on the numbered pads and add one sound to pass it on. Repeat eight sounds to win. Three mistakes end the game. The host chooses the mode. Closing the host tab ends the room.

Run `node --test tests/loop-*.test.mjs` from the repository root. For a browser check, open an invite in a second tab, add a singer, sample a short hum and play back the pad. Check Stop all, then try Loop Parade and leave the room.
