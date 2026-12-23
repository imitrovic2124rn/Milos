# The Black Bell under tension

[Before](tension-before.png) · [After](tension-after.png) · [Short silent gameplay capture](causeway.webm)

The first two images use the same west entry, viewport, camera and default settings. The video captures the game canvas during a run from the causeway to the first cradle. The HTML HUD and audio are separate.

## Playing the section

Complete the claimant's folio at the court balcony, open the service postern and take the east road. The same causeway leads back to the city. The Black Bell remains the First Bell.

**Learn** at the causeway and main gate. The rope shelter saves a checkpoint at x12.5. Read the diagram at x18. Stand on the wooden deck and use the lever at x19.7. Its stone descends as you rise. Either landing reverses it. The chain at x14.7 remains an independent route. The duelist patrols the east lip.

**Apply** the mechanisms along three connected paths.

| Place | Action and consequence |
| --- | --- |
| Ram sling | Pull the rope at x21 to draw the gate detail under the ram at x30. Cut the sling at x24 from outside the pennants or take the gallery around the detail. The ram can hurt Miloš too. |
| Sealed stair | Read the evacuation drawing by the ram at x27 and examine the bronze pegs at x35.2 in either order. Journal clues and optional leads point to the square latch at x36.8. It restores three permanent flights over the portcullis. The wheel and reverse lever remain independent. |
| Outer galleries | Pull the rope at x29.4 to draw the crossbowman west. Cross the breaks by jumping or use the chains. Lower the old return bridge at x44. |
| High tally | Climb at x22.8 and jump right from the top. Grab the short chain at x28.4 in flight with E. Climb and launch onto the ledger platform at x33 for Mara's evacuation record. Misses land on lower routes. |
| Catacombs | Descend through the west boards. Read the sequence, vent at x21, close the mouth at x29 and pull the bone chain at x37. An error resets only the sequence. |
| Empty cistern | Draining the tomb fills the return bucket and raises the inspection cradle. Jump from the step to the cradle and then the ballast scale at x49. The bell near x42 draws the spear patrol east. |
| Outfall landing | Climb out at x54. The runner marks at x46 teach the crossing. Hold K until three teeth appear, dash with Shift toward the pin at x59 and release K during the dash. The span behind you stays down. Any weapon can release the pin. |

**Master** the drum. Cross the refuge on either level to save on safe ground below. During Vuk's second phase the left stage rises after a warning. His ground slam has a toothed floor tell and lifts the right deck on impact. The right deck returns after 2.4 seconds. Jump the initial wave before using that deck. Existing health, recovery, reward, headworks coupling, hoist, Sava fight, flood brake and ending requirements remain in place.

Ring a local bell by striking its body or pulling its rope. Both use the same seven-second cooldown, sound cue and bounded patrol hearing. Walls, vertical separation and patrol limits still matter. A bell never opens a gate. Nearby attackers reserve space around a commitment and ranged attacks require room to see their tell. The original search, faction rivalry and shield support behaviors remain active.

Training keeps its separate kit and world. The guided chain transfer and moving charge drills use the new figures and charge signal. Try the extra dash pin at x69, the rope and bell at x79.6 and x85, and the reversible deck at x86. Select Vuk for both stage movements.

[Cradle](cradle.png) · [Stair](stair.png) · [Vuk](vuk.png) · [Mara](mason.png) · [Sister Ena](sister.png) · [Equipment](kit-plates.png)

## Editing a model

Open src/plates.ts. Each plate has a stable ID, rectangular strings, cell height in world units, depth, a pivot and named anchors. Coordinates count cells from the upper left. Cell width is 0.71 times height. Leading and trailing spaces matter. Escape a backslash as two backslashes in source. The validator runs on registration and rejects duplicate IDs, ragged rows, non-printable characters and out-of-bounds anchors.

* Edit head('player', ...) to change the closed visor. Keep the neck at bottom center. The dent variants preserve crest identity. Edit surcoat rows for breast and hem marks without moving the arm sockets.
* Edit arm('sword', ...) for the blade and guard or arm('heater', ...) for the outline and boss. The last argument locates the grip vertically. Named fittings use die to replace specific rows. Keep the corresponding ID in kit.ts. Appearance has no authority over stats or ownership.
* In press.ts, ink maps characters to four palette entries. The left version reverses cell order and swaps directional punctuation. Reversed atlas coordinates compensate for the negative joint scale so letters stay readable.
* In rig.ts edit the angles in pose for the desired move. Attack phases use combat stats. The dash offset composes with the upper-body windup and release. The grip descends from the cuff, the shield follows the rear grip and the weapon tip drives trails. personRig.ts animates conversational figures. Collision remains in the body simulation.
* In development use F4 → Plate gallery. Choose a plate, facing, ink, actor, pose, close or 720p scale and ground. Select a weapon or shield to try it on the player. Damaged and broken default to a warden. Select the spear actor to inspect disarming. Export plate saves a JSON reference. Edit source rows and rerun tests to change the game.

[Hammer](release.png) · [Spear](stride.png) · [Sword](dash.png) · [Dash cut at 720p scale](dash-cut.png) · [Heater](heater.png) · [Pavise](guard.png) · [Damaged](damaged.png) · [Broken](broken.png) · [Disarmed](disarmed.png)

## Rendering and state

Stamp is a transform with a plate ID. Press caches outlined glyph rows on a shared 2048² mipmapped atlas and draws visible parts in one instanced batch after the world shader. It compares fragment depth to the world depth texture. No proxy body goes through luminance conversion. World cell size and glow are independent. The batch caps at 2048 parts and repacks the visible set if an atlas fills. There is no pixel readback. Drops and SVG text previews resolve the same instance ID. UI fonts and the atlas use browser monospace fonts, so stroke weight can differ.

The existing mesh batches build the stair scar, arch framing and pulleys. Deck height drives sheave angle and opposing stone travel. Contact deflects hanging chains with a bounded damped motion. The cloak settles with speed. Wet stone and the drained floor use the existing disturbance system. Impressions reuses 28 stamps for short arcs, tension, splinters, dust, ripples and combat responses. Particles can be disabled. Reduced flashes suppresses the weapon intensity pulse.

Save version 3 and kit version 2 are unchanged. Registered fixture, room and checkpoint IDs feed the existing decoder. New evidence, rescue-stair, runner-span, tomb-dry and checkpoint outcomes persist. The cradle switch, bell cooldowns, combat stages and partial puzzle progress stay local. Rebuilding the district restores permanent decks from flags and resets the fight. The existing Vuk reward uses the same physical tower:warden instance. Neither optional challenge grants a stat bonus or inserts equipment into a full pack.

## Checks and remaining playtest work

The baseline was 81 tests and a clean typecheck. Run npm test, npm run typecheck and npm run build. The 92-test suite covers registration, facing, weapon attachments, the court road, lower and upper traversal, wheel and stair crossings, moving charge release, evidence order, bell cooldowns, mid-lift reload, boss stages and retries. The route tests drive movement at 120 Hz with combat simulation isolated. Encounter tests exercise combat separately. The browser used development area selection and positioning for visual inspection. The clip is a local movement sample.

Chrome checks included both facings, bright and dark previews, damage, all weapon and shield families, inventory, 1080×720 at cell 9 and 1440×720 at cell 3 with glow disabled. A short headless Chrome sample at 1280×720 in Vuk's court averaged 6.8 ms between 30 animation callbacks. The renderer reported 172 geometries, eight textures and nine programs after the scene checks. GPU timing and sustained performance were not measured. Vite warns about the main bundle exceeding 500 kB.

Still check a continuous campaign with live patrols, every difficulty and baseline Vuk loadout, death during an active slam, both final decisions, long-session atlas churn and audio mixing on real hardware. At small viewport heights fine punctuation can soften. The gallery exports definitions and has no in-browser row editor.

## Design notes

The [Celeste developer page](https://www.celestegame.com/) informed the short, authored movement tests and nearby retries. The [Animal Well developer page](https://www.animalwell.net/) informed the layered clues and reuse of objects across routes. Models, writing, geometry and mechanisms were authored for this campaign.
