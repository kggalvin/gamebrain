# Game Deck workshop notes

## Check the room

Open [Device Lab](https://kggalvin.github.io/gamebrain/playtest/device-lab.html), start the test and pick the main camera and microphone. Check the meter before playing the test tone at low volume. Under **Advanced**, add a different camera. If both previews work, select the one to use as the primary feed. **Save camera & mic** stores the choices on this browser for the next capture in Game Deck games that use the shared input selector. The second camera and speaker test are for this page. A different origin, a private window and a second computer each have separate settings.

For a network camera, select the stream in [NDI Webcam Input on Windows](https://docs.ndi.video/all/using-ndi/ndi-tools/ndi-tools-for-windows/webcam-input) or [Virtual Input on Mac](https://docs.ndi.video/all/using-ndi/ndi-tools/ndi-tools-for-mac/virtual-input). Grant access and refresh the camera list. The browser needs a camera device exposed by the operating system. The page itself does not receive NDI packets.

In **Camera mask**, start with person masking. Green removes only matching colors. It can expose parts of the room. Check the preview before saving. **Reset mask** restores normal segmentation for the next capture. Try the saved choice in [Green Screen](https://kggalvin.github.io/gamebrain/playtest/green-screen.html) or [Graphogram](https://kggalvin.github.io/gamebrain/playtest/graphogram.html). Games with their own hand masks have separate controls. Stop the test before opening another camera page.

## Five Mouths

[Play](https://kggalvin.github.io/gamebrain/playtest/five-mouths.html). Paint along the edge of a color you want to protect. Listen before looking at the counts. Swap roles with a partner and try to identify the change by sound alone. The five-color grid uses local captures and a short rest before another capture. It is a creative simulation. It makes no guarantee of coexistence or fixed proportions.

[Try video](https://kggalvin.github.io/gamebrain/playtest/five-mouths.html?video=demo). Press Play for sound. Print keeps the face in view. Try raising one hand in Echo and tracing the outline of your face with a finger. In Devour, catch one expression, then let it disappear. Press Reprint on the downbeat.

Camera uses the selected Device Lab input and mask. Open clip plays a local file on a silent loop with optional person masking. Both stay in the browser. The demo uses 80 five-tone frames sampled from [SHVETS production’s footage](https://www.pexels.com/video/a-woman-closing-her-eyes-8376413/) and loops forward and backward.

## Foley Relay

[Play](https://kggalvin.github.io/gamebrain/playtest/foley-relay.html). Use one screen. Performer A gives the first sound a physical cause. B changes the consequence without contradicting A. Alternate until the fifth sound ends the scene. Solo performers play both parts. Replay with a different balance of power.

For a custom interruption, open **Intent & sound effects** in [Character Lab](https://kggalvin.github.io/gamebrain/playtest/character-lab.html). Generate a short sound, download it and load the file into cue 3. The workshop decodes your file locally. No pairing is needed to use the built-in score.

## Notes for the next prototypes

- **Interaction.** Start with a visible scene and one Play button. Use a real gesture to start audio. A preset switch needs a clear playing or paused state. Keep microphones opt-in. Place technical adjustments below the stage.
- **Performance tools to try.** Compare Three.js for a spatial stage and Blender MCP for preparing props. Try Theatre.js for rehearsed cues, GSAP for easing and Lottie for compact drawn motion. Use Rough.js only when the line itself conveys something.
- **Recording.** Test a short reproducible sequence in Remotion or Motion Canvas before committing to a renderer. Consider Manim for diagrams and HyperFrames for HTML-based material.
- **Review.** Try an Impeccable UI critique and a Hallmark style check. Ask a new player to start without coaching, locate mute, change a preset and tell you what caused a sound. Record where they hesitate.

These are candidates for future tests. The two new pieces use Canvas and Web Audio without an animation framework.
