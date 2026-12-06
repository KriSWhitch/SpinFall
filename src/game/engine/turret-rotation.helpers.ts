import {
  PHYSICAL_KEY_CODES,
  TURNTABLE_CONTROL_KEYS,
} from "./turret-rotation.constants";

export function normalizeTurretKey(key: string, code?: string): string {
  const normalizedKey = key.toLowerCase();
  if (TURNTABLE_CONTROL_KEYS.has(normalizedKey)) {
    return normalizedKey;
  }
  return (code && PHYSICAL_KEY_CODES[code]) || normalizedKey;
}
