# Movement and combat

[Before](before.webm) · [After](after.webm)

The same timed input sequence runs in the Sparring Ground at 960 × 540. Miloš runs right, reverses twice, jumps, then charges and releases during a dash. Chrome captured the WebGL canvas at a controlled 30 Hz and encoded the frames as silent WebM. Both files played through in Chrome. The clips show the gameplay camera and omit the HTML HUD.

## Diagnosis and tuning

The game already had a 120 Hz simulation, interpolated bodies, swept collision against solid rectangles and a separate attack clock. The slow feeling came from several parts working together. Reversing used ordinary acceleration over twice the running speed. The camera filtered velocity and then position slowly. An asynchronous audio callback could clear input. Releases had no independent record, some commands outlived menus, and a blocked chain launch could continue into free physics. Enemy steering stopped at a fixed 1.62 units while collision used a different width-dependent gap.

Ground response on level stone, from a standing or full-speed start, uses 120 Hz ticks. The original times are calculated from the old controller. The new values were also sampled in simulation.

| Measure | Original | Revised |
| --- | ---: | ---: |
| Run speed, units/s | 8.4 | 9.6 |
| Rest to full speed | 20 ticks | 11 ticks |
| Full reversal | 39 ticks | 18 ticks |
| Full stop | 16 ticks | 9 ticks |
| Coast after release, units | 0.508 | 0.310 |

[Player tuning](../../src/locomotion.ts) uses seconds and world units. Ground acceleration, reversal and braking are 108, 158 and 132 units/s². Air speed targets 9 with 39 steering, 46 around the apex and 32 braking. Takeoff at 12.65 with gravity 26 up and 29 down preserves a 3.025-unit peak and lands in 113 ticks on level ground. Release pulls a normal jump toward 4.5 at 43 units/s². Fall speed caps at 22. Supported steps up to 0.12 require head clearance. Walls, authored traversal faces and one-way boards are excluded from automatic step-up.

Keyboard and mouse edges are sampled on live simulation ticks. Aliases share one action. Hit stop holds pending edges until simulation resumes. Mode changes clear commands and cancel an unreleased charge. Jump grace is 105 ms. Buffers in ms are jump 135, dodge 140, slide 95, light 160, heavy 170 and vault follow-up input 250. A held jump cannot retrigger itself.

## Transition rules

| State | Permitted handoff | Commitment |
| --- | --- | --- |
| Ground run | Jump, vault, guard, dash, slide, light or heavy | Vault requires the marked face and a clear landing. Guard speed comes from the equipped defense. |
| Air | Steering, deliberate mantle, valid wall kick, chain grab, light or falling strike | A normal jump needs support or grace. Kicks keep their initial push for 140 ms and retain the authored repeat limits. |
| Slide | Jump after 170 ms if standing fits | Otherwise slide for up to 450 ms and crouch under obstructions. |
| Vault or mantle | Exit into a run and accept recent buffered inputs | Vault exit speed is bounded to 6.4–9.6. A forward mantle hands off at 5.6. |
| Chain | Climb at 4.15, drop, launch, release or let go to attack | Side launch starts at 9.2 plus at most 1.35 carried speed. Initial steering lasts 240 ms. A departed chain remains unavailable until ground contact and the 360 ms regrab delay. |
| Dash | Start or carry a swing, charge, release or buffer a late jump | 230 ms at 12.8, or 9.45 with a hammer attack. Cooldown stays 680 ms. Eligible protection stays 165 ms and ends on commitment. Dash alone never resets a swing. |
| Swing | Dash on grounded cooldown clearance and use existing late light links | Ordinary recovery restores 32% of the gap between weapon pace and run speed. Running, planted brace and falling strikes keep dedicated rules. Only light to follow and follow to grounded heavy can link early. |
| Stagger or death | Take the existing damage response | Clear traversal, dash and queued commands. Swap and equip require grounded free hands through recovery. |

The rig uses distance traveled for foot placement. Stride length varies from 1.48 to 2.70 units. Takeoff and descent blend around the apex, landing compression follows impact speed and cloth follows acceleration. Camera look-ahead caps at 2 units. Horizontal response is 10/s and vertical response is 7/s rising and 9.2/s falling. Existing bounds, threat framing, landing preview and shake remain active.

## Opponents

[Enemy steering](../../src/enemies.ts) separates movement from attack timing. The seven mobile profiles cover faction and named variants. Disarmed spears use the shield fighter's approach profile. Branik uses the warden, Vesna and Vuk the armiger, and Sava the duelist. Stationary speakers stay at their interaction anchors.

| Profile | Speed | Acceleration |
| --- | ---: | ---: |
| Warden, intact or broken shield | 3.35 or 4.05 | 37 |
| Spear | 4.15 | 38 |
| Bow | 3.25 | 33 |
| Hook | 3.85 | 34 |
| Lamp | 3.4 | 31 |
| Duelist | 5.1 | 48 |
| Armiger | 3.25 | 24 |

Pursuit settles 0.38 inside the outer approach threshold. Retreat adds a 0.65 band with up to 450 ms of travel and a 360 ms hold. Fighters slow behind a leader and leave 0.32 between body bounds. Forward rushes and counters leave 0.18 at contact while the move plays out. Search, return and firing-post speeds are 3.2, 3.05 and 3.6. Off-screen attack checks, visibility, encounter limits, patrol duties, authored drops, attack tells and reloads remain in effect.

## Repeatable course

1. From the Arena entrance hold D for roughly a third of a second and tap Space near the coping. Continue running. At the next beam start Ctrl before entering and keep D down through the exit.
2. At the guided mantle mark tap Space in place, then hold right about a sixth of a second later. At the pier jump toward the wall and press Space again near the apex. In Hoist Gallery climb the first chain, launch right and press E at the middle chain.
3. In the ring reverse at full pace. Tap Space shortly before landing, then try Space in the last half of Shift. Hold K or right mouse for the full charge cue, dash and release before the dash ends. Repeat with each weapon and try swapping during recovery.
4. Add a shield fighter, spear, duelist and bow. Watch the rush finish and the rear pair hold spacing. Use the solo controls to retry each named opponent. On the Winch House cradle ride from the bottom to the upper stop.

## Verification and limits

- Typecheck, production build and all 146 Node tests passed. Vite warned about the 957 kB main chunk. Tests include movement bounds, coyote and landing input, low ceilings, thin gates, chains, all four moving weapon hits, crowd spacing, pursuit, boss and save rules. Timed route inputs were adjusted for the faster approach to the siege stair, cradle, ballast and loggia. Campaign geometry and save format stayed unchanged.
- In headless Chrome, a 1.5-second run and jump from x 104 ended at x 112.163125 at simulated 30, 60 and 120 render Hz. Sampled peaks were 3.02167, 3.02486 and 3.02486. This checks simulation consistency. Hardware frame rate was not benchmarked.
- Browser checks used scripted keyboard and pointer events, with developer placement and fixed stepping for selected sections. They covered the course, transfer, lift, dash jump, charge release, pause on blur, mixed pursuit with shake enabled, all four solo retries and isolated training storage. A new game reached the ferryman and crossed the opening gap. Starting at the vent tower via the area selector, the vent, relief and drain sequence opened the basin. Continue retained the solved puzzle and a forced death returned to the vent checkpoint.
- Remaining playtesting includes a continuous campaign run, human assessment of input latency and difficulty, and every possible encounter formation. The isolated browser used a test save. Compatibility with older checkpoint data is covered by automated fixtures.
