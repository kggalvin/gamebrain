# Twenty-four short games for video rooms

[Open the new games](https://kggalvin.github.io/gamebrain/playtest/?collection=new). Press **Start** to play alone with computer partners. For people, choose **Invite** and copy the link before starting. Each game supports two to eight people in a room. A late arrival joins the following round. A bot can finish the turn of someone who disconnects.

The camera and microphone start off. **Use body** steers with the center of a detected silhouette. A pointer, touch and keyboard controls also work. A fixed crop can include background if the mask fails. The colored drawings are procedural. The previews come from the games themselves.

## What to compare

| Question | [Social](https://kggalvin.github.io/gamebrain/playtest/?collection=social) | [Atelier](https://kggalvin.github.io/gamebrain/playtest/?collection=atelier) | [Signal](https://kggalvin.github.io/gamebrain/playtest/?collection=signal) |
| --- | --- | --- | --- |
| Can one player guide another? | [Borrowed Eyes](../playtest/borrowed-eyes.html) hides the destination from the pilot. | [Split Nib](../playtest/split-nib.html) gives the players different axes of one pen. | [Palinode](../playtest/palinode.html) plays a partner’s phrase backwards. |
| Will someone yield control? | [Hotel Portage](../playtest/hotel-portage.html) passes a passenger between adjacent lifts. | [Soft Corner](../playtest/soft-corner.html) passes a folded sheet. | [Turnstile](../playtest/turnstile.html) gives each seat one arc of a clock. |
| Can the group settle on a shared decision? | [Night Council](../playtest/night-council.html) votes on a route. A rotating chair breaks ties. | [Counterpoise](../playtest/counterpoise.html) balances a hanging sculpture. | [Bellows](../playtest/bellows.html) tunes one pipe per player. |
| Can you anticipate another person? | [Velvet Rope](../playtest/velvet-rope.html) hides each player's choice of door until closing. | [Minor Estates](../playtest/minor-estates.html) moves boundaries until the clock stops. | [Silence Auction](../playtest/silence-auction.html) rewards a lone claimant. |
| What does waiting cost? | [Face Value](../playtest/face-value.html) budgets sealed bids across eight portraits. | [Slip Index](../playtest/slip-index.html) times a print on moving screens. | [Dead Air](../playtest/dead-air.html) hides the clock while you count. |
| When does an individual goal help the group? | [Life Raft](../playtest/life-raft.html) offers fish or repairs. A wreck wipes everyone’s catch. | [Light Leaks](../playtest/light-leaks.html) matches a color by admitting selected beams. | [Ratchet Choir](../playtest/ratchet-choir.html) aligns individual punch cards. |
| Can you follow an indirect change? | [Horse Trade](../playtest/horse-trade.html) ships goods around a ring. | [Elbow Room](../playtest/elbow-room.html) redirects light across a field of mirrors. | [Future Post](../playtest/future-post.html) delivers a sound through a future opening. |
| Do you see the same event? | [Blot Test](../playtest/blot-test.html) compares private prints. Try describing one over the mic. | [Unpick](../playtest/unpick.html) uncrosses a shared loom. | [Afterimage](../playtest/afterimage.html) asks who opened first or last. |

## Design references

[Keep Talking and Nobody Explodes](https://keeptalkinggame.com/presskit/sheet.php) separates what people can see. [Can You See Me Now?](https://v2.nl/works/can-you-see-me-now/) gives players different physical relationships to the same event. Borrowed Eyes switches who has the map, and Hotel Portage makes only a neighbor reachable. The [collaborative controller research](https://repository.gatech.edu/server/api/core/bitstreams/aa8781b4-32b0-4a81-86c1-4d6ed0e7671f/content) informed the split control experiments.

[Crowd control research](https://link.springer.com/article/10.1140/epjds/s13688-019-0200-1) prompted the rotating tie breaker. [The Evolution of Trust](https://ncase.me/trust/) suggested testing what happens after repeated choices. In Life Raft, count how many players change their behavior after losing a catch. See the [Atelier references](../playtest/experiments/atelier/SOURCES.md) and [Signal references](../playtest/experiments/signal/SOURCES.md) for art and music precedents.

## Run a comparison

Have a pair try one row twice, trading roles. Record whether each person can explain what the other controls, seconds to the first intentional joint effect, failed handoffs and whether either asks to replay. Ask where a human partner changed their choice. The gear in the lobby lists suggested variations and results for that specific game. Keep observations from synthetic partners separate from feedback by people.

## How the room works

The host advances rules at 20 steps per second and sends views over PeerJS. In games with hidden decisions, a guest gets a filtered frame. The host computer necessarily knows the full game state. Visibility rules apply to gameplay. Camera and mic sharing are room-wide. Each browser handles its own segmentation, playback and optional tones. Game timers follow the host tab, so keep it in the foreground. Slow links can delay a timed tap. The computer players use local rules and require no model key.

To add a game, implement the same small interface as an example in [Social](../playtest/experiments/social/index.mjs), [Atelier](../playtest/experiments/atelier/index.mjs) or [Signal](../playtest/experiments/signal/index.mjs). Register its survey choices in [catalog.mjs](../playtest/experiments/catalog.mjs). Run `npm run entries` to rebuild the flat pages and lobby. Run `npm test` to check the game rules, generated routes and feedback coverage.

For the local room test, serve the repository with `python3 -m http.server 18742 --bind 127.0.0.1`. Run `python3 scripts/study-rooms.py all` for the two-browser game checks and `python3 scripts/study-rooms.py` for camera, rejoin and cleanup. These require Chrome and Python Playwright with WebSocket routing. The tests simulate signaling, cameras and masks. Live network quality and physical-device tracking require separate tests.
