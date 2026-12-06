export const COUNTERCLOCKWISE_KEYS = new Set(["a", "arrowleft"]);
export const CLOCKWISE_KEYS = new Set(["d", "arrowright"]);
export const PHYSICAL_KEY_CODES: Readonly<Record<string, string>> = {
  KeyA: "a",
  KeyD: "d",
  KeyQ: "q",
  KeyE: "e",
  ArrowLeft: "arrowleft",
  ArrowRight: "arrowright",
};
export const TURNTABLE_CONTROL_KEYS = new Set([
  ...COUNTERCLOCKWISE_KEYS,
  ...CLOCKWISE_KEYS,
  "q",
  "e",
]);
export const DEFAULT_ROTATION_SPEED_DEG_PER_SECOND = 120;
export const DEFAULT_QUICK_TURN_DURATION_MS = 135;
