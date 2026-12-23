# The watch routes

These additions use the existing campaign districts, combat clock, room map, physical drops and journal. The safe location is the Root Garth. The archivist there is Sister Ena in the campaign data. No new currency, quest prerequisite, combat faction or ending was added.

## Playing

* Look for **two slanting cuts** beside a cloth strip. The safety notice on Debt Quay explains the marks. Use **E** to search. The cuts also work as a stationary cue. The first cache contains the Gate watch heater. At the garth, the strip leads to a hidden copy of Ena’s register and a lead for the ferry rack in the Great Stacks.
* **Tab** opens the Chronicle. Expand **Mark a visited room**, or press **M** with the Return button focused to go straight to the current district's selector. Pick a room, then click a marker or Tab to it and press Enter. Choose the same marker again to erase it. Escape closes the journal. Closed passage, unexplored route, danger, item and general interest marks belong to visited rooms. All five are manual, including the item reminder. They never track unseen actors or open the map ahead of the player.
* At a chain use **E**, climb with **W**, launch with **D + Space**, and catch with **E**. **W + E** favors the chain over a ground item, inscription or control in reach.
* A brief **`>!<`** during an enemy preparation indicates a guaranteed opening for a heavy, charged or landing strike. It is separate from the defense tell. The scored timber in the Great Stacks explains it. The Training Arena hammer drill uses the same rule.

## Encounter and mechanism notes

| Location | Opening and alternatives | Lasting change |
| --- | --- | --- |
| [Debt Quay](grille.png) | The hook guard checks the grille and turns back on patrol. Approach on foot, use Iven’s existing high walk if available, or ring the [bell](quay.png) before using the west winch. Passing x16 starts a 2.25 s descent including warning time. An occupied sill holds the brake. A seated gate adds its solid to the normal collision list. Climb at x22 to clear it and pin it up from the east, or use the west handle. | A seated grille sets `1:quay-fell`. Either handle sets `1:quay-latch` and overrides closure forever. An unfinished descent resets on reconstruction. |
| [Great Stacks](brace.png) | The armiger works below the gallery. Approach above or face him in the aisle. An active slam with its contact on the oak strip at x63–69 breaks the brace. The west pin at x62.35 does the same without demanding a fight. The floor, book hoist and upper galleries stay usable. From the pin jump to the return deck, then east onto the intermediate ledge and up to the burial inventory. | `2:stack-fallen` replaces the split bay with the west return and exposes the river rack. Loose equipment on the lost end settles below. |
| [Siege cradle](sling.png) | The duelist checks the winding teeth. The lower route passes beneath his sightline. Climb the west chain or trade the stone for the cradle. The pulley bell at x16.05 draws him toward the east end for up to 4.2 s. A close threat breaks the search. Fight, jump to the opposite roof or take the optional chain route above. | The handle at x28 on the far roof sets `5:cradle-catch` and fills the gap to the roof. The counterweight stays reversible and resets normally. |

The three duties use local patrol movement, sightlines, hearing and existing engagement limits. Enemies retain their weapons. Their rig poses end on alert. None are moved to a new spawn by the route decision. Contact, collision and journal changes come from simulation events.

Only non-boss bolt, censer and slam preparations have the special window, from 28% inclusive to 84% exclusive of windup. An eligible body hit breaks through poise, clears the commitment and gives 0.92 s stagger with a 3.3 s special cooldown. Ordinary damage, equipment breaks and parries still apply their own rules. On the striped oak a missed armiger slam sticks at the end of its active phase for 0.52 s extra recovery. This can recur on the floor after the bay folds. The bay can fold only once. Impact poses distinguish mace compression, lighter sword follow-through, spear recoil and hammer weight. Guard recoil distinguishes parries, ordinary blocks and thrusts, counters or rushes. No additional damaging sweep or gameplay knockback is attached to an effect.

## Equipment and optional crossings

| Piece | Recovery source | Tradeoff |
| --- | --- | --- |
| [Gate watch heater](shield.png) | Double cut east of the toll grille | Grounded with horizontal speed below 0.1, guard strain costs 72%. Otherwise it costs 108%. Guarded walk speed is 1.62. |
| River watch spear | Search the ferry rack below the broken bay | Set point reaches 0.38 units farther. The inner blind spot remains. Each recovery costs 75 ms more. |
| [Vesper clapper](tally.png) | Complete Eleventh sling | An on-contact Watch return after parrying clears one extra point of Miloš’s posture once per attack. Each recovery costs 85 ms more. |

Comparisons use light attack values with conditional effects in the trait text. The existing ownership check places one instance on the ground even with a full backpack. The Arena inventory drill puts the clapper and spear in the loan pack and the heater on the floor near x52.2.

At the [seal relief](charter.png) or [pulley diagram](sling.png), explicitly select Start. The binder’s crossing uses register → bindery → cut bindings. Eleventh sling uses tally-west → tally-east → high tally. Both require actual catches, launches and a first landing on the designated deck. A miss permits an immediate restart by grabbing the first chain. Abandon in the journal. No checkpoint rewind, resurrection or inventory reset occurs. Each first finish adds a [journal record](marks.png). Only the second also places gear. Attempts belong to the live district and disappear on reconstruction. Passing room boundaries inside the same district keeps them alive.

## Shelter, warnings and persistence

Light the [garth hearth](fire.png) to unlock a [quiet pause](rest.png). Inspect the mill water or listen through the siege shelter wall for two more short scenes. Escape exits. No healing or linen is awarded. The transfer order adds a copy to the desk. Opening Olan’s reading loft adds another register and lamp. [The furnished shelter](house.png) and Ena’s follow-ups reflect these existing story events. The sluice approach and the approach to Vuk’s drum each have a one-time audible warning with text and impact scars. A defeated captain suppresses the warning.

Campaign save v3 accepts v1 and v2. Existing checkpoints and puzzles retain their identifiers. Annotations are filtered to known visited rooms, deduplicated and default to empty. Discoveries use witnessed IDs, completed runs and machinery use district flags, and unique rewards use the existing kit. Shelter copies derive from transfer evidence and the archive shelter flag. The hearth and two warning flags persist. Temporary duties, lift travel, camera effects, hit reactions and incomplete attempts stay out of saves.

## Verification record

* Typecheck and production build passed. Vite flagged the 940.39 kB minified client chunk (280.70 kB gzip). All 128 tests passed. They cover both grille states, bell investigation, opening boundaries, missed and connected slams, the three-jump return, falling loot, paid crossings, load validation, manual marks, sidegrade conditions, warnings, rest, dash releases and arena isolation.
* Headless Chrome used the development district entrances with prerequisites seeded, keyboard input and fixed simulation steps. Traversed the quay with the west handle and via the chain to the east pin. Forced death before and after closure. Used the real pickup and replacement screens with a seeded full pack and confirmed ownership and the displaced item after reload.
* Traversed the archive entrance, vault, slide and garth to the relief and west release. Verified the pin persisted at the garth checkpoint. Failed, abandoned and completed the binder route. Added, removed and reloaded map marks. A separate close-range test repositioned Miloš and protected him from damage to inspect an actual slam, rack reveal and a heavy interruption. The furnished shelter screenshot uses seeded transfer and loft milestones.
* Traversed the west siege chain and bell-assisted cradle crossing. The upper challenge used damage protection and both launches to reach the physical clapper. Loaded the Arena inventory drill, reset the loan kit and confirmed the stored campaign was unchanged.
* These checks cover selected routes. Still to check manually are a continuous fresh campaign through an ending, natural rescue and return with Olan, all approach combinations at normal combat difficulty, audio balance, and long-session performance on hardware. The captures use a desktop viewport and software WebGL.
