# Vesper Underwater · Visual pass

These are gameplay captures from headless Chrome at 1280 × 720, using the normal orthographic camera and default cell size 5. Development controls and temporary local instrumentation placed Miloš in the rooms. Motion, lighting and weather can differ between frames.

| Scene | Before | After |
| --- | --- | --- |
| Drowned Approach with the ferryman | [Original](before.png) | [New](approach.png) |
| Veiled Cloister with Sister Ena | [Original](oldcloister.png) | [New](cloister.png) |
| City of Claimants with Mara | [Original](oldcourt.png) | [New](mara.png) |

Additional frames show [the Tollworks](millworks.png), [a shield warden](warden.png), [the chain shaft](chainwalk.png) and [Training Arena partners](partners.png).

## Direction and provenance

The original glyph thresholds hid arches and reduced most stonework to punctuation. The new treatment uses broad areas of charcoal, sharp stone lips, brass chain links, small pools of firelight and cool silver armor. The window rosette repeats the radial shapes of the mill and mace. The game calls the archivist Sister Ena.

All new visual assets were authored locally for this project. No external images, models, fonts or licensed asset packs were added.

- `src/silhouettes.ts` holds the shared faceted armor, clothing, helmet, shield and mace patterns used on the existing animation joints.
- `src/carving.ts` contains the architectural modules and 64 × 64 procedural relief and light masks. The fortress and district builders merge static pieces by material. Each district uses up to three real-time architectural lights alongside the existing character lighting.
- `src/render.ts` creates the glyph atlas with the browser's monospace font and uses the existing Three.js scene, depth texture and half-resolution emphasis mask. The final shader aligns stamps with camera motion and draws depth edges in the existing composite.
- The PNGs here document the game and are never loaded at runtime.

## Verification

Type checking, production build and all 55 campaign tests passed. Vite warned about the main JavaScript chunk at 804 kB minified. Chrome checks covered all six districts, practice controls, dialogue, Chronicle and map, resizing, cell sizes 3, 5 and 9, disabled glow and reduced flashes. Keyboard input and simulation stepping exercised climbing, directional chain jumping and a charged attack released during a dash. Equipment damage was also applied directly to inspect changes to the shield and helmet.

The opening scene took about 407 ms before and 415 ms after for 60 browser animation callbacks in separate headless samples. The initial sample used the headless default viewport and the final sample used 1280 × 720. Callback pacing and the viewport difference limit this comparison. It does not measure GPU time. Renderer counters on repeated returns to the opening settled at 52 geometries, 8 textures and 14 programs. A complete campaign playthrough, exhaustive pose and occlusion coverage, and low-end hardware profiling remain unverified.
