import type { CombatTarget } from "../entities/combat-target.types";

export interface PelletTargetResult {
  readonly target: CombatTarget | null;
  readonly intersectionDistance: number;
}
