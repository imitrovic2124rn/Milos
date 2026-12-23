export const folios = [
  {
    title: 'I · The notices at the bridge',
    summary: 'Vara dispersed six folios. The evacuation notices were printed after the lower city was flooded.',
    text: 'The proclamation displayed at the bridge gives the fourth day as the evacuation date. The press ledger gives the sixth as the day these notices were set, when the bridge was already gone. Oren, who carried the paper, says he was told to chalk the earlier date onto each bundle. I have separated the surviving Chronicle into six folios. I leave the notices here because copies travel farther than sworn words. Look for the debt roll at the mills. Keep my margins with the records.',
    reaction: 'Miloš: I carried orders on the fourth. I never carried one to clear the streets.',
  },
  {
    title: 'II · The purchase of the mills',
    summary: 'The League bought siege debts. Its public copy omits its obligation to feed the lower wards.',
    text: 'The city assigned milling fees to the Salt League while the siege lasted. The League pledged grain for the lower wards before any debt could be collected. Two copies survive. The one hung at the quay has a clean gap between the fee and the signatures. Eda, who weighed the flour, says soldiers took the parish sacks from the loading bench after the new toll was posted. Read the missing clause aloud to anyone who says the mills were sold outright. The people who paid the toll were never party to that sale.',
    reaction: 'Miloš: They bought a promise and kept only the part that paid. Vara marked the public overflow with three short cuts.',
  },
  {
    title: 'III · The sealed hearing',
    summary: 'Witnesses say crown soldiers deliberately locked the evacuation crossings. The Order removed their names from the hearing.',
    text: 'Nera the stair keeper testified that crown soldiers barred both crossings before the water arrived. A second witness, a boy who brought lamps to the watch, watched a captain throw the gate keys into the inner ditch. The Veiled Lamp copied the testimony without the names and sealed the copy as hearsay. Sister Ena kept the backs of the sheets, where both witnesses signed. I have sewn those signatures to this account. There were orders to hold the locks against our own streets. Ask who could give such orders.',
    reaction: 'Ena’s note: Keep their names. Let others ask what the witnesses saw.',
  },
  {
    title: 'IV · The order to open',
    summary: 'The crown ordered the lower floodgates opened. The three strokes Miloš rang were the signal to open them.',
    text: 'Three strokes from the First Bell command both lower gates open. Two strokes call households to the high stairs. The order carries the royal seal and the hand of the inner citadel’s steward. It says to keep the bridge watches in place, withhold the public notice, and take the enemy’s footing away before dawn. The tower watchbook places junior knight Miloš at the rope that night. No false hand was needed. The royal order and the faithful watch were sufficient to drown the streets.',
    reaction: 'Miloš: I remember the third stroke. I thought I was calling them uphill.',
  },
  {
    title: 'V · The claimant’s instruction',
    summary: 'The restoration claimant has seen the flood order. He instructed Radan to suppress it and preserve the court’s account.',
    text: 'Captain Radan is to collect the remaining leaves before the investiture. Keep the bridge agreements and the oaths of the cities. Withhold the signed order from the cisterns and any account identifying the watch at the bell. The claimant has read both. His secretary writes that such proofs would arm the occupiers against a lawful restoration. The unsealed draft says something plainer: the old households still command the troops, and their heirs will withdraw if their fathers are named. Radan’s own receipt is in the fold.',
    reaction: 'Miloš: He has already chosen what the restored court will remember.',
  },
  {
    title: 'VI · Instructions for a public copy',
    summary: 'Vara meant the complete Chronicle to be copied in public, including the founding promises and every witness account.',
    text: 'I was sworn to the crown’s record. That oath did not make the record its property. The bridges were promised by cities, the waterworks paid for by households, and the drowned named by people who walked their streets. Copy the agreements, the payments, the corrections, the signatures, and the order in full. Put one copy outside every court that would claim the only one. If the bell is used for another flood, the brake below the hammer must be set before the third stroke. Leave the watchman’s name where it belongs.',
    reaction: 'Miloš: I can stop this one. After that, they should hear the whole account.',
  },
]

export type Ending = 'open' | 'restored'
export const endings: Record<Ending, { title: string; choice: string; confirm: string; epilogue: string }> = {
  open: {
    title: 'The Open Chronicle',
    choice: 'Release the complete Chronicle to the river cities',
    confirm: 'Name the crown, the occupying powers, and your own part. The ferryman and Ena will carry copies on separate roads.',
    epilogue: 'At first light Ena read the flood order on the dry steps. Iven poled the first copies downriver. Miloš stayed until the watchbook was read, including his own name. The cities had yet to agree on a ruler. They no longer had to ask one what had happened.',
  },
  restored: {
    title: 'The Restored Standard',
    choice: 'Entrust the Chronicle to the restoration claimant',
    confirm: 'Accept the claimant’s promise of reunification. His court will keep custody of the record and decide what the cities may read.',
    epilogue: 'The claimant reopened the crossings under the old colors. A public copy named the roads to be repaired and thanked the knights who had saved them. When the clerk reached the year of the Drowning, he turned two leaves at once. Miloš knew what should have been there.',
  },
}
