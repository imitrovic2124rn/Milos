# Arms and the flood watch

The [siege chapter guide](siege/README.md) covers the current grid, physical rewards, techniques and fourth boss. Captures on this page show the earlier equipment pass.

Miloš begins at Bridgehead with the Watch mace, Rope buckler and two linen dressings. Read the surgeon’s tag at (9.6, 0) on the Drowned Approach. Coordinates here are world positions (x, y) in each district. The encounter notes contain story spoilers.

## Using the kit

Press **I** to pause and inspect a weapon’s light reach and recovery, or a shield’s posture cost and parry window. Assign a weapon to I or II. A diamond marks the active slot. **R** switches between populated slots. Release a held heavy before opening the kit. Switching requires free hands on the ground and cannot cancel an attack, recovery, stun, guard, dash, dressing or traversal. Pickups never change the active weapon. **Tab** keeps quests, testimony, map and folios together.

Use **J** or left click for light attacks and follow-ups. Run into the first cut to carry momentum. **K** or right click commits to a heavy, charges when held and plunges when airborne. Charge and release can overlap a **Shift** dash. Face incoming threats and hold **Q** to guard, or time the press to parry. Guarding repeatedly builds posture pressure. Move out of a raised cleave or floor strike.

![Loaned equipment in Training](encounters/kit.png)

| Weapon | Where to find it | What changes |
| --- | --- | --- |
| Watch mace | Starting weapon | Deliberate overhead. A full charge can split a raised shield. |
| Bridge sword | Drowned Approach, broken lintel (28.23, 0.75) | Quick returning cuts and a precise heavy thrust. Low guard pressure. |
| Gallery spear | Drowned Approach, Watch Gallery (90.6, −5.8) | Long horizontal point with a blind spot in close quarters. Step out or plunge. |
| Sluice hammer | Inspect the hammer by the freight cage after Vesna | Heavy stagger and fitting damage. Slow recovery, slower committed movement and shorter committed dash. |

Use **E** to inspect a physical weapon or shield and choose Take. The two heavy pole weapons stow the shield automatically. Returning to the sword or mace restores the chosen shield.

| Defense | Source | Posture cost | Parry | Held guard |
| --- | --- | ---: | ---: | --- |
| Rope buckler | Starting shield | 124% | 154 ms | Fast movement. Parry or jump sweeps. |
| March heater | Inspect the spare heater after Branik, including surrender | 100% | 115 ms | Balanced guard that covers low sweeps. |
| Freight pavise | Tollworks, Tare Loft (87.7, 10.3) | 77% | 78 ms | Can brace a rush. Slowest guarded movement. |
| Haft guard | Spear or hammer | 134% | 93 ms | Parry or avoid bolts and rushes. Shield bonuses are suspended. |

**H** starts a vulnerable 0.86-second dressing on safe ground when hurt. Damage cancels application without spending linen. Completion spends one charge. Each of the next two 0.82-second intervals restores one health, capped at five. A hit ends the remaining ticks. Dressings cannot stack. Changing checkpoints or retrying replenishes two charges. New checkpoints also restore health. A field salve replaces one missing dressing or heals directly if the kit is full and Miloš is hurt. Patrols drop no linen.

## Campaign encounters

### Ser Branik at the Drowned Approach

The Watch Gallery ledger points to the lower gate hall. From the wayshrine at the chain foot, clear the patrol before crossing the posts near (101, −11). Branik alternates cuts and a shield rush. Pressure on his guard or a prolonged exchange brings out counters and a cleave. Break the shield and reduce him to two health or less to hear him yield. Use E for his testimony, release or a renewed fight. His countersign still helps with Iven. The lining’s press slip corroborates Folio I’s dates even if he falls. Clear the gate detail and operate the courtyard lever.

![Branik preparing his rush](encounters/march.png)

### Vesna, Sluice Executioner at the Tollworks

The mill instructions explain the channel floor. From the mill step (43, 0), route the wheel and descend to (55, −2.4). Jump the amber line or use the raised walks. The long hammer reset leaves time to punish. At half health Vesna opens with a hook, extends the floor strike and adds a cleave. Her tally records parish flour used as lift ballast while the Salt League claimed the wards were empty. Compare the debt roll in Folio II. The freight cage needs both the routed wheel and the cleared guard.

![Vesna telegraphing the floor strike](encounters/mill.png)

### Marshal Sava at the First Bell

Ride the headworks hoist to the bell landing (123, 8.5). Hear the order on the approach to (139, 8.5). Read Sava’s retreat before the counter. At half health he switches to low sweeps, a cleave and a returning counter. His new order repeats the three strokes Miloš was told to sound in the original disaster. Compare Folio IV, collect Vara’s final leaf, break the hammer latch and set the brake. The six folios and the brake still govern both endings. Radan’s recurring encounters retain their own outcomes.

![Sava on the high walk](encounters/sava.png)

## Training and persistence

Open Training Arena and use **I** for the full loaned kit. **Tab** offers switching and wound practice, restoration, invulnerability, reset and the isolated March shield, Wheel striker and Bell blade encounters. The yard retains individual drills including rush, sweep, slam and counter. The isolated fights use combat aliases, omit campaign witness choices and never award campaign gear.

The existing campaign save envelope stays at version 3. The nested kit now uses version 2 with owned IDs, ready pair, active slot, shield, charges and standard capacity. The decoder reads campaign versions 1–3, validates IDs and slot ownership, deduplicates gear and bounds charges. Saves without a kit get the baseline and earned guardian rewards. A legacy save with Folio II or at the warehouse checkpoint gets credit for Vesna to avoid sealing a completed route. Existing Branik outcomes and captain flags track resolution. Intro flags suppress repeated warnings. A retry rebuilds the district and discards unfinished attack, hazard, dressing and phase state.

The item data is in src/kit.ts, timelines in src/combat.ts and patterns and journal records in src/bosses.ts. The new models and poses use local procedural Three.js geometry. The captures above are downscaled Chrome gameplay frames from the developer build at 1280×720, positioned and stepped for inspection. No external asset downloads are required.

## Verification scope

The automated suite covers attack timing and swept hits, equipment pressure, shield suspension, interruption, save migration, one-time rewards, phase changes, checkpoint reload and isolated practice. Scripted Chrome checks exercised the four weapons, the three original campaign encounters with starter equipment, surrender, retry, discoveries and repeated practice transitions. Three sampled solo cycles returned the same renderer counts (47 geometries, 8 textures, 8 programs). This is a resource check, not a frame-rate benchmark.

Remaining playtest work includes a continuous campaign run through both endings, human difficulty tuning across the different loadouts and a hardware performance pass. Representative checks at cell sizes 3, 5 and 9 do not cover every pose and display combination.
