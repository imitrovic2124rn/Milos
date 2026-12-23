# Reading hardware in the campaign

## Visual rules

The old vent and wheel shared a small arm silhouette, the original shaft used its own chain art, and bright fittings on distant pipework competed with the controls. At the same camera position the [original Pressure Walk](old-pressure.png) and [revised Pressure Walk](new-pressure.png) show the change. The arches, lamps, pressure pipes, platform positions and gameplay are retained.

- Background stone and iron lose edge contrast and saturation with world depth. A sparse atlas row replaces busy print on distant masonry and ironwork. The existing depth sample and relief shader do this without an extra pass.
- Walkable decks retain their front thickness, bright upper courses and exposed ends. Armour and drops can occlude wall fittings. Drops sit slightly behind the player.
- Aged bronze handles, studs and marked rims sit proud of dark receivers. Controls use the existing district batches and local relief patterns. A lever changes angle, a wheel turns, a hanging pull descends and a pressed seal seats into the plate. The hoist safety pin slides beside the upper lever.
- Chain art uses the same chain objects as traversal, including training. Alternating thick links, a fixed studded bracket and restrained sway mark handholds. Only the visible links move, with free-end displacement capped at 0.133 world units. Remote rusty chains have no grip marks.
- Selection follows the existing interaction target, chain grab and gate hint checks. Permanent state comes from the same flags as the puzzle, gate or shortcut. A raised lock and thrown handle dim, while a reversible hoist retains some contrast. No changes to save format, world coordinates for interactions, collision or jump rules.

## Captures and verification

Chrome ran the game at its normal camera. Developer area selection and player positioning set up the scenes. Keyboard input exercised the actions. Captures used controlled frame stepping in a separate profile. The timing sample below used ordinary animation frames.

| Area | Observation |
| --- | --- |
| Drowned Approach | [Shaft](ready.png) shows a thin rear chain to the left of the brass-bound chain. Grabbed with E, climbed with W and launched right with Space from shaft-west. Checked the [locked courtyard gate hint](closed.png). |
| Tollworks | The selected target shifts from [bell rope](lever-far.png) to [toll lever](lever-close.png). E sets the latch and [both handles turn and dim](lever-used.png). |
| Veiled Cloister | [Archive bracket](new-archive.png) mounts immediately under the projecting shelf. |
| Lower Cisterns | Used high vent, wheel and drain in order and checked pressure-off. Released the maintenance keeper. [Coarse print with glow off](coarse.png) also uses reduced flashes and disabled particles. |
| City of Claimants | Activated the [service postern](new-postern.png) and checked the [raised gate](postern-up.png) and shortcut flag. |
| Siege of the Black Bell | [Causeway](new-bells.png) shows short pulls, long climbing chains, lever and scored strike target together. |
| Training Arena | [Inventory drill](drops.png) at 960 × 540, fine print and glow off. Of five drops, only the Burial maul received the proximity boost. E opened its comparison. |

Type checking, production build and all 156 automated tests passed. Added coverage for moving controls at zero and positive time steps, target focus and saved latch pose on first draw, and chain sway bounds and immutability. Vite still warns about the main bundle size.

Three repeated archive → Pressure Walk → siege visits with coarse print and glow off reported 92 / 67 / 128 geometries and 15 / 14 / 21 scene children respectively on every pass, with eight textures and fourteen shader programs. A separate 180-frame Pressure Walk sample at 1180 × 690 on a laptop RTX 4060 reported a median animation-frame interval of 6.9 ms and p95 of 7.0 ms. These are browser scheduling intervals. There was no isolated GPU timing or pre-change timing comparison.

These checks sample rooms and states. They do not cover every mechanism, low-end hardware or a continuous campaign playthrough. Actors may briefly obscure a grip when standing directly over it. The HUD prompt stays visible.
