# Arms & supplies

Press **I** to pause and open the field kit. **I** or **Escape** returns to the previous screen. The pack has twelve cells. Two ready slots, the shield and the linen pouch are separate. Evidence, keys and Chronicle entries stay in their existing systems.

![The March falchion pinned beside the Parapet sabre in the loan kit](compare.png)

## Inspect and compare

- Click a piece or press **Enter** on a focused slot to select it. The diamond marks that instance. The first visit starts with the active weapon pinned. **Clear pin** gives single-item inspection.
- Hover a different slot or use the **arrow keys** to preview a candidate. A dashed outline shows keyboard focus. Move directly into the readout to keep a mouse preview open for scrolling. **Tab** and **Shift+Tab** move between the grid and controls. The action row names the selected piece.
- **Pinned** uses the selected item. **Equipped** compares a weapon to **Slot 1** or **Slot 2**, and a shield to the shield slot. An empty baseline shows the candidate alone. Cross-role pairs show descriptions without numerical deltas. A piece never compares against itself.
- Read **Change** as candidate minus baseline. ▲ means favorable, ▼ unfavorable, ◇ a tradeoff and = equal. A shorter recovery has a negative delta and a favorable mark. Shield strain differences use percentage points. Reach uses world units. Weapon rows describe a single standing light attack. Commitment sums windup, active and recovery times. Pressure and wear refer to contact with a guard and a shield respectively. Actual hits still depend on positioning, coverage and the opponent.
- Character traits, activation instructions and italic provenance are separate from the numbers. Descriptions do not unlock evidence. The loadout shows which weapon is active. **Ready** names a slot and its displacement. Assigning a packed item exchanges it with that slot's occupant. Two-handed weapons stow the shield while active and use haft guard. Switching back with **R** restores an equipped shield. Unequipping into the pack requires room.

## Organize and protect

Use **F** on a focused piece or **Favorite** on the selected piece. A star protects that instance. Drop and full-pack replacement ask for the named favorite again. Confirming leaves the star on the physical item if recovered. The last usable weapon stays with Miloš.

Drag between backpack cells in **All**, or select **Move**, navigate to **Here** or **Swap**, then press **Enter**. Invalid destinations have no effect. World drops use **Drop** on clear permanent ground. **Type** groups by weapon or shield family. **Name** sorts alphabetically. Both preserve relative order for ties, ready gear, the selected ID and favorite marks.

Linen is the only stackable supply. At two charges, select the pouch to split it into two singles or stack the pair again. This groups the existing charges inside the pouch. Its cap, checkpoint refills, vulnerable application and healing interruption rules remain in force. Use **Bind wound** when eligible or **H** during play.

## Inspect physical loot

![A full pack showing the Foundry heater and the exact favorite that would be left behind](exchange.png)

Press **E** at the pickup prompt. The ground piece remains the candidate. In **Pinned**, select any owned piece to compare. In **Equipped**, select the relevant baseline slot. **Take into pack** keeps ready gear unchanged. Leaving keeps the item on the ground.

When full, choose **Choose replacement**, select a backpack cell and read the proposed exchange before confirming. A favorite needs a second confirmation. The outgoing item takes the pickup's location and the incoming item takes its cell. The game rechecks the pickup, current district, interaction target, position and availability before transferring. A failed check leaves ownership unchanged. **Back to comparison** restores the original pin.

## Training and saves

In the Training Arena, press **Tab** and choose **Inventory drill · Compare & exchange**. Open **I**, pin the March falchion and hover the Parapet sabre. Compare both ready slots. Favorite a shield, move it and ready the spear to preview shield stowage. Close with **I**, use **E** at the nearby heater and try exchanging the favorite. Reset the loan kit or restart the drill to clear temporary gear, placements and favorites.

Campaign version 3 and kit version 2 accept optional `layout`, `favorites` and `splitLinen` metadata. Carried, equipped, ground and overflow IDs still determine ownership. Loading a legacy or malformed layout fills missing placements from carried items, ignores duplicates and retains excess gear in the existing Reserve. Recover those pieces when a cell is free. Pin, comparison mode and chosen baseline slot last for the current kit session. Hover, drag, pending confirmations and training state never enter the campaign save.

## Verification

Type checking, production build and all 81 tests passed. Six additional tests cover comparison direction and missing fields, equipment previews, stable sorting and movement, favorite protection and exchange rollback, pouch limits, and layout migration with overflow. Vite reported a large JavaScript bundle warning.

Headless Chrome checks used mouse and keyboard input, DOM controls, developer positioning and fixed simulation steps. Checks included pin and focus changes, entering the readout, both baselines and an empty slot, cross-role details, a drag into an empty cell and an invalid drag, keyboard swaps, shield stowage, favorite confirmation, full-pack exchange, a moved pickup, the final weapon restriction, campaign pickup and Continue, and training reset and isolation. Captures above come from the 1280×720 drill. Smaller checks included 1024×620, 960×540 and an emulated 390×740 viewport. Narrow screens stack the panels and allow scrolling. Physical touch devices, screen readers and an end-to-end campaign run were outside these checks.
