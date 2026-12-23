# Articulated glyphs and combat feedback

The [engraving guide](../iron/README.md) covers the current solid renderer and updated gallery. This earlier guide records the motion system and previous character art.

[Before clip](before.webm) · [After clip](after.webm) · [Before charge](before-load.png) · [After charge](after-load.png)

The silent canvas recordings follow the same keyboard sequence at the Hoist Gallery. Hold K, dash right and release K, tap J, then jump back. They use the gameplay camera at 1280 × 720. The rain, frame cadence and exact input ticks can differ.

## Art and rig

Both campaign and Training Arena use the same Three.js rig and instanced plate pass. The changes are cosmetic. Combat, collision, AI schedules, saves, owned items and equipment stats still come from the existing simulation.

* In [plates.ts](../../src/plates.ts), edit the fixed-width printable ASCII rows of `head('player', …)` for the helmet or `arm(…)` for a weapon or shield. Spaces are transparent. Keep the ID, row widths and leading spaces. A pivot or anchor uses cells from the top left. Horizontal pitch is 0.71 of cell height. `validate` checks rows, metrics and point bounds. Named fittings inherit the base anchors. Two-handed tools have a second socket named `support`.
* Existing breastplates and surcoats split at the belt. The gorget, shoulder plates, sleeves, elbow patches, cuffs, hands, greaves and boots overlap at joints. The helmet, chest and weapons remain rigid. Only the transforms of the yoke, lower cape and skirt follow movement. [Rig.pose](../../src/rig.ts) solves the legs and off arm as two rigid links, including shoulder travel to reach the forward grip. Climbing puts the tool on a back sling and retargets hands to the chain or ledge. The solver clamps beyond reach. Extreme ledge positions can leave a small gap.
* [Press](../../src/press.ts) packs each colored part in both directions. Reversing the cell order and swapping directional punctuation keeps letters upright in the reflected rig. The same depth-tested plate pass draws the articulated parts and effects after the world ASCII pass. Below 620 pixels of viewport height the shader gradually increases stroke contrast and sharpness. There is no per-glyph scene object or pixel readback.
* [PersonRig](../../src/personRig.ts) gives Mara a moving awl and Sister Ena prayer beads. Ena is the existing name and ID in this campaign. Their gestures have different tempos, with extra motion while speaking.

## Changing a pose

Edit the relevant four rows in `swings` in [motion.ts](../../src/motion.ts). The rows describe preparation, load, first active contact and follow-through. Columns are hip travel and dip in world units, then chest tilt, upper arm, elbow and absolute weapon angle in radians. For example, change the second row of `crush` to adjust the loaded mace. Check the visor and both facings. `floor` is separate from the standing hammer attack because the cutting edge needs to reach ground on the first live tick.

The sampler reads `stats(attack)`, including named equipment recovery. Commitment starts in the last 17% of free windup. Holding a heavy or descending with a falling strike parks the load. Full charge uses the existing 0.54 s threshold. On release the simulation can advance straight to the live frame. Recovery eases back into the current stance. The pose never advances the attack clock or modifies its hit set.

Distance drives a 2.32 unit stride. On the supporting half-cycle the boot counters root travel, subject to leg reach. A second pass layers jump, landing, guard and archetype stance. The attack controls the upper body while a dash adds propulsion through hips and feet. Death, surrender, injury, binding and occupied climbing hands suppress attack posing. The shield recoils on a confirmed block. An intercepted enemy sword recoils for that specific attack. The two cloak sections settle at 11 and 6 per second with bounded angles.

## Effects

[Impressions](../../src/impressions.ts) resolves authoritative cues from [District](../../src/district.ts) and [main](../../src/main.ts). To tune an effect, edit its `motif` entry and the corresponding center and fragment rows in `plates.ts`. Arguments after the palette are lifetime in seconds, debris count, speed, downward acceleration, scale, origin, depth and reduced-flash gain. Emission uses body or contact coordinates and a deterministic directional fan. A parry uses a radial cross. Stone, planks, bare targets and armor have different fragments. Rim, faceplate and shaft fragments follow equipment outcomes. Dash, skid, slide, wall kick, chain release, landing and plunge use separate contact cues.

One pool recycles 72 impact and debris stamps. Each attacking rig can reuse seven trace stamps. The `paths` table sets glyph ID, lifetime (65–82 ms) and spacing for each weapon. Samples come from the transformed tip, during the live phase, within attack bounds and with a clear line through terrain. Motion below 0.025 units skips emission. Brief remnants fade through recovery. Interruption, reversal, equipment change, large displacement, actor removal, particle disable and world reset clear history. Compact glyphs can overhang the sampled point slightly.

The simulation still controls hit stop. Ordinary contacts use 38 ms and major reactions use 67 ms, quantized to the existing fixed steps. Shake amplitude is separate. Freeze and pause withhold elapsed simulation time from pose dynamics, camera follow, particles and ripples. Reduced flashes attenuate emissions and suppress weapon brightening. Turning off particles removes the accents and trails while preserving defensive tells and charge state.

## Preview

Run `npm run dev`, press F4 and open **Plate gallery**. Pick a pose other than **plate** to assemble an actor. Choose a weapon, shield, actor, facing, palette, optional impact, joint overlay and close or 720p scale. Soot and lit backgrounds isolate the silhouette. Campaign uses the current scene behind the preview. Select a speed for looping playback. **Restart** starts at tick zero and **Step 1/120** pauses and advances one fixed tick. **Export plate** saves the selected definition. The gallery has its own renderer and effect pool and releases them on close. Use the paired clips for comparison with the previous rig.

## Verification

* Baseline suite had 92 tests. `npm run typecheck`, `npm run build` and all 102 tests passed after the changes. Vite warned about the 878 kB minified JavaScript chunk (257 kB gzip). New checks cover finite joint solves, planted foot travel, high refresh interpolation, frozen and settling cloth, hands in both facings, named fittings, climbing and interruption priority, live trace limits, cleanup, bounded effects, sword deflection and the lowest inked cell of the armiger and Vuk slam throughout the active window.
* Headless Chrome ran real keyboard input in the arena with developer positioning between cases. Checked turning, stride, jump, landing, [chain grab](grab.png), [directional launch](launch.png), a [dash release](contact.png) with 0.18 s of dash remaining and a confirmed [broken shield](shattered.png). Switched the practice loadout and released charged [sword](strike-sword.png), [spear](strike-spear.png), [hammer](strike-hammer.png) and [mace](strike-mace.png) attacks. The guard instructor [parry](parried.png) staggered the instructor, [block](blocked.png) gave 1.55 strain and left health at five, and unguarded hits produced [injury](hurt.png) and [death](dead.png).
* Inspected [Mara](mara.png), [Ena](ena.png), [waterworks](water.png) and [Vuk](vuk.png) in campaign scenes via developer navigation. World cell sizes ranged from 3 to 9 with glow off. Also inspected a [900 × 506 resize](small.png) with reduced flashes and particles off, [joint overlay](hands.png), [left-facing thrust](thrust.png), [Vuk's slam](slam.png) and [campaign backdrop](backdrop.png). Both 3.8 s WebM files decoded through the end in Chrome.
* Five arena resets held at 24 geometries, eight textures, nine programs and 15 direct scene children. Six named encounter restarts held at 171 geometries, eight textures, 12 programs and 21 direct scene children. Short requestAnimationFrame samples averaged 6.92 ms over 50 callbacks at the arena reset and 6.88 ms over 80 at court. These numbers measure browser callback cadence on one machine. They do not establish GPU time, peak encounter throughput or long-session memory behavior.

## Remaining checks

The browser run used selected locations and animation samples. No full campaign replay or audio review was performed. Long weapons can overlap adjacent figures or scenery in close quarters. The small preview uses the same world scale as gameplay but a narrower crop. For a longer manual pass, repeat backward dash releases against walls and on moving decks, mantle with each long weapon, interrupt a charge with a hit, and compare slow and fast displays during a full boss fight. Check shield and helm fragments with reduced flashes separately from the particles-off case.
