# The Siege of the Black Bell

The last district now begins with a battle for the headworks. The tender calls the First Bell black after the siege fires. Its bronze counterweight holds evidence about the locked houses below the tower. The new approach follows Radan’s court encounter and leads into the existing hoist, Sava duel, last folio, flood brake and ending decision.

## Crossing the fortress

Coordinates use campaign district 5, with the causeway at height 0. Read the plan at x6. All three routes meet at the drum refuge checkpoint at x61. You can change routes at the chains at x14.7, 34 and 54.

| Route | How to cross | Reasons to explore |
| --- | --- | --- |
| Catacombs | Descend the first chain or drop through the boards with Down + Space. Vent the tomb on the ledge at x21, close the mouth at x29, then pull the chain at x37. Climb out east of the water. | An armored guard carries the Burial maul. Read the numbered moulds near x48. A fully charged hammer opens the striped cache on the high shelf at x26. |
| Outer Galleries | Use E and W, then launch sideways from the chain. Jump from the ends of the broken spans. Catch the chains at x25.6 and x49.9 if needed. | Reach the archer and the lookout’s sabre. Jump to the winch at (44, 9.7) to lower a bridge. The sight line at (57, 8.65) reveals the Warden’s mechanism. |
| Main Gate | Pass the barricade and operate the wheel at x38.7. A second lever opens the gate from behind. | Cut the sling at x24 to drop the ram over x30. Its marked footprint can hurt either faction or Miloš. |

![A fight beneath the suspended ram](ram.png)

The Iron March warden holds the gate for the fortress. A Salt League hook guard wants the wheel. Only those two have the gate contest role. They can target each other inside the local encounter while Miloš is nearby. An unobstructed lane, height, camera visibility and the usual commitment rules govern attacks. Closing in can draw either guard’s attention. The target stays fixed during an attack. Neither can clear a boss or attack a witness. The March falchion is recoverable regardless of who defeats its owner.

![The tomb vent below the gate](tom.png)

## Refugee passage

Use E at x9. Read the stakes, choose a route for the families, or return without deciding. Opening raises the passage, extends a crossing, brings families to the shelter and admits one League guard on the road beyond the wheel. Barring secures the stair and leaves the families below waiting for the brake. The decision changes the journal, architecture and tender’s reply. The tender can also set down a buckler at x12.25. Neither route requires that gift.

![The decision before the crossing](choice.png)

## Counterweight Court

Entering the refuge releases the safety chain once. Vuk guards x64–81. Give his cleave room and punish the reset. At half health the drum slips. After a 1.15-second warning the left stage rises 2.48 units. Ride it over a floor strike, drop through it, or use the opposite ledge. Jump the marked floor attack, parry or avoid the hook and stay clear of the axe. The floor remains traversable under the stage. The lift uses normal rider checks and stops for blocked riders.

Retry restores the unfinished fight, equipment, stage and health. Resolution opens the headworks grille and leaves the Counterweight pavise at x75.5. Read the household list in the journal. Strike the coupling at (98, −3), ride the cage and reach the bell landing at (123, 8.5). Sava guards the high walk at (139, 8.5).

![Miloš riding the raised stage](lift.png)

## Weapon techniques

| Family | Activation | Result |
| --- | --- | --- |
| Mace | J within 0.55 seconds of a successful Q parry | Short return that can break a frontal shield during the stagger. |
| Sword | Evade an actual hit with Shift, then J within 0.55 seconds | Narrow advancing thrust. An early press waits for the dash to finish. |
| Spear | Hold Q for 0.35 seconds on the ground, then J | Planted thrust. A closing enemy more than two units away takes two extra damage before defenses. |
| Great hammer | Hold K at least 0.70 seconds, then release | Breaker with extra recovery. Pressures shields and can open the striped cache. |

Techniques use the attack timeline, facing, interruption, swept collision, single-hit set and recovery. The attack window ends protection from holding guard. Ordinary heavy attacks can still charge and release during a dash.

## Inventory and ownership

![The 4 by 3 pack and comparison panel](../inventory/compare.png)

- **I** pauses play. Click or press Enter to pin. Hover or use arrows to compare. Select Equipped for a ready slot or shield baseline. See [Arms & supplies](../inventory/README.md) for comparisons, favorites, sorting and movement.
- **E** inspects a physical pickup. Take it, leave it, or replace a packed item when full. Replacement puts the outgoing piece at the exact pickup position. **W + E** favors a nearby chain over loose gear.
- Twelve backpack slots exclude ready weapons I and II, the shield and the two-charge linen pouch. Equip, pack or drop the selected piece when grounded with free hands. **R** switches populated slots. Dropping an active weapon selects a remaining usable one. The last weapon stays with Miloš. A drop needs clear permanent footing. Move away from doors, objects or other loot if the action is unavailable.
- The pouch can start the same dressing as **H**. Applying it takes 0.86 seconds after play resumes. A hit before completion costs no linen. Later hits cancel remaining recovery. The Chronicle, quest log and evidence stay in **Tab**.
- The bridge blade, Watch Gallery spear and Tare Loft shield remain at their established sites. Branik leaves a spare heater at his post, including when he yields. Vesna leaves a hammer by the freight cage. A surrendered knight’s displayed sword stays with his encounter.
- Seven selected guards carry named pieces across the Approach, Cloister, Cisterns, City and siege. Each has one persistent source ID. Its owner stays defeated after the drop. Other ordinary patrols can respawn. The authored blades and hammers exchange guard pressure for recovery time. The forged shields vary strain, parry timing and movement.
- Campaign save version 3 now contains kit version 2. A piece has one ID. Backpack contents are computed from carried IDs minus equipped IDs. Ground records include district and position. Moving an item never regenerates its source. Uncollected rewards and replacement drops persist. Legacy kits retain legal slots, standard linen limits and known gear. Excess pieces appear under Reserve for retrieval when a slot opens. Nothing can be deposited there. Older saves already past the drum retain passage through the gate.

## Training and verification

Open Training Arena and press **Tab**. Choose a family drill, Reset loan kit, Inventory drill · Compare & exchange, or Solo · Chain sentinel. Family drills load the weapon and a suitable partner. The inventory drill supplies comparison pieces and two ground items near the yard. These practice presets replace temporary equipment. No session inventory or solo results enter the campaign.

The automated suite covers ownership, exchange rollback, migration, checkpoint restoration, route flags, faction loot, the hammer cache, the rising stage and techniques. Chrome checks used keyboard events, DOM control activation, developer positioning and fixed simulation steps. The three traversals used invulnerability for navigation checks. A separate starter-kit fight defeated Vuk. A forced phase change tested the rider and supplied the stage capture. The inventory was inspected at 1280×720, 1024×650 and 900×580 during development. Three solo resets settled at 56 geometries, 8 textures, 9 programs and 55 scene children in the sampled build.

These checks do not establish difficulty across loadouts, hardware frame rate, every display combination or continuous progression through both endings. For a manual follow-up, carry a full pack from the city, finish each approach without invulnerability, backtrack to retrieve a displaced piece after a browser restart, and check both ending choices after Sava.

All icons are original inline SVG paths. Pickup models, the lifting drum, ram and siege architecture use local procedural Three.js geometry. The attachment informed the layout. The images above are downscaled Chrome captures from this project.
