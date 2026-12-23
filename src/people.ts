export const people = {
  ferryman: { name: 'Ferryman', address: 'the ferryman', coat: 0x536763, accent: 0xb6a076, cut: 'oilskin', height: 2.29 },
  iven: { name: 'Iven', coat: 0x567483, accent: 0xc4a77c, cut: 'workcoat', height: 2.12 },
  ena: { name: 'Sister Ena', coat: 0x625c55, accent: 0xd9cfb2, cut: 'veil', height: 2.24 },
  mara: { name: 'Mara', coat: 0x8b7060, accent: 0xe4bd86, cut: 'mantle', height: 2.23 },
  radan: { name: 'Captain Radan', coat: 0x776975, accent: 0xc3aa86, cut: 'captain', height: 2.37 },
  branik: { name: 'Ser Branik', coat: 0x75635a, accent: 0xc1a27d, cut: 'captain', height: 2.30 },
  tender: { name: 'Bell tender', address: 'the bell tender', coat: 0x574e49, accent: 0xbc8e62, cut: 'vest', height: 2.09 },
  sava: { name: 'Marshal Sava', coat: 0x68707a, accent: 0xc0b7a0, cut: 'marshal', height: 2.40 },
  olan: { name: 'Olan', coat: 0x706b65, accent: 0xbfa78f, cut: 'workcoat', height: 2.07 },
} as const

export type Person = keyof typeof people
