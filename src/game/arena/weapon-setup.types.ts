import type { WeaponDefinition } from "../config/game-config.types";
import type { GatlingCombatSystem } from "../engine/gatling-combat";
import type { RailgunCombatSystem } from "../engine/railgun-combat";
import type { ScatterCombatSystem } from "../engine/scatter-combat";
import type { TeslaCombatSystem } from "../engine/tesla-combat";
import type {
  WeaponSector,
  WeaponSlotRenderState,
} from "./arena-render-state.types";

export type ArenaWeaponSystem =
  | {
      readonly slotIndex: number;
      readonly type: "gatling";
      readonly system: GatlingCombatSystem;
    }
  | {
      readonly slotIndex: number;
      readonly type: "scatter";
      readonly system: ScatterCombatSystem;
    }
  | {
      readonly slotIndex: number;
      readonly type: "railgun";
      readonly system: RailgunCombatSystem;
    }
  | {
      readonly slotIndex: number;
      readonly type: "tesla";
      readonly system: TeslaCombatSystem;
    };

export interface ArenaWeaponSetup {
  readonly weaponSlots: readonly (WeaponDefinition | null)[];
  readonly weaponSystems: readonly ArenaWeaponSystem[];
  readonly weaponSlotReadouts: readonly WeaponSlotRenderState[];
  readonly sectors: readonly WeaponSector[];
}
