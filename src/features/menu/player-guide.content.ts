export const PLAYER_GUIDE_SECTIONS = [
  {
    title: "Mission",
    description:
      "Protect the core for 11 minutes. The final assault begins at 10:00. Win by surviving until the arena is clear.",
  },
  {
    title: "Combat",
    description:
      "Rotate the six-slot platform to aim weapon sectors. Equipped weapons select targets and fire automatically.",
  },
  {
    title: "Upgrades",
    description:
      "Collect XP, choose upgrades when you level up, and collect booster chests to strengthen your loadout.",
  },
  {
    title: "Eclipse",
    description:
      "At 5:00, destroy all four stationary Obelisks before the Eclipse boss reaches the core. Regular enemies are hidden outside the light around the core, but turret slots stay visible. The boss is invulnerable while any Obelisk survives.",
  },
] as const;

export const PLAYER_GUIDE_CONTROLS = [
  { input: "A / Left Arrow", action: "Rotate counterclockwise" },
  { input: "D / Right Arrow", action: "Rotate clockwise" },
  { input: "Q / E", action: "Quick 180-degree turn" },
  { input: "Space", action: "Quick pause or resume" },
  { input: "Escape", action: "Open or close Options" },
] as const;

export const PLAYER_GUIDE_PROFILES = [
  {
    id: "swarmer",
    name: "Swarmer",
    description: "A fast threat that becomes dangerous in numbers.",
  },
  {
    id: "tank",
    name: "Tank",
    description: "A slow, durable enemy with high health and core damage.",
  },
  {
    id: "splitter",
    name: "Splitter",
    description: "Splits into three weaker, faster fragments when defeated.",
  },
  {
    id: "conductor",
    name: "Conductor",
    description: "Speeds up nearby enemies while its aura is active.",
  },
  {
    id: "phaser",
    name: "Phaser",
    description: "Warns of its direction before teleporting to a new position.",
  },
  {
    id: "bastion",
    name: "Bastion",
    description:
      "Its active shield reduces damage to itself and nearby enemies.",
  },
  {
    id: "eclipse",
    name: "Eclipse",
    description:
      "Advances on the core and remains invulnerable while any Obelisk survives.",
  },
  {
    id: "obelisk",
    name: "Obelisk",
    description:
      "One of four stationary objectives. Destroy them all before the Eclipse boss breaches the core.",
  },
] as const;
