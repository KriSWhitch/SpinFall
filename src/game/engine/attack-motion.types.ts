export interface AttackPoint {
  readonly x: number;
  readonly y: number;
}

export interface MovingAttackState {
  readonly id: string;
  readonly position: AttackPoint;
  readonly direction: AttackPoint;
  readonly speedPxPerSecond: number;
  readonly remainingRange: number;
  readonly radius: number;
}

export interface MovingEnemyBounds {
  readonly id: string;
  readonly previousPosition: AttackPoint;
  readonly currentPosition: AttackPoint;
  readonly radius: number;
}

export interface SweptAttackCollision {
  readonly targetId: string;
  readonly fraction: number;
  readonly distance: number;
  readonly position: AttackPoint;
}

export interface AttackMovementResult {
  readonly state: MovingAttackState | null;
  readonly collision: SweptAttackCollision | null;
  readonly traveledDistance: number;
}
