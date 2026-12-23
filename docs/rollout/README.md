# Campaign architecture rollout

## Reference and scope

[Pressure Walk before](ref-roll.png) and [after](ref-post.png) use the normal orthographic camera at 960 × 540, player at (49, −10), the Pressure Walk checkpoint lit and the pressure puzzle unsolved. Chrome rendered both on the same scripted clock with the same random seed. Comparing decoded screenshots outside the game yielded **0 changed pixels out of 518,400**. This comparison covers one view and state.

The reference uses a heavy near arch and a narrower, lower arch behind it. The spring sits 3.6 world units above the floor, the two rings are 0.74 and 0.48 units thick, and recessed lancets break up the wall at depth −12. The paired pipes leave the thrust lane open. The pressure vessel anchors the composition. Wear gathers at damp joints. Strong, continuous coping stays on playable surfaces.

The rollout uses the existing span, lancet, truss, ruin, lamp and bookcase builders. The new districtBays module composes them with gabled roofs, inset courts, wet and dry piers, barred niches, cargo, desks and distant keeps. It uses the district's material batches, object-local relief atlas, window vertex lighting, depth tests, local lamp pool and disposal path. The approved spillway construction and overall brightness are unchanged. Selected covered openings get sparse dust animated by the existing visual clock and particles setting. Folded bridges no longer project bright diagonal decks across adjacent rooms. Their full edging follows the same state that activates the solid.

## Implementation inventory

All 41 campaign definitions and five training rooms were reviewed. The rows describe the shipped work, including what was retained. Only the three landings in the geometry section change traversal. No campaign region remains pending for this pass.

| District | Room or connected rooms | Construction and composition |
| --- | --- | --- |
| Drowned Approach | The Broken Approach | [Ferryman's porch](roll-porch.png), wet abutments, a broken parapet, crane frame and debris at broken edges. The first bell remains visible. |
| | The Chain Shaft | Continuous dark shaft, flanking stone piers, roof tie, alcove bars and a slit behind the tally. |
| | The Watch Gallery | Narrow lights and the watch desk sit behind the spear and ledger. |
| | The Gate Hall | Lower cell, supported stair, upper return lockups, recessed court for Radan and a bell frame at the exit. |
| Tollworks | Debt Quay | Sheltered bank, reinforced grille bay and keep silhouettes. |
| | Twin Sluices | Additional axle beds and wet intake masonry under the existing pair of wheels. |
| | Freight Galleries and The Tare Loft | Framed freight hall, high window pair, [weighing loft](roll-tare.png), cargo stack and wider east descent. |
| | The Undercroft | Low grilles, damp load-bearing piers and the [east passage](roll-east.png) beyond the warehouse. |
| Veiled Cloister | Pilgrims’ Roof and The Root Garth | Buttressed roof run, collapsed masonry and a timber shelter around [Ena's courtyard](roll-garth.png). |
| | Catalogue Hall and The Stripped Bindery | Register rack with chain clearance, worktables and gabled roof over the landing. |
| | The Great Stacks and The Bone Gallery | Retained shutter light, high open binding bay and local shelf variation around the burial inventory. |
| | The Book Hoist and The Shuttered Archive | Reinforced drum support and stair pier, recessed reading lights, copy desk and return framing. |
| Lower Cisterns | Vent Tower | Braced head frame, marked conduit and wet intake. |
| | Pressure Walk | Retained as approved. Adjacent additions leave the reference view intact. |
| | The Lowest Waterline and The Lime Walk | [Basin](drained-roll.png) piers, inspection bridge hinge, mineral courses, grating and [lit upper gallery](roll-lime.png). |
| | Gatekeepers’ Chapel | Maintenance cage frame, paired memorial windows and writing bench on the dry landing. |
| City of Claimants | Petitioners’ Street | Street shelter and petition table at Mara's house. |
| | The Hanging Houses and The Tax Loggia | Framed petition roof, lower customs arcade, local lamps and a [staggered return step](roll-loggia.png). |
| | The Statuary Yard | Retained statue and staging, added post fittings and worn facing, quieter adjoining balconies. |
| | Restoration Court | [Recessed hearing chamber](roll-court.png) with paired lamps, service postern frame, records and broken east wall. |
| Siege of the Black Bell | The Siege Causeway and The Main Gate | Broken outer wall, distant battlements and framed cradle approach. |
| | The Ram Sling, The Outer Galleries and The High Tally | Ram bearing, braced eaves, anchored chain heads and high tally desk. |
| | The Sealed Stair and Outfall Landing | [Clear stair scar](roll-weir.png), supported outer windows, quieter folded spans and wider lookout. |
| | The Catacombs and The Empty Cistern | Barred burial niches change into wet piers and a drain beyond the gate. |
| | Counterweight Court | [Vuk's wheel](roll-drum.png) sits between bearing piers. The moving stage and weight retain their original paths. |
| | Headworks and The Hammer Walk | [Hoist approach](roll-head.png), wet lower vault and high slits. A thinner, darker pipe separates the service run from the coping. |
| | The First Bell Chamber and The Flood Brake | [Bell frame](roll-bell.png), braced brake bay, mechanism supports and light on the east landing. |
| Training Arena | Garrison Course and Hoist Gallery | Gabled obstacle shelter, slide supports, recessed mantle bay and [chain frame](chain-transfer.png). |
| | Practice Yard, Winch House and Sparring Ground | Quiet target wall, lit winch house and [recessed ring](final-1-108.png). Original course, trainer, equipment and sparring layout retained. |

## Geometry, navigation and existing saves

- Tare Loft's east decks now extend to x=102 at heights 5.1 and 7.65. The gallery map boundary follows the upper deck. The lift, warehouse stop and patrol remain unchanged.
- Tax Loggia has a 3.1-unit return board at x=30.4 and height 4.05. Jump left from the 2.65 rack and up to the 6.9 roof. The first layout put the roof across Miloš's helmet. Staggering the new board restored overhead clearance within the existing room boundary.
- Outfall's upper lookout now spans x=54.85–60.7 at height 8.65. The chain at 54 and the 6-unit-high return below remain accessible.

These are one-way decks in the existing floor definitions. The renderer, collision, ground checks, route detection and debug outlines use the same solids. Solid ledge grabs still exclude one-way boards. No new wall, crossing condition, patrol endpoint, chain coordinate, platform path, camera bound, transition, NPC, clue or loot placement was needed. The journal identifies discovered rooms and galleries by ID and bounds. No new progression flags were added.

Saves use shrine IDs or the east arrival. Original supporting floors remain, so no valid checkpoint became invalid. Existing validation and fallback for unknown or locked anchors remain in place. The rollout does not migrate inventories, rewrite equipment or regenerate drops.

## Verification coverage

- Typecheck and production build passed. Vite still warns about a main chunk above 500 kB (952 kB minified). All **133 tests passed**, including new controller tests for the three changed landings, directional jump, room detection and drop-through landings. Existing checks cover patrol drops, optional chain runs, interaction sequences, lift travel, save versions, equipment uniqueness, bosses and training isolation.
- Normal gameplay camera inspection sampled all campaign and training definitions. Developer placement was used to reach individual views. The survey included flooded and drained rooms, combat, NPCs, upper and lower passages and reduced settings. [Coarse 720 × 480](roll-coarse.png) uses cell 9 and brightness 0.7. [Fine 1280 × 720](roll-fine.png) uses cell 3 and brightness 1.65. Both have glow, particles and weather off with reduced flashes on.
- Browser keyboard and simulation checks included a new game, ferryman dialogue and the first gap. From the Vent Tower entrance, movement and interactions completed the pressure sequence and entered the drained basin. From the chapel exit, the next district loaded at Petitioners’ Street. In training, a climb and directional launch transferred between the west and middle chains.
- A version-2 fixture loaded through Continue at Pressure Walk with four folios, 14 flags, the pressure solution and a favorite intact. Respawn returned to (46, −10). Separate checks activated the court service postern, verified its deck before and after respawn, and picked up the bridge sword through the pack UI. The sword remained owned once with no duplicate drop.
- Three cycles through all six districts in headless Chrome settled at nine textures and 14 programs. On cycles two and three, geometry counts matched at 80, 98, 81, 43, 36 and 166 respectively. Scene child counts matched at 17, 16, 15, 14, 15 and 21. The largest sampled relief batch had 7,349 vertices out of 48,000 in the stacks. Static meshes are batched by material. No extra full-screen pass or additional live lamp slots were introduced.

## Remaining verification

The room survey and targeted routes do not constitute a continuous playthrough. I did not replay every dialogue choice, optional route, boss outcome or ending in Chrome. The save fixture is synthetic. A long session on target GPUs, frame pacing at high pixel densities and a personal pre-rollout save remain manual checks. The existing boss HUD takes up a large share of the view at 640 × 360. Its layout was left unchanged.

