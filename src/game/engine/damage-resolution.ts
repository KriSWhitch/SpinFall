import type { Bastion } from "../entities/bastion";
import type { CombatTarget } from "../entities/combat-target";
import { isEclipseObeliskTarget } from "../entities/combat-target";

export interface WeaponDamageResult {
  readonly damageDealt: number;
  readonly defeated: boolean;
}

export function applyWeaponDamage(
  target: CombatTarget,
  damage: number,
  bastions: readonly Bastion[] = [],
): WeaponDamageResult {
  if (
    !Number.isFinite(damage) ||
    damage < 0 ||
    !Number.isFinite(target.health) ||
    !Number.isFinite(target.x) ||
    !Number.isFinite(target.y)
  ) {
    throw new RangeError("Weapon damage and target values must be finite and valid.");
  }

  let damageReduction = 0;
  for (const bastion of isEclipseObeliskTarget(target) ? [] : bastions) {
    if (
      !Number.isFinite(bastion.x) ||
      !Number.isFinite(bastion.y) ||
      !Number.isFinite(bastion.health) ||
      !Number.isFinite(bastion.shieldConfig.shieldRadius) ||
      bastion.shieldConfig.shieldRadius < 0 ||
      !Number.isFinite(bastion.shieldConfig.damageReduction) ||
      bastion.shieldConfig.damageReduction < 0 ||
      bastion.shieldConfig.damageReduction > 1
    ) {
      throw new RangeError("Bastion shield values must be finite.");
    }
    if (!bastion.shieldActive || bastion.health <= 0) {
      continue;
    }

    const deltaX = target.x - bastion.x;
    const deltaY = target.y - bastion.y;
    const radius = bastion.shieldConfig.shieldRadius;
    if (deltaX * deltaX + deltaY * deltaY <= radius * radius) {
      damageReduction = Math.max(
        damageReduction,
        bastion.shieldConfig.damageReduction,
      );
    }
  }

  const damageDealt = damage * (1 - damageReduction);
  const wasAlive = target.health > 0;
  target.health = Math.max(0, target.health - damageDealt);
  return {
    damageDealt,
    defeated: wasAlive && target.health === 0,
  };
}
