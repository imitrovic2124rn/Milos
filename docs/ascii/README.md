# ASCII at gameplay distance

![Pressure Walk with the selected treatment](balanced.png)

[Pressure Walk fight](pressure-walk.webm) · [Training Arena movement and combat](training.webm) · [Contact](contact.png) · [Parry](parry.png)

## Matched comparison

Open the PNGs at native size. The three captures use the gameplay camera in the Lower Cisterns, on Pressure Walk at (51, −10). They share a 1280 × 720 viewport, default settings, lighting, initial enemy state, seeded randomness and the same frame advance. Only C ships in the renderer.

| Capture | What to look for |
| --- | --- |
| [A · Before](current.png) | Small marks merge across the helmet and shoulder. Repeated fine letters on the pipes and supports describe brightness more clearly than construction. |
| [B · Strong](strong.png) | A bolder visor, cape stitches and larger joints work well. Printing across the darkest spaces flattens the arches and competes with the spear. |
| [C · Balanced](balanced.png) | The larger motifs remain. The body of the metal is darker, lamp light still models the edges, and backing walls lose contrast with distance. Gaps between platforms stay dark. |

Earlier references included [the earlier character pass](../iron/before.png), [earlier Pressure Walk](../architecture/walk-before.png) and [archive combat](../archive/combat.png). Their visor bars, crossed stitches, shield brackets and empty cells informed the new drawings. The current articulated silhouettes, pivots, camera and architecture are retained.

## What changed

- **Figures and gear.** `forge.ts` defines separate marks for crowns, cheeks, hands, chain rings, faction cloth, faces, robes, grips, blades, hammer seals and shield bosses. `foundry.ts` maps them to the existing solid parts. Facing reverses directional strokes while keeping letters upright. The same outlines and motifs feed equipment, world drops and cached SVG previews in `prints.ts`.
- **Scale.** At 720p the camera shows 13.4 vertical world units, about 53.7 pixels per unit. The unrotated crown now fits five columns and two rows, about 6.4 × 7.8 pixels per cell, up from 4.6 × 5.2. These are cell dimensions, including the space around each mark. At 540p they are about 4.8 × 5.8. The padded 2048² surface atlas uses heavier lettering and trilinear mip filtering. Reduced wet glints and a darker base keep the silver and bronze lettering legible without raising global brightness.
- **Architecture.** `architecture.ts` fits short sills, narrow joints, piers and masonry courses to the relief proportions. Shelves, deposits, reeds, wood grain and wave accents retain distinct drawings. `worldGlyphs.ts` supplies six staggered banks for stone, metal, wood, growth, water and fabric. The 768 × 1728 world atlas includes the existing tonal ramps. At 1× display scale, world cells run from 4 × 6 to 11 × 16 pixels, with a 7 × 10 default. Character engravings remain independent of that setting.
- **Depth and lighting.** `render.ts` uses world coordinates, a fixed mip choice per pitch and depth attenuation. Light modulates ink over the authored courses. The half-resolution mask in `emphasis.ts` carries material, projected pivot and orientation for moving fittings. Those data are excluded from glow. `districtArt.ts` and `fortress.ts` classify the existing material batches. No new render pass, per-letter mesh or gameplay readback is needed.
- **Effects.** `plates.ts`, `press.ts` and `impressions.ts` provide spaced weapon marks, short directional fragments and compact contact patterns using the existing bounded pools. The active phase, attack volume, wall check and impact events still determine where they appear. No simulation, item, progression, level or save data changes were required.

## Verification

- `npm.cmd run typecheck`, `npm.cmd run build` and `npm.cmd test` passed with 148 tests. Two new checks cover the course banks, helmet scale and fitted architectural motifs. Vite reported a 961.63 kB minified JS chunk above its 500 kB warning threshold.
- An isolated headless Chrome session used the development area selector and controlled frame advances for repeatable positions. Inspected the approach, [mill wheels](mill.png), [Great Stacks](stacks.png), [Sister Ena](ena.png), Pressure Walk, basin, [Mara](mara.png), [Black Bell](bell.png) and Training Arena. The archivist is named Sister Ena in this campaign.
- Checked spear, shield, lamp and heavy fighters, the four solo boss drills, Marshal Sava in the campaign, all four player weapon families, buckler, heater and tower, [ground fittings](drops.png) and [inventory](inventory.png). Exercised the [chain transfer](chain.png), turning, running, a parry, a heavy release during dash and a running strike. Both silent WebMs replayed to the end in Chrome. They encode stepped gameplay canvas frames and omit the HTML interface.
- Exercised all seven cell settings. Compared [fine](fine.png) and [coarse](coarse.png) at 960 × 540 with glow and particles off and reduced flashes on. Checked resizing from 800 × 450 to 1440 × 900 and back to 960 × 540. Two captures of the same held frame had identical hashes.
- Repeated district loads in the order 2, 3, 5, 1, 4, 0 twice, then 2 and 3 again. After warm-up the renderer reported 9 textures and 12 programs. The last two Pressure Walk returns each showed 41 geometries, 14 scene children and 3,343 submitted solid vertices. The Great Stacks view used 7,335 of 48,000 available vertices.

These checks sample the shared treatment. They do not cover every room, state of wear or equipment combination, a full continuous playthrough, physical GPU frame rates or devices without floating-point render targets. At the smallest view, fine marks on hands and thin edges can read as strokes. The clips illustrate poses and contact timing and are unsuitable for measuring performance.
