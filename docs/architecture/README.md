# Campaign architecture and traversal

## Implementation checklist

- [x] Review the six district definitions, the separate fortress renderer, static batches, foreground occlusion, light selection, checkpoints, journal map, collision and patrol limits.
- [x] Capture the normal orthographic view and use Pressure Walk to establish the scale of recesses, openings, brackets and playable edges.
- [x] Extend that treatment to the other districts. Remove competing structures and support the landings.
- [x] Exercise the changed routes, legacy shrine loads, graphics settings and repeated district loads. Recheck the arch joints and drained chamber after camera inspection.

## What changed

| District and rooms | Audit finding and implementation | Normal camera |
| --- | --- | --- |
| Lower Cisterns · Pressure Walk, Lowest Waterline, Vent Tower, Gatekeepers’ Chapel | Bars and broad pipes crossed the spear lane. Now stepped spillways recede behind the pressure vessel. Paired pipes follow the controls. Mineral streaks, grates, drips, recessed lights and grouped reflections mark the wet bays. The dark water and highlights travel with the puzzle. | [Before](walk-before.png) · [After](walk-after.png) · [Drained](basin.png) |
| Drowned Approach · Chain Shaft and Gate Hall | Overlapping arches and decorative chains competed with the working chain. Fewer piers, a central barred bay, low vaults and more consistent floor edges leave a clear combat lane. | [Before](hall-before.png) · [After](hall-after.png) |
| Tollworks · Debt Quay, Twin Sluices and Freight Galleries | A detached arch end and long backdrop beams obscured the construction. Chord-fitted stonework, a split wheel frame, a cage bay and local pendants frame the dry walks. | [Before](mill-before.png) · [After](mill-after.png) |
| Veiled Cloister · Root Garth, Great Stacks and Shuttered Archive | Repeated bindings competed with silhouettes. Closed cupboards calm the lower shelves. Roots meet damaged stone, and a copy desk with a ledger and parchment breaks up the reading wall. | [Before](library-before.png) · [After](library-after.png) · [Desk](desk.png) |
| City of Claimants · Hanging Houses and Statuary Yard | Repeated balconies and a disconnected plinth gave little sense of the stair’s depth. A masonry return, lit recesses, grounded broken statue and timber staging frame the yard. | [Before](yard-before.png) · [After](yard-after.png) |
| Siege · Ram Sling, Outer Galleries, Catacombs, Counterweight Court, Headworks and First Bell Chamber | Removed high foreground blocks and overlapping gallery arches. Grouped rubble and barricades flank the existing routes. Braced timber carries the drum and bell, with dark metal bands and a bronze hub. | [Before](bell-before.png) · [After](bell-after.png) · [Chain landings](sling.png) |

The comparison pairs use the same starting coordinates and 960 × 540 viewport. Camera damping, encounter framing and live animation can change the exact crop and actor poses. Developer area selection and player positioning were used for these comparisons.

## Geometry and persistence

- Pressure Walk gains 2.2 units west of the vent landing and 2 east of the relief landing. The control anchors and the required vent, relief, drain order are unchanged.
- Twin Sluices gains 1.78 units on the west dry walk and 1.2 on the east. The central opening, boss patrol and lift route remain.
- Statuary Yard gains two optional one-way scaffold decks at heights −0.55 and 2.25. They lead back to the existing 5.1 roof walk. The scored counterweight, court gate and postern still have their original conditions.

The campaign floor list supplies rendering, collision, the debug overlay and ground queries. One-way boards retain jump-through and drop-through behavior and are excluded from solid ledge grabs. All additions stay within existing room and camera bounds. The journal maps discovered rooms and unlocked routes, with no individual floor polygons. The open staging is inside the existing yard. No new route flag, map node, chain anchor, patrol endpoint, lift path, interaction, transition or shrine was needed.

Saves use named anchors. Old supporting floors and identifiers remain in place. The added geometry is one-way and removes no previously valid position. The existing decoder handles invalid anchors. No migration or loot regeneration runs for this change.

## Rendering and checks

Shared relief patterns use the same object-local atlas and depth tests as the existing masonry. Coping, joints, corner blocks and fitted timber follow platform widths. Distant plain surfaces get less glyph contrast. Existing grounded foot shadows remain attached to their rigs. Shrine bases have contact shading. Window light uses vertex colors batched with the architecture. Local lamp variation uses the existing three-light pool and simulation clock. Reduced flashes or disabled particles suppress the new flicker. Water reflections move independently of the physical water level.

- TypeScript and the Vite production build passed. Vite reports a large main chunk of about 945 kB before gzip.
- All 132 tests passed. New checks drive the player through the three changed rooms and verify shrine IDs for save versions 1–3 with floor and head clearance. These route tests isolate movement from enemy simulation. The suite also exercises chains, mantles, stairs, moving decks, clues, shortcuts, NPCs, gear and save reconciliation.
- Chrome keyboard events and fixed simulation steps took Miloš from the west entrance of Vent Tower through Pressure Walk, operated all three controls and entered the Lowest Waterline. Two paused screenshots 900 ms apart matched byte for byte. Separate live camera inspections covered all districts, including the spear guard, archive group and Bell Chamber fight.
- Resized Chrome to [720 × 480, cell 9, brightness 0.7](coarse.png) and [1280 × 720, cell 3, brightness 1.65](fine.png). Both use zero glow, reduced flashes and disabled particles and weather.
- During three alternating visits to the Bell Chamber and Pressure Walk, the renderer reported nine textures and 14 programs throughout. Scene child counts returned to 21 and 14 respectively. Geometry counts ranged from 166–167 and 43–44. This short sample showed no sustained growth. It is not a hardware frame-rate benchmark or a long-session leak test.

## Remaining manual checks

Play a full campaign from an existing personal save, including optional routes and every ending. Check prolonged combat and movement on target GPUs, especially fine type on high-DPI screens. Check tab suspension, resume and motion at different refresh rates. The automated suite and sampled headless browser runs do not cover all combinations.
