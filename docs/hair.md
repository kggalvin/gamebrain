# Hair overlays

The six front-facing hairpieces are original photorealistic images generated with the built-in imagegen tool. The top row models natural hair. The bottom row models theatrical wigs. They sit over the camera image, so the performer's own long hair can still show around them.

## Preparing the overlays

Imagegen produced a 1536 × 1024 transparent RGBA sheet. Sharp extracted six 512 × 512 squares in reading order and encoded each as lossless WebP. No resizing or background compositing was applied. The decoded alpha channels were compared byte for byte with the corresponding source tiles.

| Row | Left | Middle | Right |
| --- | --- | --- | --- |
| 1 | [Waves](../playtest/places/hair-wave.webp) | [Curls](../playtest/places/hair-coil.webp) | [Silver](../playtest/places/hair-silver.webp) |
| 2 | [Blunt cut](../playtest/places/hair-blunt.webp) | [Bouffant](../playtest/places/hair-bouffant.webp) | [Powdered](../playtest/places/hair-powder.webp) |

[Fit measurements](../playtest/green-wear-hair.js) are relative to the centre of the forehead at face landmark 10. Each unit is the distance between cheek landmarks 234 and 454. The offsets position the upper left of each tile relative to the forehead. Scale both dimensions together and rotate the whole rectangle with the head. Check the hairline, temples and eyes against both light and dark backgrounds. The source alpha has a faint haze in the open areas, especially on the bouffant. The shared SVG filter clears it for display by remapping opacity to `clamp(1.62 × alpha − 0.58, 0, 1)`.

## Generation prompt

```text
Use case: product-mockup
Generate ONE professional hair try-on texture atlas, transparent PNG, landscape 3:2 sheet, exactly 3 equal columns by 2 equal rows of six very photorealistic HAIR-ONLY cutouts. Align centered in six equal square cells, generous transparent gaps between all silhouettes, visible empty margin on all four sides of each tile. No lines, no text, no grid visible. Compose each as an extremely detailed high resolution professional photograph, floating hair at the angle worn by a person facing DIRECTLY FORWARD with level eyes looking straight at us. Natural studio lighting, strand-by-strand detail, flyaways, clean alpha edges, optical realism without retouching.
Top row LEFT: realistic dark chestnut short flowing hair swept up in a loose side wave, realistic uneven roots and short temple tails. CENTER: natural black afro hair of dense tight small textured coils with a broad rounded halo, wispy edges. RIGHT: realistic short salt-and-pepper silver swept back hair, side part, darker temples and soft silver sideburns.
Bottom row LEFT: theatrical glossy crimson red synthetic blunt chin length bob with straight bangs. CENTER: theatrical extravagant honey-blonde 1960s high beehive bouffant wig with curled outward side locks. RIGHT: theatrical powdered white 18th century formal court wig with rolls of ringlets over both ears and sculpted top.
Crucial: Each asset is ONLY the FRONT LAYER of the hairstyle that would cover the crown and sides of a player's head in video chat, like an upside-down horseshoe or arch, missing a large COMPLETELY TRANSPARENT EMPTY FACE CUTOUT that continues unobstructed down through the bottom of the sprite. Air under bangs, transparent from the hairline through the forehead, temples, eyes, nose, mouth down to the chin. No visible inside hair, back hair, wig lining, head, scalp, skin, ears, mannequin, face, eyes, neck, body, shoulders, objects, shadows or outlines. No person. No background of any kind, genuine alpha throughout. Each hairpiece must be whole, independent, fully inside its square of the atlas.
```
