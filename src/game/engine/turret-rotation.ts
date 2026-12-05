import { normalizeAngleDegrees } from "./turret-angles";

type RotationDirection = -1 | 1;

export interface TurretRotationOptions {
  initialAngleDeg?: number;
  rotationSpeedDegPerSecond?: number;
  quickTurnDurationMs?: number;
}

interface QuickTurn {
  direction: RotationDirection;
  startAngleDeg: number;
  elapsedMs: number;
}

const COUNTERCLOCKWISE_KEYS = new Set(["a", "arrowleft"]);
const CLOCKWISE_KEYS = new Set(["d", "arrowright"]);
const PHYSICAL_KEY_CODES: Readonly<Record<string, string>> = {
  KeyA: "a",
  KeyD: "d",
  KeyQ: "q",
  KeyE: "e",
  ArrowLeft: "arrowleft",
  ArrowRight: "arrowright",
};
const TURNTABLE_CONTROL_KEYS = new Set([
  ...COUNTERCLOCKWISE_KEYS,
  ...CLOCKWISE_KEYS,
  "q",
  "e",
]);
const DEFAULT_ROTATION_SPEED_DEG_PER_SECOND = 120;
const DEFAULT_QUICK_TURN_DURATION_MS = 135;

export class TurretRotation {
  private readonly heldKeys = new Set<string>();
  private readonly rotationSpeedDegPerSecond: number;
  private readonly quickTurnDurationMs: number;
  private currentAngleDeg: number;
  private quickTurn: QuickTurn | null = null;

  constructor(options: TurretRotationOptions = {}) {
    this.currentAngleDeg = normalizeAngleDegrees(options.initialAngleDeg ?? 0);
    this.rotationSpeedDegPerSecond =
      options.rotationSpeedDegPerSecond ??
      DEFAULT_ROTATION_SPEED_DEG_PER_SECOND;
    this.quickTurnDurationMs =
      options.quickTurnDurationMs ?? DEFAULT_QUICK_TURN_DURATION_MS;

    if (
      !Number.isFinite(this.rotationSpeedDegPerSecond) ||
      this.rotationSpeedDegPerSecond <= 0
    ) {
      throw new RangeError("Rotation speed must be a positive finite number.");
    }

    if (
      !Number.isFinite(this.quickTurnDurationMs) ||
      this.quickTurnDurationMs < 120 ||
      this.quickTurnDurationMs > 150
    ) {
      throw new RangeError("Quick-turn duration must be between 120 and 150 ms.");
    }
  }

  get angleDeg(): number {
    return this.currentAngleDeg;
  }

  reset(angleDeg = 0): void {
    this.currentAngleDeg = normalizeAngleDegrees(angleDeg);
    this.clearHeldInputs();
    this.quickTurn = null;
  }

  handleKeyDown(
    key: string,
    isActive: boolean,
    repeat = false,
    code?: string,
  ): boolean {
    if (!isActive) {
      return false;
    }

    const normalizedKey = normalizeTurretKey(key, code);
    if (
      COUNTERCLOCKWISE_KEYS.has(normalizedKey) ||
      CLOCKWISE_KEYS.has(normalizedKey)
    ) {
      this.heldKeys.add(normalizedKey);
      return true;
    }

    if (normalizedKey === "q" || normalizedKey === "e") {
      if (repeat) {
        return false;
      }

      this.quickTurn = {
        direction: normalizedKey === "q" ? -1 : 1,
        startAngleDeg: this.currentAngleDeg,
        elapsedMs: 0,
      };
      return true;
    }

    return false;
  }

  handleKeyUp(key: string, code?: string): boolean {
    return this.heldKeys.delete(normalizeTurretKey(key, code));
  }

  clearHeldInputs(): void {
    this.heldKeys.clear();
  }

  update(deltaMs: number, isActive: boolean): void {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError("Rotation delta must be a finite, non-negative number.");
    }

    if (!isActive) {
      return;
    }

    if (this.quickTurn !== null) {
      this.updateQuickTurn(deltaMs);
      return;
    }

    const direction = this.getHeldDirection();
    this.currentAngleDeg = normalizeAngleDegrees(
      this.currentAngleDeg +
        direction * this.rotationSpeedDegPerSecond * (deltaMs / 1000),
    );
  }

  private updateQuickTurn(deltaMs: number): void {
    const quickTurn = this.quickTurn;
    if (quickTurn === null) {
      return;
    }

    quickTurn.elapsedMs = Math.min(
      quickTurn.elapsedMs + deltaMs,
      this.quickTurnDurationMs,
    );
    const progress = quickTurn.elapsedMs / this.quickTurnDurationMs;
    this.currentAngleDeg = normalizeAngleDegrees(
      quickTurn.startAngleDeg + quickTurn.direction * 180 * progress,
    );

    if (progress === 1) {
      this.quickTurn = null;
    }
  }

  private getHeldDirection(): RotationDirection | 0 {
    let counterclockwiseHeld = false;
    let clockwiseHeld = false;

    for (const key of this.heldKeys) {
      counterclockwiseHeld ||= COUNTERCLOCKWISE_KEYS.has(key);
      clockwiseHeld ||= CLOCKWISE_KEYS.has(key);
    }

    if (counterclockwiseHeld === clockwiseHeld) {
      return 0;
    }

    return counterclockwiseHeld ? -1 : 1;
  }
}

function normalizeTurretKey(key: string, code?: string): string {
  const normalizedKey = key.toLowerCase();
  if (TURNTABLE_CONTROL_KEYS.has(normalizedKey)) {
    return normalizedKey;
  }
  return (code && PHYSICAL_KEY_CODES[code]) || normalizedKey;
}
