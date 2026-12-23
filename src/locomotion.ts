// World units, seconds and units/s². Combat phases remain in combat.ts.
export const fixed = 1 / 120
export const motion = {
  run: 9.6, accelerate: 108, reverse: 158, brake: 132,
  air: 9, steer: 39, airBrake: 32, apexSteer: 46,
  jump: 12.65, gravity: 26, descent: 29, terminal: 22, cut: 4.5, cutRate: 43,
  coyote: .105,
  buffer: { jump: .135, dodge: .14, slide: .095, light: .16, heavy: .17, vaultStrike: .25 },
  dash: { speed: 12.8, hammer: 9.45, duration: .23, cooldown: .68, protection: .165 },
  slide: { speed: 9.7, end: 3.4, brake: 13, duration: .45, commit: .17 },
  chain: { speed: 9.2, rise: 9.55, vertical: 10.4, climb: 4.15, carry: 1.35, steer: 14, launch: .24, regrab: .36 },
  kick: { speed: 8.9, rise: 10.1, lock: .14 },
  vaultExit: 6.4, mantleExit: 5.6,
} as const
