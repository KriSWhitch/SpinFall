export type RotationDirection = -1 | 1;

export interface TurretRotationOptions {
  initialAngleDeg?: number;
  rotationSpeedDegPerSecond?: number;
  quickTurnDurationMs?: number;
}

export interface QuickTurn {
  direction: RotationDirection;
  startAngleDeg: number;
  elapsedMs: number;
}
