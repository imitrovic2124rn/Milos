# Spatial ASCII characters and Model Lab

Run `npm run dev`, press **F4** and choose **ASCII Model Lab**. Close with **Esc**. Only development builds include the Lab. [All 138 measured entries](models.md) include 105 individual models and 33 assembled views of the actual character rigs. Several assemblies share pieces or differ only in livery.

![Miloš and a spear sentinel in Pressure Walk](live/pressure.png)

## Production coverage

- **Miloš** wears the Watch helmet with a dark liner, an open visor and reinforced brow. His articulated pieces include a cuirass, tassets, belt, shoulder plates, sleeves, forearm guards, elbow caps, hands, thighs, greaves, sabatons, cloak and hem. The robe, apron, veil, mantle, beads, awl and bandage also use glyph geometry.
- **Equipment** includes the mace, sword, spear, hammer, buckler, heater and tower shield, every named fitting, the broken and cracked shield, damaged spear, short blade, hook, lantern, headsman's axe and all three bow poses. Held, stowed and dropped gear use the same IDs. [Training yard](live/training.png) · [Two-handed grip](live/hammer.png) · [Inventory drill drops](live/drops.png).
- **Combat rigs** include the warden, spear sentinel, crossbowman, hook guard, lamp keeper, duelist and armiger, arena liveries and captain variants, both Radan encounters and all four bosses. Helmets include the existing dented and unhelmed states. [Spear sentinel](live/sentinel.png) · [Vuk](live/vuk.png) · [Marshal Sava](live/sava.png).
- **Speaking roles** include Ferryman, Iven, Sister Ena, Mara, Captain Radan, Ser Branik, Bell tender, Marshal Sava and Olan. [Mara in the street](live/mara.png) · [Sister Ena in the cloister](live/ena.png).
- No identified live character or equipment model remains on the painted surface path. Foot shadows, signal marks, impact effects, environment surfaces and inventory SVG pictograms retain their existing renderers. The game still uses its original collision, movement, equipment, combat and save systems.

## Inspect the models

![Miloš at three quarters](live/milos.png)

- Choose a production assembly or individual piece. Assemblies start in a resting pose. The **Front** preset looks down the model's Z axis, so an assembled side-view character faces toward the right. [Front](live/front.png) · [Side](live/profile.png) · [Back](live/back.png) · [Gameplay scale](live/scale.png).
- Drag to orbit, right-drag to pan, use the wheel to zoom or turn on the turntable. Reset returns to the three-quarter view. Gameplay scale at 1× uses the same orthographic pixels per world unit as the full game window. Studio, [Dungeon](live/dungeon.png) and [Torch](live/sava.png) light the geometry. The Pressure Walk backdrop uses an earlier still image.
- For the [Watch helmet](live/helmet.png) and [Watch mace](live/mace.png), **On Miloš** mounts an editable copy in place of the matching piece. **Live rig** shows the unedited production player with his contact shadow. These views use a fixed side camera.
- Pick a named part to dim the others and choose **Isolate** to frame that part. [Inspection overlays](live/inspection.png) include wireframe, bounds, origins, axes and anchors. Selecting a part on a full rig filters anchor labels to its socket. Guides can show through the model.
- Click a glyph or cycle with ‹ and ›. Edit its printable character, role, position, rotation or scale. Export JSON includes hidden parts. Revert restores one asset. Closing discards unsaved edits. Preview edits stay local to the selected entry.
- Play, pause, step, change speed or scrub the two-second timeline. Helmets tilt, weapons swing about the grip and other entries turn about the mount. Full rigs use a snapshot of the real joints for inspection. The preview does not simulate combat. The Lab uses the game frame loop, suspends simulation, clears commands on open and disposes its renderer and controls on close.

## Source of truth

[Spatial definitions](../../src/spatial.ts) use +Y up and +Z forward. Each glyph has a character, palette role, part-relative position, YXZ rotation in degrees and three positive scale values in campaign units. Each part has a model-local pivot. Assembled views also carry a socket matrix so the non-uniform scale of a boss or a hand transform survives inspection. Ring helpers skip blank stations. The mount is a named point in the asset's anchor table.

1. Add a deterministic definition to [the production catalog](../../src/spatialKit.ts) under the existing plate ID. Use the part, course and ring helpers or explicit placements. Plate dimensions still locate body and equipment sockets. The Watch helmet mounts at the neck and the mace at the grip. The mace tip is at local Y 1.013.
2. For additional characters, define polygon outlines and cutouts in [spatialMesh.ts](../../src/spatialMesh.ts). Both renderers extrude the same stroke shapes in one step with no bevels. Shaded walls and backs give each stroke thickness. No texture or body shell supplies the form.
3. The production Stamp selects the piece before the old surface path. [SpatialBatch](../../src/spatialBatch.ts) caches socket-relative placements, combines them with the current joint matrix and batches instances by character across actors. Geometry is created on demand, buffers grow to the peak visible count and unused instances are excluded each frame. Scene depth, lamps and brightness come from the existing renderer. The renderer releases buffers, materials and cached geometry on disposal.
4. [The Lab roster](../../src/labRoster.ts) includes individual definitions automatically. For new complete characters, register a pose of the production Rig or PersonRig. The roster uses the arena, boss and person registries. The Lab derives geometry and palette roles from the visible stamps and the same socket transforms. Run `npm test` with the new models and refresh [the measurements](models.md) if geometry changes.

## Verification and limits

- Type checking, production build and all 153 tests passed. Tests cover placement validation, visor occlusion, budgets, real socket matrices, weapon tips in both directions, stowing, swapping, batching and disposal. The output includes the spatial helmet and excludes Lab labels, styles, controls and roster markers. [Built Training Arena](live/production.png) rendered in Chrome with F4 inactive and no developer API. Vite still warns about the main chunk of approximately 987 kB before compression.
- Headless Chrome rendered every catalog entry and reported the [measured counts](models.md). Visual review sampled angles, scale, lighting, named parts, playback, scrubbing, zoom, wireframe and overlays. Three close and reopen checks returned to one game canvas and zero Lab dialogs after each close. An extra 72 triangles and one draw in Live rig come from the foot shadow.
- Development area jumps and frame stepping put the real game camera in the relevant rooms. Checks included a spear attack, turning and running, [a charged release during a dash](live/dash.png), Mara, Sister Ena and the Training Arena. Switching via the player's equipment method exercised all four weapon and three shield families. The Pressure Walk sample had 1,800 glyphs, 43,268 triangles and 14 spatial draws across the player and spear enemy.
- Three alternating visits to the street and Pressure Walk kept texture count at 8, with 45 geometries in the street and 54–55 in Pressure Walk. Programs settled at 12. These are Three.js counters. They cannot establish total GPU memory usage.
- In a separate real-time development run at 1232×720, Chrome reported ANGLE D3D11 on an RTX 4060 Laptop GPU. The Training yard with Miloš and three practice targets used 3,287 glyphs, 77,340 triangles and 14 spatial draws. Across 180 animation-frame intervals the median was 6.9 ms and the 95th percentile was 7.1 ms. This short idle sample measures browser frame cadence. It does not measure GPU execution time or establish worst-case performance.
- Small strokes merge at gameplay scale. Two-handed weapons can overlap the helmet from oblique angles. Browser coverage sampled real scenes and poses. It did not include a full campaign playthrough, every boss animation, all hardware classes or a long-duration leak test.


