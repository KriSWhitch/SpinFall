import type { EclipseObelisk } from "./eclipse-obelisk";
import type { EnemyState } from "./enemy-state.types";
import type { CombatTarget } from "./combat-target.types";

export function isEclipseObeliskTarget(
  target: CombatTarget,
): target is EclipseObelisk {
  return "kind" in target && target.kind === "obelisk";
}

export function getCombatTargetCandidates(
  enemies: readonly EnemyState[],
  obelisks: readonly EclipseObelisk[],
  coreX: number,
  coreY: number,
  visibilityRadius: number | null,
): CombatTarget[] {
  if (
    !Number.isFinite(coreX) ||
    !Number.isFinite(coreY) ||
    (visibilityRadius !== null &&
      (!Number.isFinite(visibilityRadius) || visibilityRadius <= 0))
  ) {
    throw new RangeError("Combat target visibility values must be valid.");
  }

  const eligibleEnemies =
    visibilityRadius === null
      ? enemies
      : enemies.filter(
          (enemy) =>
            Math.hypot(enemy.x - coreX, enemy.y - coreY) <= visibilityRadius,
        );
  return [...eligibleEnemies, ...obelisks];
}
