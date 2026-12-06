export interface CoreCollisionResult {
  readonly damagedEnemyIds: readonly string[];
  readonly health: number;
  readonly defeated: boolean;
}
