import { CORE_CONFIG } from "@/game/config/game-config";
import { RUN_PROGRESSION_CONFIG } from "@/game/config/progression-config";
import type { HudSnapshot } from "@/game/engine/game-ui-bridge.types";

export const INITIAL_HUD: HudSnapshot = {
  elapsedMs: 0,
  coreHealth: CORE_CONFIG.maxHealth,
  maxCoreHealth: CORE_CONFIG.maxHealth,
  level: 1,
  xpIntoCurrentLevel: 0,
  xpForNextLevel: RUN_PROGRESSION_CONFIG.level.firstThresholdXp,
  globalPerks: [],
};