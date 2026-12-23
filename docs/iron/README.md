# Engraved armor and equipment

[Before](before.png) · [After](after.png) · [Original clip](before.webm) · [Updated clip](after.webm)

![A charged dash breaks the warden's shield in the practice yard](after-hit.png)

The paired captures start in the same Training Arena position at 1280 × 720. The four-second clips show a guard, a held mace charge, release during the dash and a jump back. Both are silent canvas recordings. They use the same keyboard sequence, with differences in rain, capture cadence and individual simulation ticks.

## How a figure is drawn

[plates.ts](../../src/plates.ts) still supplies the IDs, pivots, cell sizes and grip sockets. [forge.ts](../../src/forge.ts) defines each solid as a set of material regions around that pivot. [foundry.ts](../../src/foundry.ts) constructs closed, raised shells with bevels, a sloped face and a back cap. It caches these local vertices, transforms the visible parts into one reusable indexed Three.js buffer and draws one opaque mesh. The shapes are shallow reliefs designed for the side camera. A dark material remains visible between the engraved characters.

Each region has part-local UVs. A shared 2048-square texture holds a mask of both directions of each inscription. The left version reverses cell order and swaps slashes and brackets, then reverses U to compensate for the reflected geometry. Letter shapes stay upright relative to the part. The atlas is made once per renderer. The shader uses a cool key light, bevel highlights, the positions and falloff of up to six existing scene lights, and fog. Wet highlights respond to the surface normal. The grounded boot shadow follows stance width.

[Press](../../src/press.ts) sends a modeled part exclusively to the solid batch. It keeps the smaller 1024-square glyph atlas for sparks, combat tells and legacy flat plates in the viewer. Both batches run after the world conversion. Both reject fragments behind the level depth texture and share hardware depth for the figures and effects. The raw scene uses hardware depth directly. The existing HUD continues to project crisp labels with line-of-sight checks. No per-glyph lights, per-frame texture painting, CPU readback or DOM pass was added.

## Authoring

1. In `forge.ts`, add an `engrave` call with a unique name and printable ASCII rows. Spaces are quiet areas. Short rows are centered in the widest row. Keep backslashes escaped. To change Miloš's helmet, edit `crown`, `brow` and `cheek`. Leave the black visor band clear. For a weapon, inspect `flange`, `blade`, `point` or `maul`.
2. Call `model` once for the plate ID. Its returned function adds one region. Supply material, engraving ID (empty for plain metal), left, top, width and height as percentages of the original plate. The optional outline is a clockwise list of x,y pairs in the region's own 0–100 coordinates, starting at the upper left. Use a simple outline that can fan out from the bounding-box center. Split deep recesses into overlapping regions. The remaining arguments control depth offset, rise in world units and the inset fraction of the bevel.
3. Use `steel` for cool armor, `iron` for warm worn metal, `bronze` for bindings and rims, `edge` for selective bright strips, and `cloth`, `hide`, `oak` and `linen` for less reflective surfaces. Keep joints clear during a bend. The sword guard, blade and handle share a pivot. Changing an outline does not change range, collision or timing.
4. Run `npm run dev`, press F4 and open **Plate gallery**. Select **idle** or an action to assemble the actor. Check **Inspect** in shaded, regions, patterns and UV modes. Compare the [UV view](uv.png), [material view](regions.png), [dry steel](idle.png) and [wet firelight](wet.png). Try both facings, gameplay scale, a campaign backdrop, a damage state and one of the impact motifs. **Restart**, speed selection, **Step 1/120** and the joint overlay use the existing motion sampler. **Export plate** exports the original plate data only. Edit the region and engraving definitions in source.

## Motion, marks and coverage

The [articulation guide](../motion/README.md) describes the joint solver and stroke keys. [Rig](../../src/rig.ts) keeps the primary hand attached to the weapon pivot, solves the support hand on long tools, and uses the back sling when climbing. Leg drive, hip twist and landing absorption continue under the independently timed attack. The small turning offset is suppressed during attacks and dashes. Movement, collision, swept hit detection, damage, AI schedules, saves, evidence and inventory ownership remain in their existing systems.

Miloš, the seven ordinary fighting roles, Captain Radan, the four named bosses, all nine conversation identities, the four player weapon families and three shields have solid profiles. Enemy tools include the bow and its draw/release states, hook, lantern, knife and Vuk's axe. The cape, shield and grip share the same articulated pose across the campaign and training. [Mara](mara.png) wears an apron, hair coils and an awl. [Sister Ena](ena.png) has a veil, long linen bands and beads. The existing campaign uses the name Ena.

The Iron March uses ranks of I marks, the salt faction uses a seal above waterlines, the lamp order uses upright crosses and the pale faction uses a broken crown. Miloš carries a watch M and split chevrons. These and the short item inscriptions are decorative. [prints.ts](../../src/prints.ts) generates cached SVG silhouettes from the same regions and glyph rows for [pack comparisons](inventory.png) and [training drills](training.png). The [physical drops](drops.png) use the live 3D profiles. No inscription grants evidence or changes item stats.

## Combat and weather

* A hit projects the reported body contact onto the chosen fitting, clamped inside its bounds. Each part keeps one local scratch. A later strike replaces it and it fades over the last 2.5 seconds of a six-second lifetime. Strong impacts briefly reflect onto nearby engraved parts of the same rig for up to 145 ms. Reduced flashes suppress this reflection. Cracks, dents, the shield remnant, exposed head and split or lost spear come from authoritative equipment conditions.
* Rain exposure targets 1 outdoors, 0.28 under partial cover and 0 in shelter or with weather off. Exponential response rates are 1.85 per second while wetting and 0.44 while drying. Metal darkens slightly and develops narrow glints and UV-local runoff. Cloth remains matte. These values have no gameplay effect.
* [Impressions](../../src/impressions.ts) selects cut, thrust, crushing, hammer and charged contact motifs alongside armor, bare-target, wood, stone, block, parry, guard break and equipment fragments. [Audio](../../src/audio.ts) uses distinct synthesized attacks and shatter cues. Edit the motif table for lifetime, count, speed, gravity, scale, depth and reduced-flash gain. The 72 impact slots and seven short trace slots per participating rig are reused. Trace samples use the live volume, weapon path and terrain checks. Cosmetic motion advances with simulation time. Teleports over 2.5 units between renders, scene re-entry, death screens and title return clear the effect state.

## Verification and measured budget

The baseline had 102 tests. The final `npm run typecheck`, `npm run build` and all 110 tests passed. The eight additions cover printable patterns and closed mesh edges, actor coverage, shared equipment profiles, damage transitions, wear lifetime, unchanged attack timing with dash, moving impact reflections and teleport cleanup. Vite reported a large JavaScript chunk of 909.67 kB minified, 268.91 kB gzip.

Headless Chrome used keyboard input and developer positioning between test cases. The arena checks covered [walking](walk.png), [jump](jump.png), [landing](land.png), [climbing](grab.png), [directional launch](launch.png), [light attack](cut.png), [charge](after-wind.png), [block](block.png), [parry](parry.png), hurt and death. A dash release still had 0.13 s of dash left when sampled. The warden's shield and the [armored partner's helmet](helmet.png) both reached broken condition on separate strikes. Inspected exposed and damaged variants, a full pack with a named comparison, ground drops, weapon selection, all four weapons and both facing directions. Also inspected the [four-partner ring](melee.png) and [training boss](trainingBoss.png).

Campaign snapshots covered [waterworks](water.png), [Vuk](vuk.png), [Mara's conversation](mara-speak.png) and [Ena's conversation](ena-speak.png). Tested cells 3 through 9 at selected settings, glow off, exposed and sheltered rooms, foreground occlusion and a [900 × 506 window](small.png) with reduced flashes, shake off and particles off. Reloading the saved campaign and selecting Continue returned to area 5 in play.

The developer console's `vesperDev.metrics().surfaces` reports the visible solid batch. Geometry and texture counts below include the rest of the scene. Times are mean intervals across 60 animation callbacks per sample in one headless Chrome session.

| View | Vertices | Triangles | Geometries | Textures | Callback interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Miloš alone | 1,173 | 2,166 | 26 | 8 | 6.93 ms |
| Training yard | 5,008 | 9,228 | 38 | 9 | 6.85 ms |
| Four active sparring partners | 5,026 | 9,264 | 79 | 9 | 6.93 ms |
| Vuk practice | 2,378 | 4,392 | 56 | 9 | 6.88 ms |

The reusable surface buffer allows 48,000 vertices. Four training boss resets held at 56 geometries, nine textures and ten programs. Four campaign encounter resets held at 172 geometries, nine textures and 13 programs. Two passes through areas 2, 4 and 5 returned the same geometry counts of 27, 33 and 59 at entry. Both recordings decoded to completion. The before capture produced 74 frames in 4.11 s and the after capture 54 in 4.08 s. Capture and callback counts do not measure GPU time. Recording overhead and disparities in cadence warrant a hardware playtest.

## Limits and follow-up checks

* The browser checks sampled specific rooms and combat sequences. A full campaign replay, listening pass, long memory soak and cross-device frame-time profiling remain open.
* The art is optimized for the orthographic side view. Long tools can overlap other actors in close formations. Tiny inscriptions become texture at low resolution. Read their transcription on the comparison card.
* Contact coordinates come from the existing hit response and are approximate. Scratches and dampness are transient. The existing equipment state determines lasting damage. Inventory prints use flat colors and omit transient weather, wear and lighting.
* For a manual regression pass, compare the before and after yard clips, repeat backward dash releases against a wall, climb with the spear and hammer, and inspect the second phase of the counterweight encounter with both reduced flashes and normal settings.
