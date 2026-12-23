# Vesper Underwater

Miloš, a knight who served at Veyr’s flood-bell, returns to recover the Chronicle of the Nine Rivers. Six surviving folios connect the founding agreements, the Great Drowning, and the claims of the powers now occupying the kingdom.

[Watch routes, optional crossings, map controls and verification](docs/watch/README.md)

[ASCII Model Lab · F4 in development · live rigs and equipment](docs/model-lab/README.md)

[ASCII art direction, matched Pressure Walk views and gameplay clips](docs/ascii/README.md)

[Solid engraved characters, paired captures, editing and checks](docs/iron/README.md)

[Locomotion tuning, transition rules, practice routes and matched clips](docs/locomotion/README.md)

[Articulated characters, combat effects and before/after recordings](docs/motion/README.md)

[Authored ASCII figures, Black Bell routes, gallery and checks](docs/tension/README.md)

## Run locally

Use Node.js 22.12 or newer, a desktop browser with WebGL 2, and a keyboard. Open the address Vite prints. In PowerShell, use `npm.cmd` if script execution blocks `npm`.

```sh
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm run preview
```

See [Arms & supplies](docs/inventory/README.md) for the comparison controls, protected favorites, pack layout, ground exchanges and training drill.

See [The Siege of the Black Bell](docs/siege/README.md) for the three approaches, physical loot, grid inventory, technique drills, boss and refugee passage. See [Arms and the flood watch](docs/arms-and-bosses.md) for equipment locations, combat tradeoffs, guardian encounters, save migration and gameplay captures.

## Controls

| Action | Input |
| --- | --- |
| Move | A / D or Left / Right |
| Jump / mantle | Hold Space, and move toward a reachable stone edge to mantle |
| Vault / wall kick | Tap Space while running toward marked low coping, or press into a braced pier and tap Space while airborne |
| Slide | Ctrl while running on the ground |
| Climb a marked chain | E to grab, W / Up and S / Down to climb, Space to jump away, E to release |
| Directional chain jump | Left or Right + Space launches diagonally, Space alone goes up, Down + Space drops |
| Inspect a drop | Hold S or Down at a grounded lip |
| Drop through marked boards | S or Down + Space |
| Light attack | J or left mouse, press again as the first swing recovers |
| Heavy attack | K or right mouse, hold to charge and release to strike |
| Falling strike | K or right mouse while airborne |
| Directional grounded dash / dodge | Shift with a direction, or Shift facing forward. Charge or release any weapon during the dash. |
| Equipment | I pauses play. Hover or use arrows to inspect. Click or Enter pins. F marks a favorite. Tab reaches actions. |
| Physical gear | E to inspect, take, exchange or leave. Drop through the inventory. |
| Change ready weapon | R while grounded with hands free |
| Bind wounds | H while hurt and free to act on the ground |
| Guard / parry | Hold Q facing the threat, or press just before impact to parry |
| Use, talk, read, or travel | E |
| Journal and discovered map | Tab, then M to mark a visited room |
| Pause / resume | Escape |
| Advance a conversation / retry | E, or use the focused menu button |

A raised hook bypasses ordinary guard and can be parried. Crossed marks announce strikes or smoke to evade. Cracked locks and scored counterweights respond to the mace. Brass-marked boards can be passed through from below and dropped through from above. Deep water exhausts Miloš if he stays submerged.

## Campaign

| Area | What to look for |
| --- | --- |
| The Drowned Approach | The broken bridge, the chain shaft, the Iron March’s courtyard gate, and Vara’s postdated notices |
| The Tollworks | Salt League sluices, a freight cage, and Vesna’s grain tally on the way to the debt roll |
| The Veiled Cloister | [Catalogue Hall, the Great Stacks and the book hoist](docs/archive/README.md), two physical seals, and Sister Ena’s witness record |
| The Lower Cisterns | The relief pipes, the old waterline, and the order carried out at the bell |
| The City of Claimants | Rooftop and street routes, a hanging bridge, and Captain Radan’s sealed instruction |
| The Siege of the Black Bell | Three routes to the Counterweight Warden, the original bell, Marshal Sava, the flood brake, and a decision about who keeps the record |

The journal contains recovered folios, witnessed clues, the current objective, and the districts and rooms Miloš has found. Both endings require the six folios and a closed flood brake.

### Upper routes and encounter placement

| District | New route | Encounter below or beside it |
| --- | --- | --- |
| Drowned Approach | Follow the brass chain to the Watch Gallery and its ledger, then drop back into the hall. | Two wardens hold the vault while a spear threatens the approaches. The first bridge warden still teaches the basic shield fight. |
| Tollworks | Climb from the freight cage to the Tare Loft and descend the warehouse steps. | A hook guard contests the approach to a crossbowman. The lower store still needs the mill diversion. |
| Veiled Cloister | Transfer between the catalogue chains, lower the bindery walk and cross the Bone Gallery to the book hoist. | A hammer armiger and spear guard the lower stacks. The seals still open the archive. |
| Lower Cisterns | Climb the Lime Walk after draining the basin. The upper ledge holds a line keeper’s salve. | A warden and armiger cover different parts of the basin floor. |
| City of Claimants | Use the covered Tax Loggia above the street or stay on the higher roof route. | A duelist controls the street. A crossbowman on the loggia can take the open stairwell drop if he sees an approach there. |
| First Bell | Cross Hammer Walk above the headworks coupling, then drop to the cage. | The armiger covers the lower passage. The coupling still powers the hoist. |

Discovered upper routes appear in the journal map. District transitions, checkpoint identifiers and story gates are retained. Version three reads earlier campaign saves. A captured checkpoint resumes on its original landing after an update.

## Encounters and discoveries

- In the Broken Approach, march through the barricade or strike the hoist catch from the west. The red pennants mark the falling load’s footprint. Its impact can stagger the patrol and can also hit Miloš. The catch stays released after a checkpoint reset.
- Iron March spears stay behind nearby shields when they can share a lane. Salt League crossbowmen hold the freight gallery, and hook guards retreat toward their post. Quay and cloister bell ropes draw nearby patrols toward the bell. Lamp Keepers also investigate close footsteps and impacts. Walls and height limit what enemies hear, and searches expire. Pale duelists can adjust their next attack after seeing the same attack family repeatedly.
- Nearby enemies sharing an open lane limit their commitments to one melee move and one aimed shot at a time. Allies in the lane can block a commitment or intercept a bolt. A support fighter can reposition while the frontline recovers. Distant unengaged enemies outside the camera view suspend their updates until approached.
- Folio II identifies the three-cut crank in the drained Tollworks. The crank physically raises the public overflow walk. After Folio III, the pressure walk carries Nera’s marks and the archive holds a transfer order. Discovered clues appear in the journal.
- Mara can use the masons’ rooftop survey to lower a permanent street scaffold. Sister Ena’s optional story follows Olan’s transfer order to the drained chapel. The released survivor can take the dry stair to the archive, where Ena opens the reading loft. Both stories are optional.

### Breaking defenses and hearing witnesses

- Frontal blows against a raised shield strain both the shield and the guard. With the Watch mace, three light contacts, a light and an overhead hit, or one fully charged hit can shatter the shield. A disarmed Warden still has a sword and closes more aggressively.
- Punish a spear’s recovery or stagger with an overhead strike. The haft takes the blow instead of the knight’s health. A snapped spear gives way to a short blade and a closer approach. Captain helmets absorb one damage from overhead blows while fitted. After a helmet breaks, subsequent overhead blows gain one damage. The strike that breaks it still meets the armor.
- Ser Branik and Captain Radan can yield when their designated equipment is broken and they are down to two health or less. The knight drops out of combat and kneels. A stored swing cannot execute him. Once he settles, use E to hear his account, release him, or explicitly confirm a renewed fight. The journal names each source and distinguishes claims from the documents. The campaign can continue without either testimony.
- Branik’s countersign persuades Iven to lower a freight walk above the Tollworks patrol. Nera’s marks reveal the inspection pin that releases a catwalk in the drained cisterns. At Restoration Court, show Radan the signed flood order before entering the duel to make him leave the claimant’s packet in reach.
- Radan challenges Miloš beyond the first gate hall and yields alive. In the cisterns, he can hold the ratchet while Miloš releases and rides the maintenance cage. At court he opens differently, and the mantle and any helmet damage from the first encounter carry forward.

### Special attacks

| Opponent | Tell and commitment | Counterplay |
| --- | --- | --- |
| Shield Warden | Sets the shield low before a short rush that ends at walls or unsupported ground. | Jump clear, dodge past, or parry. A charged frontal strike can break the shield during the brace and remove the rush. |
| Spear Sentinel | Raises the tip when Miloš approaches in the air. A missed or recovered thrust may set up a separately telegraphed low sweep. | Land short or get behind the committed thrust. Jump the sweep, guard, or parry. Overhead hits during exposed tells or recovery can snap the spear and leave the sentinel with a short sword. |
| Armiger | Raises the hammer and marks the floor before striking. The impact stops at the end of continuous stone or at a wall. | Jump or move beyond the marked ground. The impact bypasses guard and parry. The armiger recovers slowly and its helmet can break under overhead hits. |
| Crossbowman | Aims along the observed line, releases a traveling bolt, and visibly reloads. Can move to another reachable firing post after two shots. | Break the firing line with cover, change height once aim settles, or close during the reload. |
| Pale Duelist | Steps backward before committing to a longer counter. | Let the retreat finish, bait the swing, and punish the recovery. The retreat ends at walls and ledges. |

Specials use the existing stagger and damage rules. Guards react to visible movement, lose sight around solid cover, and search from their last known point. Ordinary foes without persistent loot reset on retry. Recorded witness and captain outcomes persist.

### The First Bell during the siege

The tower starts dark, gains lamps after the Tollworks folio, and moves its hoisting chains after the signed flood order. The claimant’s instruction advances it to warning. The Siege Causeway triggers one test stroke and the tender comments on it. The flood brake stills the machinery and leaves one dim lamp. These changes follow milestones. Exploration carries no time limit.

## Systems and saves

- `campaign.ts` and `level.ts` author the physical routes, encounters, and interactions. `district.ts` manages the active scene’s collision, lifts, hazards, and world state. `districtArt.ts` builds the district silhouettes, and `fortress.ts` supplies the original approach.
- `player.ts`, `collision.ts`, `combat.ts`, `enemies.ts`, and `rig.ts` run weapon attacks, movement, defense, opponents, and articulated figures. The game simulates at 120 Hz and interpolates the visible bodies.
- `render.ts` retains the orthographic Three.js render target and fullscreen colored-ASCII shader. An optional half-resolution mask uses the scene depth buffer and the explicit emphasis categories in `emphasis.ts`. The same glyph grid resolves the scene and its halos. Area transitions dispose the old district’s meshes.
- Settings include ASCII cell size, brightness, glow intensity (including Off), Reduced flashes, screen shake, and mute. Reduced flashes disables distant lightning and softens impacts and the full-charge accent. Poses, weapon tells, and baseline armor contrast remain readable with glow off. Browsers without half-float color targets use the baseline ASCII image.
- `plates.ts` defines anchors and effect glyphs. `spatialKit.ts` registers extruded character and equipment models. `spatialBatch.ts` draws them after the world shader with depth testing and shared local lights. `foundry.ts` handles architecture and foot shadows. The HUD and SVG inventory pictograms remain at native resolution.
- The same mask tags timber, vegetation, water and fabric for distinct glyph ramps. Stone uses a quieter ramp with a darker threshold. The Weather setting disables rain, lightning, and gusts. Decorative particles can be turned off separately. With particles enabled, footsteps disturb shallow water even when rain is off.
- Dungeon interiors use soot, worn gray-brown stone, parchment and local amber light. Vaults, supported galleries, urns, metalwork, and receding archways establish depth. The Cloister uses pale burial stone, cistern masonry carries olive mineral stain, and the workshops use rust and ember accents. Water and open sky retain cooler notes alongside Miloš’s silver armor.
- Miloš’s health is always visible during play. Enemy bars default to Contextual and fade when the enemy disengages. The Settings menu also offers Always visible and Off. Captains use a single named encounter bar while engaged.
- `chronicle.ts`, `ui.ts`, and `save.ts` handle the narrative, journal, ending choices, and versioned save data.
- Continue restores the active district at a checkpoint or road entrance, with collected folios, clues, permanent gates, consumed salves, completed puzzles, defeated captains, and any ending intact. Ordinary patrols without persistent loot, incomplete puzzle sequences, and temporary hoist positions reset. You respawn with full health. Changing checkpoints replenishes linen. Each checkpoint restores health on first discovery.
- Saves and settings live in the current browser profile and origin. An unreadable or unsupported save remains untouched until you confirm New Game. The opening slice stored settings only, and those settings are still read. Audio starts after a user gesture. Blur, pause, the journal, and blocking dialogue suspend play.
- Version three migrates versions one and two and keeps their checkpoints, puzzle flags, evidence, and outcomes. Named surrenders, releases, renewed fights, and defeats persist with the equipment at that decision. Equipment damage in unfinished bouts and ordinary patrol equipment reset at the checkpoint. The gate hall stair and court antechamber now give pre-fight retries. Previously seen introductions stay optional and a retry briefly protects Miloš on arrival. The tower stage follows the saved folios and brake, and the test stroke has its own saved flag.

## Playtest refinements

- Opening hints appear around the relevant obstacle, shield, or scored mechanism. Successful actions mark milestones in the campaign save. Settings can hide hints or reset their milestones independently of the rest of the journey.
- The camera shows more of a nearby landing during descents and eases down after a short grounded hold near a drop. Down alone leaves Miloš on the ledge. Nearby threats can shift the framing slightly at the same zoom. Enemies only start new attacks when their windup can appear in frame.
- Enemies can search the last position they saw and briefly check a reachable approach before returning. Nearby impacts and deliberate bell cues draw a limited number of guards. Walls, floors, encounter boundaries, and short search timers restrict those reactions.
- Collecting a folio leaves Miloš in play. Open the journal with Tab to read it later. The journal separates the current objective from known optional leads, and opened gates and walkways update the map.
- **Download bug report** in Settings or on the retry screen saves a local JSON file with the build, checkpoint, position, progress IDs, settings, and recent game events and faults. It sends no data and includes no raw error messages or unrelated browser storage.

### Traversal and mace combat

- The Broken Approach teaches short vaults at brass-edged coping and slides under a low bridge crossbeam. A normal jump remains available when a vault has no clear arc or safe landing. The beam can also be jumped over.
- The Chain Shaft has a brass-bound chain and a braced spur pier. Use the chain to reach or descend from the shaft ledges, or kick left off the pier toward the upper masonry shelf. Ordinary walls and decorative chains have no traversal markers. One wall kick is available per airtime on the authored route.
- A slide needs ground speed and has no invulnerability. Milo? crouches if he stops beneath a low ceiling and stands when there is room. A hit interrupts traversal. The checkpoint restores the normal standing body.
- The approach barricade now has a one-way guard scaffold for an elevated approach. Sustained ground movement turns a light input into a committed running strike. Near the end of a vault, buffer a light input for the follow-up. Neither move attacks automatically. The running strike stops at solid terrain or an enemy.
- A falling strike resolves its damage after landing with limited air steering. The impact deals two damage, or three after a drop of at least 3.5 units measured from the attack input, before existing armor modifiers. One attack can hit each target once.
- Late recovery permits a light-to-second-light link and a second-light-to-grounded-heavy link. Other attacks finish recovery before another begins. The grounded dash can carry a light swing, a charging heavy, its release, or recovery without resetting the attack timer. Jumping, sliding and vaulting still require their usual openings. Damage clears buffered attacks and movement transitions.
- Hold K or the right mouse button past the silver charge cue, then release during Shift to swing while moving. A full charge stays ready until release. A dash can start while charging, and a charge can start during a dash. A backward dash carries Miloš back without turning a committed swing. The combat volume follows the collision-resolved body and each swing can register each target once.
- A dash retains its normal brief protection while the mace is charging. Releasing the heavy or committing to a light ends dash protection immediately while movement continues. Starting a dash during an already committed attack or its recovery gives no dash protection. Damage and respawn protection follow their own existing rules.

Conversations use written, attributed lines. E or **Next** advances the dialogue and choices remain in the same conversation. Dialogue playback and its controls were removed. Older preferences still load through the existing settings reader.

## Training Arena

Tab offers a drill per weapon family, a full-pack exchange, a loan kit reset and four solo encounters. The Chain sentinel drill includes the moving stage.

Choose **Training Arena** on the title screen, with or without a campaign save. The ruined garrison starts in free practice. Open **Practice controls** with Tab to start the optional guide, skip an exercise, or reset and retry it. The yard has movement and chain courses, a practice yard, a winch-house puzzle, and a barred sparring ring. Completing the guide awards no campaign progress.

At the sparring station or its ring-side counterpart, press E to select a real archetype, quantity, and passive or hostile behavior. Named combat patterns appear under training aliases. Add different kinds to mix them. The ring holds four placed partners plus the four separate practice targets. Placements require clear space in view. **Clear sparring ring** removes the added partners. **Reset yard and partners** repairs equipment, restores targets, and resets the practice mechanisms. The guard instructor starts off and can be set to slower or faster strike intervals. Practice controls also restore health or toggle invulnerability. The HUD identifies invulnerability while it is active, and guard and parry still work.

Use the **Drill** entries to repeat the shield rush, upward spear, spear sweep, hammer slam, ranged closing exercise, or duelist counter. The opponent description gives the tell and defensive response. **Add shield and spear formation** places a frontline warden and supporting spear using two ring slots. For the upward spear, launch a jump near the sentinel so it can see the airborne approach. The crossbow drill starts on the ring gallery, where you can use the floor as cover or lead the bow toward its edge.

The guided dash-charge exercise starts just left of the armored partner. Hold K, dash right with Shift, then let go of K while still moving. The guide advances when the charged attack damages that partner during the dash.

After a training death, E retries at the entrance or safe apron with full health and a fresh encounter using the selected roster. **Leave training** returns to the title. Settings are shared with the campaign, and all arena progress and roster choices are temporary.

### Chain launches

Tap E near a brass-bound chain. While attached, use W / S or Up / Down to climb. Combine Space with a left or right input to launch up and sideways, press Space alone for an upward release, or combine Down with Space for a controlled drop. E releases without an impulse. A capped part of the incoming horizontal speed and current climb contributes to the launch. Jump is buffered near attachment. Briefly committed momentum gives way to normal air control, and the mace can still attack in the air. Clearance checks can hold Miloš on the chain when a launch is blocked.

A different chain can be grabbed as soon as it is within reach. A chain already used in the current airtime requires grounded contact before it can be grabbed again, and a short same-chain lockout also prevents instant release-and-grab. The Chain Shaft has a low return chain to the stone shelf, and the Gate Hall has a chain approach to its upper ledge. Both use existing landings around the courtyard progression gate.

The automated checks cover real directional releases, obstructed launches, a transfer, a chain-to-ground strike, arena placement and reset rules, and instructor defense. The guide and placement controls are designed for the desktop keyboard layout. Very narrow views may require placing fewer opponents at a time or using the ring-side controls.

## Development controls

- **F2** switches between ASCII and the underlying scene.
- **F3** draws terrain, actor bounds, and attack volumes.
- **F4** opens the Plate gallery, area selection, checkpoint reset, patrol respawn, named encounter restart, checkpoint and flag inspection, and folio grants. Area selection satisfies earlier districts’ requirements. A folio grant fills in its prerequisites without deciding an ending or stopping the flood.
- `npm test` checks save validation, ending gates, puzzle resets, attacks, defense, mantles, moving platforms, and one-way collision. It also checks the new special attacks, interrupted equipment-dependent tells, projectile cover, authored drops, arena drill eligibility, and older checkpoints beside the new routes. The production build omits the debug panel and its hooks. See the [engraving guide](docs/iron/README.md) for surface and wetness inspection and the [motion guide](docs/motion/README.md) for pose stepping and grip markers.

## Interface and audio

Menus, dialogue, the journal, and the HUD share a charcoal and aged-bronze palette with parchment text. Health uses crimson and a trailing damage segment. Guard strain keeps its separate labeled and segmented meter. The interface remains at native resolution at every ASCII cell size.

**Settings → Audio** has master, music, ambience, rain, and effects levels plus mute. Rain volume adjusts the outdoor patter within the ambience bus. Turning off visual weather does not change the audio settings. Fully sheltered rooms use quiet wind and intermittent drips.

The score is an original Web Audio arrangement of synthesized bowed, plucked, and bell-like tones with short reflections and rests. It starts after entering play and shares one mixer across the campaign and Training Arena. Pause and hidden tabs fade the score, and area transitions reuse the same musical sequence. Older settings retain their existing values and use defaults for the new sliders.

## Limitations and credits

Desktop keyboard and mouse are the supported inputs. There is one local campaign slot, and the map is a schematic of discovered connections. The 30–60 minute first-play target still needs a timed session with a new player. Browser monospace fonts can vary; smaller cells preserve more silhouette detail on short viewports.

Manual check: climb to the Watch Gallery, descend to the lower gate detail, and retry from the chain-foot wayshrine. At the Tollworks, route the water before taking the freight cage to the upper loft. In the Cloister, speak to Sister Ena and enter the archive using the seals. Drain the Cisterns before testing the Lime Walk, return to Mara by the roof routes, and check that the flood brake still requires the latch and Sava’s encounter. Use the arena to repeat each tell at different ASCII sizes, with glow off and Reduced flashes enabled. A complete campaign replay and difficulty timing remain playtest work.

The geometry, rigs, effects, and audio are generated locally. No third-party art, audio, or font files are bundled. [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) is distributed under the MIT license.
