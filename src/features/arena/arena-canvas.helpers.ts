import type {
  WeaponSector,
  WeaponSlotRenderState,
} from "@/game/arena/arena-render-state.types";
import { getSlotWorldAngleDeg } from "@/game/engine/turret-angles";
import { formatWeaponStat } from "@/game/arena/rendering/weapon-readout.helpers";

export function getCanvasLabel(
  sectors: readonly WeaponSector[],
  weaponSlots: readonly WeaponSlotRenderState[],
  slotIndex: number | null,
  turretAngleDeg: number,
): string {
  const weapon = weaponSlots.find((item) => item.slotIndex === slotIndex);
  if (weapon?.weaponType === "amplifier") {
    const milestones = weapon.activeMilestones
      .map((milestone) => `${milestone.kind.replaceAll("-", " ")} ${formatWeaponStat(milestone.amount)}`)
      .join(", ");
    return `Arena with six turret slots. Slot ${weapon.slotIndex + 1}, Amplifier, ${weapon.rarity} rarity, level ${weapon.level}, +${formatWeaponStat(weapon.damageBonus * 100)}% damage and +${formatWeaponStat(weapon.attackSpeedBonus * 100)}% attack speed${milestones ? `, milestones ${milestones}` : ""}, no direct attack or cooldown.`;
  }

  const sector = sectors.find((item) => item.slotIndex === slotIndex);
  if (!sector || !weapon) {
    const sectorDescription =
      sectors.length === 1
        ? "one active weapon sector"
        : `${sectors.length} active weapon sectors`;
    return `Arena with a stationary core, six turret slots, and ${sectorDescription}.`;
  }

  const angleDeg = getSlotWorldAngleDeg(turretAngleDeg, sector.slotIndex);
  const damage = formatWeaponStat(weapon.damage);
  const weaponDetails =
    weapon.weaponType === "scatter"
      ? `${damage} damage per pellet, ${weapon.pelletCount} pellets`
      : weapon.weaponType === "railgun"
        ? `${damage} damage per hit, up to ${weapon.maxHits} hits`
        : weapon.weaponType === "tesla"
          ? `${damage} damage per hit, up to ${weapon.maxJumps} jumps`
          : `${damage} damage per shot, up to ${weapon.maxTargets} targets`;
  const milestones = weapon.activeMilestones
    .map((milestone) => `${milestone.kind.replaceAll("-", " ")} ${formatWeaponStat(milestone.amount)}`)
    .join(", ");
  return `Arena with six turret slots. Slot ${sector.slotIndex + 1}, ${weapon.weaponType}, ${weapon.rarity} rarity, level ${weapon.level}, ${weaponDetails}${milestones ? `, milestones ${milestones}` : ""}, ${formatWeaponStat(weapon.cooldownMs)} millisecond cooldown, bearing ${formatWeaponStat(angleDeg)} degrees, range ${formatWeaponStat(sector.range)}, sector ${formatWeaponStat(sector.angleDeg)} degrees.`;
}
