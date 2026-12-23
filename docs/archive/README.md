# The Veiled Cloister

[Before the rebuild](before-stacks.png) · [The Great Stacks](after-stacks.png) · [The hoist from the Bone Gallery](play-upper.png) · [Open reading room](play-lower.png)

## Audit and route

The original archive had four rooms including the gallery. The section named for the stacks had almost no shelves before the reading room. Regular braces under the boards and equally prominent edges on background pieces competed with landings. The three identical controls were difficult to distinguish. The high shelf also offered a potential jump over the gate. The old charter and wrong-input message printed the entire solution.

The rebuilt district keeps its width, camera limits, campaign links and wayshrine positions. The extra space comes from using the height of the building. The gameplay plane is defined in `src/campaign.ts`. Neither the shelves nor the rear stair flight participates in collision.

* Enter from the Tollworks. Vault the low sill and slide through the roof opening or go over it. The upper boards lead to the first rule. Cross the Root Garth, past Sister Ena and the bell, to Catalogue Hall.
* Read the carved charter at the west end of the hall. The devices over the controls also appear at the reading-room gate. A set catch rotates its plaque and withdraws the matching bolt. Raising the shutters exposes the window and a shaft of light. The journal keeps the discovered hint and the number of held catches. A mistake releases the catches. The gate spans the entire approach. The puzzle still uses the original ordered steps and result.
* All required controls are reachable on the lower route. The armiger and sentinel patrol separate stretches. The east lamp guard works beyond the postern, away from Ena. Approach by the three stone landings or operate the reversible book hoist. The upper landing also activates the existing Reading Stairs checkpoint on safe ground below.
* For the optional path, climb the brass chain beyond the charter, launch right and grab the next chain in flight. Launch right again into the Stripped Bindery. The cut bindings identify the displaced names behind the burial inventory. Lower the folding walk to keep a shortcut over the guards. Read the inventory, cross the hoist opening and jump to Vara’s shelf. Drop back through the boards to reach the seals. The lift can carry Miloš back to the walk from below.
* The testimony, transfer order, second conversation with Ena, Olan’s loft and dry chapel road retain their conditions. Both postern handles share one outcome. The side discovery is a journal clue, with no extra quest requirement or item grant.

## Building and rendering

`src/architecture.ts` defines printable engravings, materials and closed relief outlines. Add a named cut with a unique ID, a forge material and explicit rows, including spaces. The optional outline is a convex perimeter in hundredths of the rectangular face. Place it with `relief(parent, key, x, y, z, width, height, strength, angle)` in local coordinates. Keep long runs split into short panels for culling and stable glyph pitch. Use `edging` with the actual collision bounds for stone coping or bolted timber. Do not apply bright coping to scenery.

`districtArt.ts` combines deep masonry, veined roots, gabled bookcases, drawers, tied rolls, cut bindings, censorship boards, trusses, a treadwheel and a reading desk. Structural meshes are merged by parent and material. The distant skyline moves slowly behind the vaulted middle distance. Foreground corbels stay high above the lane. The wood walk, lift and engraved fittings share transforms with their mechanisms. A narrow shadow at the coping follows grounded actors.

The reliefs use the existing Press and Foundry depth comparison, fog and lighting. The atlas packs taller patterns first and skips redundant reversed architecture. The only added geometry for a line of text is its supporting panel. No extra render target, glyph lights or pixel readback. World punctuation is quieter in stone shadow. The nearest three room lamps provide local lighting. Dust is restricted to the open window and cistern drips use a fixed set of meshes. Both respect the particles switch. Existing weather and foot ripple systems still handle shallow ground. Ambient paper rustle and cable tones use the ambience mixer.

Other districts reuse selected pieces. The Drowned Approach has barred recesses and vessels below the chains. The Lower Cisterns has water stains, drains, runoff and engraved wavelets on moving water. The city adds masonry to the gallery fronts. Siege barricades have split planks and iron bands, and the bell chamber has reinforced piers. The original fortress has its own floor builder. The shared coping is used on the later districts and training course.

## Saves and checks

The save format remains version 3. The partial archive flags are mutually exclusive in normal play and removed on success or reset. An older solved gate takes precedence. The folding walk, map discoveries and inscriptions use the normal persistent flag, room and witnessed lists. The hoist resets to its lower stop. Only unsupported archive ground items are reseated on the closest clear floor at their existing horizontal coordinate. Their instance IDs and ownership stay intact.

* Baseline 110 tests. Final 116 pass, including six added archive cases in `tests/campaign.test.mjs`. These run the movement code at 120 Hz, without ticking enemy AI. They cover the vault, slide, short mantle, stairs, chain launch and catch, closed gate, both directions, lift travel, checkpoints, wrong input, saves, transfer order, testimony and old drops. Typecheck and production build passed. Vite warned about the main bundle size, 922 kB minified.
* Chrome testing used the development area selector to seed prior progression. Keyboard events and fixed simulation steps took Miloš west to the Tollworks, back through the entrance, across the lower route with normal damage, through the postern to the Lower Cisterns, then back to the archive. No position edits during that traversal. Separate invulnerable runs crossed the upper route to the Bone Gallery and tested forced death on the rising lift. Respawn was at (80, -2), lift down, reading room still unlocked. A separate focused check read the charter, operated one catch, opened the journal and reloaded via Continue. The clue and first catch survived.
* The matched images below use fixed inspection positions in 1280 × 720 Chrome. The shelf now sits 0.25 units lower. Enemy poses vary. The reduced-effects views use 960 × 540, glow, particles and weather off, reduced flashes on. See [coarse](scale-9.png), [fine](scale-3.png), [daylight](daylight.png), [dust](open.png), [combat](combat.png), [lockups](region0.png), [cistern](region3.png) and [bell chamber](region5.png).
* Headless Chrome at 1280 × 720 averaged 6.85 ms between animation callbacks at x=60 and 6.99 ms at x=66 during guard activity over 42 callbacks each. The shared surface batch used 7,119 and 7,346 vertices respectively out of 48,000. Three repeated Tollworks to stacks inspections at 960 × 540 with shutters raised each reported 59 geometries, 9 textures, 13 programs and 15 scene children. These short samples measure browser callback cadence. They do not establish GPU timings or long-term memory behavior.

| View | Before | After |
| --- | --- | --- |
| Root Garth | [Before](before-hall.png) | [After](after-hall.png) |
| Catalogue Hall | [Before](before-shutter.png) | [After](after-shutter.png) |
| Great Stacks | [Before](before-stacks.png) | [After](after-stacks.png) |
| Book Hoist | [Before](before-hoist.png) | [After](after-hoist.png) |
| Vara’s shelf | [Before](before-gate.png) | [After](after-gate.png) |
| Reading room | [Before](before-reading.png) | [After](after-reading.png) |

## Remaining playtest

Listen to the new ambience, check combat balance when stopping to fight every patrol, complete Olan’s return and both endings from a fresh campaign, and test slower GPUs over a longer session. Static and stepped captures cannot establish smoothness throughout every camera pan.
