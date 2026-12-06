import { WEAPON_CHIP_CONFIGS } from "@/game/config/game-config";
import type {
  WeaponConfig,
  WeaponDefinition,
} from "@/game/config/game-config.types";
import type { RewardAffixInstance } from "@/game/config/progression-config.types";
import {
  formatCatalogName,
  formatPercent,
  formatRewardAffixEffect,
  formatRewardAffixName,
  capitalize,
} from "@/features/shared/presentation-formatters";
import { getEffectiveWeaponDefinition } from "@/game/loadout/weapon-progression";
import type {
  LoadoutState,
  StashCell,
  WeaponInstance,
} from "@/game/loadout/loadout.types";
import type { StashCellDetails } from "./stash-presentation.types";

export function getStashCellContent(cell: StashCell): string {
  if (!cell) {
    return "Empty";
  }
  if (cell.kind === "weapon") {
    return capitalize(cell.weapon.type);
  }
  return `${cell.type === "damage" ? "Damage" : "Attack Speed"} Chip`;
}

export function getStashCellLabel(cell: StashCell, index: number): string {
  const key = index === 9 ? 0 : index + 1;
  const content = getStashCellContent(cell);
  return cell?.kind === "chip"
    ? `Quickbar cell ${key}, ${content}, stack of ${cell.count}`
    : `Quickbar cell ${key}, ${content}`;
}

export function getStashCellDetails(
  cell: StashCell,
): StashCellDetails | null {
  if (cell === null) {
    return null;
  }
  if (cell.kind === "chip") {
    const benefit =
      cell.type === "damage"
        ? `${formatPercent(WEAPON_CHIP_CONFIGS.damage.damageBonus)} damage`
        : `${formatPercent(WEAPON_CHIP_CONFIGS["attack-speed"].attackSpeedBonus)} attack speed`;
    return {
      title: `${formatCatalogName(cell.type)} Chip`,
      subtitle: `Stack of ${cell.count}`,
      lines: [
        `Benefit: +${benefit} per chip`,
        ...cell.affixes.map((affix) =>
          formatAffixDetail(affix, `${formatCatalogName(cell.type)} chip, per chip`),
        ),
      ],
    };
  }

  const { weapon } = cell;
  const definition = getEffectiveWeaponDefinition(weapon);
  return {
    title: formatCatalogName(weapon.type),
    subtitle: `${capitalize(weapon.rarity)} · Level ${weapon.level}`,
    lines: [
      ...getWeaponStatLines(definition),
      `Attached chips: ${formatAttachedChips(weapon)}`,
      ...weapon.affixes.map((affix) => formatAffixDetail(affix, "weapon")),
      ...weapon.chips.flatMap((chip) =>
        chip.affixes.map((affix) =>
          formatAffixDetail(
            affix,
            `${formatCatalogName(chip.type)} chip x${chip.count}, per chip`,
          ),
        ),
      ),
    ],
  };
}

export function getQuickbarInstruction(
  loadout: LoadoutState,
  selectedStashIndex: number,
): string {
  const cell = loadout.stash[selectedStashIndex] ?? null;
  const content = getStashCellContent(cell);
  return cell?.kind === "chip"
    ? `Selected ${content}. Choose an attacking weapon slot; Amplifiers cannot hold chips.`
    : `Selected ${content}. Choose a drum slot.`;
}

function getWeaponStatLines(definition: WeaponDefinition): string[] {
  switch (definition.type) {
    case "gatling":
      return formatAttackingWeaponStats(
        definition.config,
        "per shot",
        [`Targets: ${definition.config.maxTargets}`],
      );
    case "scatter":
      return formatAttackingWeaponStats(
        definition.config,
        "per pellet",
        [`Pellets: ${definition.config.pelletCount}`],
      );
    case "railgun":
      return formatAttackingWeaponStats(
        definition.config,
        "per hit",
        [`Maximum hits: ${definition.config.maxHits}`],
      );
    case "tesla":
      return formatAttackingWeaponStats(
        definition.config,
        "per hit",
        [`Maximum jumps: ${definition.config.maxJumps}`],
      );
    case "amplifier":
      return [
        "Passive support",
        `Damage bonus: +${formatPercent(definition.config.damageBonus)}`,
        `Attack-speed bonus: +${formatPercent(definition.config.attackSpeedBonus)}`,
        "No attack or cooldown",
      ];
  }
}

function formatAttackingWeaponStats(
  config: WeaponConfig,
  damageUnit: string,
  typeSpecificDetails: readonly string[],
): string[] {
  return [
    `Damage: ${formatNumber(config.damage)} ${damageUnit}`,
    ...typeSpecificDetails,
    `Cooldown: ${Math.round(config.attackIntervalMs)} ms`,
    `Range: ${formatNumber(config.range)}`,
    `Sector: ${Math.round(config.sectorAngleDeg)}°`,
  ];
}

function formatAttachedChips(weapon: WeaponInstance): string {
  return weapon.chips.length === 0
    ? "None"
    : weapon.chips
        .map(
          (chip) =>
            `${formatCatalogName(chip.type)} x${chip.count}`,
        )
        .join(", ");
}

function formatAffixDetail(
  affix: RewardAffixInstance,
  source: string,
): string {
  return `${formatRewardAffixName(affix.group, affix.slot)} T${affix.tier} (${source}): ${formatRewardAffixEffect(affix.effect)}`;
}

function formatNumber(value: number): string {
  return Number.isInteger(value)
    ? `${value}`
    : `${Number(value.toFixed(1))}`;
}
