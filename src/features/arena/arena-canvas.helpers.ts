import type {
  WeaponSector,
  WeaponSlotRenderState,
} from "@/game/arena/arena-render-state.types";
import { getSlotWorldAngleDeg } from "@/game/engine/turret-angles";

export function getCanvasLabel(
  sectors: readonly WeaponSector[],
  weaponSlots: readonly WeaponSlotRenderState[],
  slotIndex: number | null,
  turretAngleDeg: number,
): string {
  const weapon = weaponSlots.find((item) => item.slotIndex === slotIndex);
  if (weapon?.weaponType === "amplifier") {
    const milestones = weapon.activeMilestones
      .map((milestone) => `${milestone.kind.replaceAll("-", " ")} ${milestone.amount}`)
      .join(", ");
    return `Arena with six turret slots. Slot ${weapon.slotIndex + 1}, Amplifier, ${weapon.rarity} rarity, level ${weapon.level}, +${Math.round(weapon.damageBonus * 100)}% damage and +${Math.round(weapon.attackSpeedBonus * 100)}% attack speed${milestones ? `, milestones ${milestones}` : ""}, no direct attack or cooldown.`;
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
  const weaponDetails =
    weapon.weaponType === "scatter"
      ? `${weapon.damage} damage per pellet, ${weapon.pelletCount} pellets`
      : weapon.weaponType === "railgun"
        ? `${weapon.damage} damage per hit, up to ${weapon.maxHits} hits`
        : weapon.weaponType === "tesla"
          ? `${weapon.damage} damage per hit, up to ${weapon.maxJumps} jumps`
          : `${weapon.damage} damage per shot, up to ${weapon.maxTargets} targets`;
  const milestones = weapon.activeMilestones
    .map((milestone) => `${milestone.kind.replaceAll("-", " ")} ${milestone.amount}`)
    .join(", ");
  return `Arena with six turret slots. Slot ${sector.slotIndex + 1}, ${weapon.weaponType}, ${weapon.rarity} rarity, level ${weapon.level}, ${weaponDetails}${milestones ? `, milestones ${milestones}` : ""}, ${Math.round(weapon.cooldownMs)} millisecond cooldown, bearing ${angleDeg.toFixed(1)} degrees, range ${sector.range}, sector ${sector.angleDeg} degrees.`;
}
