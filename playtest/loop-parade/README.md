# Singy Songy

Open [Singy Songy](../singy-songy.html) via HTTPS or a localhost server. Solo play needs no account, camera, microphone or AI pairing. Play pads with 1–8. Try recording a kick and a clap, then tap **Overdub** and sing on the next pass. Wear headphones to monitor your microphone.

**Loop Parade** starts with one sound. Repeat the pattern and add one pad to pass it on. Three mistakes end the game. Repeat eight sounds to win. The host chooses the mode. Cue playback stays out of the recording and the room mix.

## Sound

The four samples in `audio/`, 54 impulse responses in `ir/` and effect defaults come from [Singy Songy at 77e9ec3](https://github.com/kggalvin/singysongy/tree/77e9ec3). The pitch shifter retains the Jungle license in [pitch.mjs](pitch.mjs). Reverb presets load on demand. Kick, clap, bass and chime are synthesized in the browser.

Each player controls their own equalizer, compressor, pitch, reverb and echo. The looper records the processed mic and pads, excluding previous layers and other players. The first take sets a length of 0.35–16 seconds. Later takes record one pass each. Imported sounds and recordings live in the current tab. Only the mixed audio, optional video and game or player status go to other players.

## Rooms

The host shares a six-letter code or invite link with up to five other players. Anyone with that code can join an open seat. The host maintains the roster and checks moves. Closing the host tab ends the room. Each pair connects directly using WebRTC, public PeerJS signaling and Google STUN. Networks requiring a TURN relay may block a connection. Players hear each other's live mixes with network delay. Each looper has its own clock.

Run `node --test tests/loop-*.test.mjs` from the repository root. For a browser check, open an invite in a second tab, play a pad in each direction and try a round of Loop Parade. Verify mic and camera start off and stop when leaving.
