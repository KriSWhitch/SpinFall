import {
  type WeaponType,
  type SpawnScheduleConfig,
  type WeaponDefinition,
} from "../config/game-config";
import {
  createArenaEventConfig,
  type ArenaEventConfig,
} from "../config/arena-event-config";
import { EclipseEncounter } from "./eclipse-encounter";
import { Bastion } from "../entities/bastion";
import { Conductor } from "../entities/conductor";
import {
  getCombatTargetCandidates,
  isEclipseObeliskTarget,
  type CombatTarget,
} from "../entities/combat-target";
import {
  moveEnemyTowardCore,
  type EnemyState,
} from "../entities/enemy-state";
import { Phaser } from "../entities/phaser";
import { Splitter, SplitterFragment } from "../entities/splitter";
import {
  applyAmplifierBonuses,
  applyGlobalPerkBonuses,
  capWeaponDefinition,
  getAmplifierBonuses,
  type AmplifierBonuses,
} from "./amplifier-bonuses";
import {
  createActiveWeaponAttacks,
  toWeaponAttackRenderStates,
  updateActiveWeaponAttacks,
  type ActiveWeaponAttack,
} from "./active-weapon-attacks";
import { ConductorAuraSystem } from "./conductor-aura";
import { CoreCollisionSystem } from "./core-collision";
import { EnemySpawner } from "./enemy-spawner";
import { GatlingCombatSystem } from "./gatling-combat";
import {
  GameUiBridge,
  type GameSemanticEvent,
  type HudSnapshot,
  type RunResultSnapshot,
  type RunStatisticsSnapshot,
} from "./game-ui-bridge";
import { RailgunCombatSystem } from "./railgun-combat";
import { RunState } from "./run-state";
import { RewardPickupSystem } from "./reward-pickups";
import {
  generateRewardOffer,
  type RewardOption,
} from "./reward-generation";
import {
  resolveRewardChoice as resolveRewardChoiceState,
  type RewardChoiceAction,
  type RewardChoiceResult,
} from "./reward-resolution";
import {
  RunProgressionState,
  getLevelXpThreshold,
  type RunProgressionSnapshot,
} from "./run-progression-state";
import {
  cloneRewardAffixInstances,
  getActiveWeaponMilestones,
  REWARD_RARITIES,
  RUN_PROGRESSION_CONFIG,
} from "../config/progression-config";
import { ScatterCombatSystem } from "./scatter-combat";
import { SplitterFamilyTracker } from "./splitter-family-tracker";
import { TeslaCombatSystem } from "./tesla-combat";
import { getSlotWorldAngleDeg } from "./turret-angles";
import { TurretRotation } from "./turret-rotation";
import { createRewardEligibilityEvent } from "./reward-eligibility";
import type { RandomSource } from "./random-source";
import {
  applyChipToWeapon as applyChipToWeaponState,
  commitReforge as commitReforgeState,
  createReforgeOffer as createReforgeOfferState,
  createInitialLoadout,
  createWeaponInstance,
  fuseDuplicateWeapons as fuseDuplicateWeaponsState,
  getBaseWeaponDefinition,
  getEffectiveWeaponDefinition,
  moveSlotWeaponToStash as moveSlotWeaponToStashState,
  moveStashItem as moveStashItemState,
  moveStashWeaponToSlot as moveStashWeaponToSlotState,
  swapWeaponSlots as swapWeaponSlotsState,
  type LoadoutOperationResult,
  type LoadoutState,
  type ReforgeOffer,
  type ReforgeOfferResult,
  type WeaponInstance,
  type WeaponLocation,
} from "./loadout-state";
import type {
  ArenaWeaponSectorPreview,
  ArenaRenderState,
  EnemyBehaviorRenderState,
  WeaponSlotRenderState,
  WeaponSector,
} from "./canvas-renderer";
import { toArenaEnemyRenderState } from "./canvas-renderer";
import type { WeaponAttackLaunch } from "./weapon-attack-launch";

export interface ArenaSessionOptions {
  readonly mode?: ArenaSessionMode;
  readonly testScenario?: ArenaTestScenario;
  readonly eventConfig?: Partial<ArenaEventConfig>;
  readonly weaponSlots?: readonly (WeaponDefinition | null)[];
  readonly loadout?: LoadoutState;
  readonly spawnSchedule?: SpawnScheduleConfig;
  readonly random?: RandomSource;
}

export type ArenaSessionMode = "normal" | "test";
export type ArenaTestScenario = "eclipse-boss" | "final-assault";

const TEST_SCENARIO_PROGRESSION = {
  "eclipse-boss": {
    level: 12,
    globalPerkStacks: { damage: 3, "attack-speed": 2, range: 2 },
  },
  "final-assault": {
    level: 21,
    globalPerkStacks: { damage: 4, "attack-speed": 3, range: 3 },
  },
} as const satisfies Record<
  ArenaTestScenario,
  {
    readonly level: number;
    readonly globalPerkStacks: {
      readonly damage: number;
      readonly "attack-speed": number;
      readonly range: number;
    };
  }
>;

type ArenaWeaponSystem =
  | { readonly slotIndex: number; readonly type: "gatling"; readonly system: GatlingCombatSystem }
  | { readonly slotIndex: number; readonly type: "scatter"; readonly system: ScatterCombatSystem }
  | { readonly slotIndex: number; readonly type: "railgun"; readonly system: RailgunCombatSystem }
  | { readonly slotIndex: number; readonly type: "tesla"; readonly system: TeslaCombatSystem };

type RewardChoiceEvent = Extract<
  GameSemanticEvent,
  { readonly type: "booster-chest-collected" | "level-up-queued" }
>;

export class ArenaSession {
  readonly runState = new RunState();
  readonly eventConfig: Readonly<ArenaEventConfig>;
  private readonly eclipseEncounter: EclipseEncounter;
  private readonly progressionState = new RunProgressionState();
  private readonly rewardPickups: RewardPickupSystem;
  private readonly random: RandomSource;
  private readonly testScenario: ArenaTestScenario | undefined;
  readonly rotation = new TurretRotation();
  readonly uiBridge = new GameUiBridge();
  private readonly enemies: EnemyState[] = [];
  private readonly enemySpawner: EnemySpawner;
  private loadout: LoadoutState;
  private readonly weaponDefinitionOverrides = new Map<string, WeaponDefinition>();
  private weaponSlots: readonly (WeaponDefinition | null)[] = [];
  private weaponSystems: readonly ArenaWeaponSystem[] = [];
  private weaponSlotReadouts: readonly WeaponSlotRenderState[] = [];
  private sectors: readonly WeaponSector[] = [];
  private readonly conductorAura = new ConductorAuraSystem();
  private readonly splitterFamilies = new SplitterFamilyTracker();
  private readonly completedDefeatIdentities = new Set<string>();
  private completedEnemyDefeats = 0;
  private runStartLoadoutSnapshot: LoadoutState | null = null;
  private pendingRewardChoiceCount = 0;
  private rewardChoiceResumePhase: "running" | "paused" | null = null;
  private nextRewardWeaponId = 0;
  private readonly coreCollision = new CoreCollisionSystem(this.uiBridge);
  private activeWeaponAttacks: ActiveWeaponAttack[] = [];
  private nextWeaponAttackId = 0;

  constructor(options: ArenaSessionOptions = {}) {
    this.eventConfig = createArenaEventConfig(options.eventConfig);
    const mode = options.mode ?? "normal";
    if (options.testScenario && mode !== "test") {
      throw new RangeError("Test scenarios can only be used in Test Arena mode.");
    }
    this.testScenario = options.testScenario;
    this.eclipseEncounter = new EclipseEncounter(
      this.eventConfig,
      this.testScenario === "final-assault",
    );
    if (options.loadout) {
      this.loadout = cloneLoadoutState(options.loadout);
    } else if (options.weaponSlots) {
      const initialLoadout = createInitialLoadout(mode);
      this.loadout = {
        ...initialLoadout,
        weaponSlots: options.weaponSlots.map((definition, slotIndex) => {
          if (!definition) {
            return null;
          }
          const instance = createWeaponInstance(
            definition.type,
            `custom-${slotIndex}-${definition.type}`,
          );
          this.weaponDefinitionOverrides.set(instance.id, definition);
          return instance;
        }),
      };
    } else {
      this.loadout = createInitialLoadout(mode);
    }
    validateLoadoutShape(this.loadout);
    this.random = options.random ?? Math.random;
    this.rewardPickups = new RewardPickupSystem(this.random);
    this.enemySpawner = new EnemySpawner(
      options.spawnSchedule,
      this.random,
      mode === "test",
    );
    this.seedTestScenarioProgression();
    this.rebuildWeaponSetup();

    this.uiBridge.subscribeToEvents((event) => {
      if (event.type === "reward-eligibility") {
        this.recordCompletedEnemyDefeat(event);
      }
      if (event.type === "run-defeated" || event.type === "run-won") {
        this.runState.end();
        this.rewardPickups.reset();
        this.activeWeaponAttacks = [];
        this.uiBridge.publishAudioCue(
          event.type === "run-won" ? "run-won" : "run-defeated",
        );
        this.uiBridge.publishEvent({
          type: "run-result",
          result: this.getRunResultSnapshot(
            event.type === "run-won" ? "victory" : "defeat",
          ),
        });
        this.publishHud(true);
      }
    });
  }

  start(): boolean {
    if (!this.runState.start()) {
      return false;
    }
    this.advanceToTestScenarioStart();
    this.runStartLoadoutSnapshot ??= cloneLoadoutState(this.loadout);
    this.uiBridge.publishEvent({ type: "run-started" });
    this.uiBridge.publishAudioCue("run-start");
    this.publishHud();
    return true;
  }

  pause(): boolean {
    if (!this.runState.pause()) {
      return false;
    }
    this.rotation.clearHeldInputs();
    this.uiBridge.publishEvent({ type: "run-paused" });
    return true;
  }

  resume(): boolean {
    if (this.pendingRewardChoiceCount > 0) {
      return false;
    }
    if (!this.runState.resume()) {
      return false;
    }
    this.uiBridge.publishEvent({ type: "run-resumed" });
    return true;
  }

  restart(): boolean {
    if (!this.runStartLoadoutSnapshot || !this.runState.restart()) {
      return false;
    }

    this.loadout = cloneLoadoutState(this.runStartLoadoutSnapshot);
    this.progressionState.reset();
    this.rewardPickups.reset();
    this.pendingRewardChoiceCount = 0;
    this.rewardChoiceResumePhase = null;
    this.enemies.length = 0;
    this.eclipseEncounter.reset(this.testScenario === "final-assault");
    this.splitterFamilies.reset();
    this.completedDefeatIdentities.clear();
    this.completedEnemyDefeats = 0;
    this.coreCollision.reset();
    this.rotation.reset();
    this.activeWeaponAttacks = [];
    this.nextWeaponAttackId = 0;
    this.advanceToTestScenarioStart();
    this.seedTestScenarioProgression();
    this.rebuildWeaponSetup();
    this.uiBridge.resetHudThrottle();
    this.uiBridge.publishEvent({ type: "run-restarted" });
    this.publishHud(true);
    return true;
  }

  update(deltaMs: number, width: number, height: number): void {
    if (this.runState.phase !== "running") {
      return;
    }

    if (
      this.eclipseEncounter.update(this.runState.elapsedMs, width, height)
    ) {
      this.uiBridge.publishEvent({ type: "run-defeated" });
      return;
    }

    this.rotation.update(deltaMs, true);
    const previousEnemyPositions = new Map(
      this.enemies.map((enemy) => [
        enemy.id,
        { x: enemy.x, y: enemy.y },
      ]),
    );

    const elapsedMs = this.runState.elapsedMs;
    const finalAssaultActive =
      elapsedMs >= this.eventConfig.finalAssaultStartMs &&
      elapsedMs < this.eventConfig.finalAssaultEndMs;
    if (elapsedMs < this.eventConfig.finalAssaultEndMs) {
      const activeElites = this.enemies.filter(isEliteEnemy);
      const spawnPacing = this.eclipseEncounter.isActive
        ? {
            intervalMultiplier:
              this.eventConfig.eclipseSpawnIntervalMultiplier,
          }
        : finalAssaultActive
          ? {
              intervalOverrideMs:
                this.eventConfig.finalAssaultSpawnIntervalMs,
            }
          : {};
      this.enemies.push(
        ...this.enemySpawner.update(
          deltaMs,
          this.runState.phase,
          width,
          height,
          {
            activeEliteCount: activeElites.length,
            totalEnemyCount: this.enemies.length,
          },
          spawnPacing,
        ),
      );
    }

    const coreX = width / 2;
    const coreY = height / 2;
    const bastions = this.enemies.filter(
      (enemy): enemy is Bastion => enemy instanceof Bastion,
    );
    for (const enemy of this.enemies) {
      if (!previousEnemyPositions.has(enemy.id)) {
        previousEnemyPositions.set(enemy.id, { x: enemy.x, y: enemy.y });
      }
    }
    this.updateEnemies(deltaMs, width, height, coreX, coreY);
    const combatTargets: CombatTarget[] = [
      ...this.enemies,
      ...this.eclipseEncounter.damageableObelisks,
    ];
    const targetCandidates = this.getWeaponTargetCandidates(coreX, coreY);
    const targetBounds = combatTargets.map((target) => ({
      id: target.id,
      previousPosition:
        previousEnemyPositions.get(target.id) ?? { x: target.x, y: target.y },
      currentPosition: { x: target.x, y: target.y },
      radius: target.config.radius,
    }));
    this.activeWeaponAttacks = updateActiveWeaponAttacks(
      this.activeWeaponAttacks,
      deltaMs,
      targetBounds,
      combatTargets,
      bastions,
      (target) => this.handleCombatTargetDefeated(target),
      targetCandidates,
    );
    this.updateWeapons(deltaMs, coreX, coreY, targetCandidates);
    if (this.declareVictoryIfClear(elapsedMs)) {
      this.publishHud();
      return;
    }

    this.updateRewardPickups(deltaMs, width, height);
    if (this.runState.phase !== "running") {
      this.publishHud();
      return;
    }
    this.coreCollision.update(this.enemies, width, height);
    if (this.declareVictoryIfClear(elapsedMs)) {
      this.publishHud();
      return;
    }
    this.publishHud();
  }

  getHudSnapshot(): HudSnapshot {
    const progression = this.progressionState.getSnapshot();
    return {
      elapsedMs: this.runState.elapsedMs,
      coreHealth: this.coreCollision.health,
      maxCoreHealth: this.coreCollision.maxHealth,
      level: progression.level,
      xpIntoCurrentLevel: progression.xpIntoCurrentLevel,
      xpForNextLevel: progression.xpForNextLevel,
      globalPerks: progression.globalPerkInstances,
    };
  }

  getLoadoutSnapshot(): LoadoutState {
    return cloneLoadoutState(this.loadout);
  }

  getProgressionSnapshot(): RunProgressionSnapshot {
    return this.progressionState.getSnapshot();
  }

  getRunStatisticsSnapshot(): RunStatisticsSnapshot {
    return {
      elapsedMs: this.runState.elapsedMs,
      level: this.progressionState.getSnapshot().level,
      completedEnemyDefeats: this.completedEnemyDefeats,
    };
  }

  getRunResultSnapshot(
    outcome: RunResultSnapshot["outcome"],
  ): RunResultSnapshot {
    return {
      ...this.getRunStatisticsSnapshot(),
      outcome,
    };
  }

  getWeaponSectorPreview(
    sourceType: "stash" | "slot",
    sourceIndex: number,
    targetSlotIndex: number,
  ): ArenaWeaponSectorPreview | null {
    if (
      this.runState.phase !== "ready" &&
      this.runState.phase !== "paused"
    ) {
      return null;
    }

    const result =
      sourceType === "stash"
        ? moveStashWeaponToSlotState(
            this.loadout,
            sourceIndex,
            targetSlotIndex,
          )
        : swapWeaponSlotsState(
            this.loadout,
            sourceIndex,
            targetSlotIndex,
          );
    if (!result.ok) {
      return null;
    }

    const baseSlots = result.state.weaponSlots.map((weapon) =>
      weapon ? this.getBaseWeaponDefinition(weapon) : null,
    );
    const progression = this.progressionState.getSnapshot();
    const candidateSlots = applyAmplifierBonusesToSlots(
      result.state.weaponSlots.map((weapon) =>
        weapon ? this.getWeaponDefinition(weapon) : null,
      ),
      baseSlots,
      progression.globalPerkStacks,
      progression.globalPerkInstances,
    );
    const weapon = candidateSlots[targetSlotIndex];
    if (!weapon || weapon.type === "amplifier") {
      return null;
    }

    const weaponSlot = createWeaponSlotReadouts(
      candidateSlots,
      result.state.weaponSlots,
    ).find(
      (readout) => readout.slotIndex === targetSlotIndex,
    );
    if (!weaponSlot || weaponSlot.weaponType === "amplifier") {
      return null;
    }

    return {
      sector: {
        slotIndex: targetSlotIndex,
        range: weapon.config.range,
        angleDeg: weapon.config.sectorAngleDeg,
      },
      weaponSlot,
    };
  }

  moveStashItem(
    sourceIndex: number,
    destinationIndex: number,
  ): LoadoutOperationResult {
    return this.runLoadoutOperation((state) =>
      moveStashItemState(state, sourceIndex, destinationIndex),
    );
  }

  moveStashWeaponToSlot(
    stashIndex: number,
    slotIndex: number,
  ): LoadoutOperationResult {
    return this.runLoadoutOperation((state) =>
      moveStashWeaponToSlotState(state, stashIndex, slotIndex),
    );
  }

  moveSlotWeaponToStash(
    slotIndex: number,
    stashIndex: number,
  ): LoadoutOperationResult {
    return this.runLoadoutOperation((state) =>
      moveSlotWeaponToStashState(state, slotIndex, stashIndex),
    );
  }

  swapWeaponSlots(
    sourceIndex: number,
    destinationIndex: number,
  ): LoadoutOperationResult {
    return this.runLoadoutOperation((state) =>
      swapWeaponSlotsState(state, sourceIndex, destinationIndex),
    );
  }

  applyChipToWeapon(
    stashIndex: number,
    slotIndex: number,
  ): LoadoutOperationResult {
    return this.runLoadoutOperation((state) =>
      applyChipToWeaponState(state, stashIndex, slotIndex),
    );
  }

  fuseDuplicateWeapons(
    retainedLocation: WeaponLocation,
    consumedLocation: WeaponLocation,
  ): LoadoutOperationResult {
    return this.runLoadoutOperation((state) =>
      fuseDuplicateWeaponsState(state, retainedLocation, consumedLocation),
    );
  }

  createReforgeOffer(
    firstLocation: WeaponLocation,
    secondLocation: WeaponLocation,
  ): ReforgeOfferResult {
    if (
      this.runState.phase !== "ready" &&
      this.runState.phase !== "paused"
    ) {
      return {
        ok: false,
        state: this.getLoadoutSnapshot(),
        reason: "run-not-stopped",
      };
    }

    return createReforgeOfferState(
      this.loadout,
      firstLocation,
      secondLocation,
      this.random,
    );
  }

  commitReforge(
    offer: ReforgeOffer,
    selectedType: WeaponType | null,
  ): LoadoutOperationResult {
    const rewardWeaponIdentity =
      selectedType === null ? null : this.getNextRewardWeaponIdentity();
    return this.runLoadoutOperation((state) => {
      const result = commitReforgeState(
        state,
        offer,
        selectedType,
        rewardWeaponIdentity?.id ?? "",
      );
      if (result.ok && rewardWeaponIdentity) {
        this.nextRewardWeaponId = rewardWeaponIdentity.nextIndex;
      }
      return result;
    });
  }

  resolveRewardChoice(
    option: RewardOption,
    action: RewardChoiceAction,
  ): RewardChoiceResult {
    if (
      this.runState.phase !== "ready" &&
      this.runState.phase !== "paused"
    ) {
      return {
        ok: false,
        state: this.getLoadoutSnapshot(),
        reason: "run-not-stopped",
      };
    }

    const rewardWeaponIdentity =
      option.kind === "weapon" &&
      (action.kind === "store" || action.kind === "replace-stash")
        ? this.getNextRewardWeaponIdentity()
        : null;
    const result = resolveRewardChoiceState(
      this.loadout,
      this.progressionState,
      option,
      action,
      rewardWeaponIdentity?.id ?? "",
    );
    if (!result.ok) {
      return { ...result, state: cloneLoadoutState(result.state) };
    }
    if (result.skipped) {
      this.completeRewardChoice();
      return { ...result, state: cloneLoadoutState(result.state) };
    }

    this.loadout = result.state;
    if (rewardWeaponIdentity) {
      this.nextRewardWeaponId = rewardWeaponIdentity.nextIndex;
    }
    this.rebuildWeaponSetup();
    this.publishHud(true);
    this.completeRewardChoice();
    return { ...result, state: cloneLoadoutState(result.state) };
  }

  getRenderState(): ArenaRenderState {
    return {
      turretAngleDeg: this.rotation.angleDeg,
      sectors: this.sectors,
      weaponSlots: this.weaponSlotReadouts,
      weaponAttackEffects: toWeaponAttackRenderStates(this.activeWeaponAttacks),
      enemies: this.enemies.map((enemy) =>
        toArenaEnemyRenderState(enemy, getEnemyBehaviorRenderState(enemy)),
      ),
      rewardPickups: this.rewardPickups.getSnapshot(),
      eclipse: this.eclipseEncounter.getRenderState(),
    };
  }

  private runLoadoutOperation(
    operation: (state: LoadoutState) => LoadoutOperationResult,
  ): LoadoutOperationResult {
    if (
      this.runState.phase !== "ready" &&
      this.runState.phase !== "paused"
    ) {
      return {
        ok: false,
        state: this.getLoadoutSnapshot(),
        reason: "run-not-stopped",
      };
    }

    const result = operation(this.loadout);
    if (!result.ok) {
      return { ...result, state: cloneLoadoutState(result.state) };
    }

    this.loadout = result.state;
    this.rebuildWeaponSetup();
    return { ...result, state: cloneLoadoutState(result.state) };
  }

  private rebuildWeaponSetup(): void {
    const baseSlots = this.loadout.weaponSlots.map((weapon) =>
      weapon ? this.getBaseWeaponDefinition(weapon) : null,
    );
    const configuredSlots = this.loadout.weaponSlots.map((weapon) =>
      weapon ? this.getWeaponDefinition(weapon) : null,
    );
    const progression = this.progressionState.getSnapshot();
    this.weaponSlots = applyAmplifierBonusesToSlots(
      configuredSlots,
      baseSlots,
      progression.globalPerkStacks,
      progression.globalPerkInstances,
    );
    this.weaponSystems = createWeaponSystems(this.weaponSlots);
    this.weaponSlotReadouts = createWeaponSlotReadouts(
      this.weaponSlots,
      this.loadout.weaponSlots,
    );
    this.sectors = this.weaponSlots.flatMap((weapon, slotIndex) => {
      if (!weapon || weapon.type === "amplifier") {
        return [];
      }

      return [{
        slotIndex,
        range: weapon.config.range,
        angleDeg: weapon.config.sectorAngleDeg,
      }];
    });
  }

  private getWeaponDefinition(weapon: WeaponInstance): WeaponDefinition {
    return getEffectiveWeaponDefinition(
      weapon,
      this.getBaseWeaponDefinition(weapon),
    );
  }

  private getBaseWeaponDefinition(weapon: WeaponInstance): WeaponDefinition {
    const customDefinition = this.weaponDefinitionOverrides.get(weapon.id);
    if (customDefinition) {
      return customDefinition;
    }
    return getBaseWeaponDefinition(weapon.type);
  }

  private updateEnemies(
    deltaMs: number,
    width: number,
    height: number,
    coreX: number,
    coreY: number,
  ): void {
    const conductors = this.enemies.filter(
      (enemy): enemy is Conductor => enemy instanceof Conductor,
    );
    for (const enemy of this.enemies) {
      if (enemy instanceof Bastion) {
        enemy.updateShield(deltaMs);
      }
      const teleported =
        enemy instanceof Phaser && enemy.updateTeleport(deltaMs, width, height);
      if (teleported) {
        continue;
      }

      let speedMultiplier = this.conductorAura.getMovementSpeedMultiplier(
        enemy,
        conductors,
      );
      if (enemy instanceof Bastion && enemy.shieldActive) {
        speedMultiplier *= enemy.shieldConfig.shieldedSpeedRatio;
      }
      moveEnemyTowardCore(
        enemy,
        { x: coreX, y: coreY },
        deltaMs,
        speedMultiplier,
      );
    }
  }

  private updateWeapons(
    deltaMs: number,
    coreX: number,
    coreY: number,
    targetCandidates: readonly CombatTarget[],
  ): void {
    for (const weapon of this.weaponSystems) {
      const launch = this.getWeaponAttack(
        weapon,
        deltaMs,
        coreX,
        coreY,
        targetCandidates,
      );
      if (!launch) {
        continue;
      }

      this.uiBridge.publishAudioCue("weapon-fire");
      const attackId = `attack-${this.nextWeaponAttackId}`;
      this.nextWeaponAttackId += 1;
      this.activeWeaponAttacks.push(
        ...createActiveWeaponAttacks(launch, weapon.slotIndex, attackId),
      );
    }
  }

  private getWeaponAttack(
    weapon: ArenaWeaponSystem,
    deltaMs: number,
    coreX: number,
    coreY: number,
    targetCandidates: readonly CombatTarget[],
  ): WeaponAttackLaunch | null {
    const angleDeg = getSlotWorldAngleDeg(
      this.rotation.angleDeg,
      weapon.slotIndex,
    );

    switch (weapon.type) {
      case "gatling": {
        return weapon.system.launch(
          deltaMs,
          this.runState.phase,
          targetCandidates,
          coreX,
          coreY,
          angleDeg,
        );
      }
      case "scatter": {
        return weapon.system.launch(
          deltaMs,
          this.runState.phase,
          targetCandidates,
          coreX,
          coreY,
          angleDeg,
        );
      }
      case "railgun": {
        return weapon.system.launch(
          deltaMs,
          this.runState.phase,
          targetCandidates,
          coreX,
          coreY,
          angleDeg,
        );
      }
      case "tesla": {
        return weapon.system.launch(
          deltaMs,
          this.runState.phase,
          targetCandidates,
          coreX,
          coreY,
          angleDeg,
        );
      }
    }
  }

  private getWeaponTargetCandidates(
    coreX: number,
    coreY: number,
  ): CombatTarget[] {
    const visibilityRadius =
      this.eclipseEncounter.getRenderState()?.visibilityRadius;
    return getCombatTargetCandidates(
      this.enemies,
      this.eclipseEncounter.damageableObelisks,
      coreX,
      coreY,
      visibilityRadius ?? null,
    );
  }

  private handleCombatTargetDefeated(target: CombatTarget): void {
    if (isEclipseObeliskTarget(target)) {
      if (this.eclipseEncounter.defeatObelisk(target.id)) {
        this.rewardPickups.createEclipseCompletionRewards(
          { x: target.x, y: target.y },
          this.eventConfig.eclipseCompletionXp,
        );
      }
      return;
    }

    const enemyIndex = this.enemies.indexOf(target);
    if (enemyIndex >= 0) {
      this.enemies.splice(enemyIndex, 1);
    }
    this.handleEnemyDefeated(target);
  }

  private handleEnemyDefeated(enemy: EnemyState): void {
    if (enemy instanceof Splitter) {
      const fragments = enemy.split();
      this.splitterFamilies.registerFamily(
        enemy.id,
        fragments.map((fragment) => fragment.id),
      );
      this.enemies.push(...fragments);
      return;
    }

    if (enemy instanceof SplitterFragment) {
      const familyEvent = this.splitterFamilies.recordFragmentDefeated(enemy.id);
      if (familyEvent) {
        this.createRewardPickups(familyEvent, enemy);
        this.uiBridge.publishEvent(familyEvent);
      }
      return;
    }

    const rewardEvent = createRewardEligibilityEvent(enemy);
    if (rewardEvent) {
      this.createRewardPickups(rewardEvent, enemy);
      this.uiBridge.publishEvent(rewardEvent);
    }
  }

  private createRewardPickups(
    event: Parameters<RewardPickupSystem["createForRewardEligibility"]>[0],
    enemy: Pick<EnemyState, "x" | "y">,
  ): void {
    this.rewardPickups.createForRewardEligibility(event, {
      x: enemy.x,
      y: enemy.y,
    });
  }

  private updateRewardPickups(
    deltaMs: number,
    width: number,
    height: number,
  ): void {
    const collected = this.rewardPickups.update(
      deltaMs,
      this.runState.phase,
      width,
      height,
    );
    for (const pickup of collected) {
      if (pickup.kind === "xp") {
        const gainedLevels = this.progressionState.addExperience(
          pickup.amount,
        );
        for (const level of gainedLevels) {
          this.queueRewardChoice({
            type: "level-up-queued",
            level,
            offer: generateRewardOffer(this.random, {
              loadout: this.loadout,
              globalPerkStacks:
                this.progressionState.getSnapshot().globalPerkStacks,
            }),
          });
        }
      } else {
        this.queueRewardChoice({
          type: "booster-chest-collected",
          pickupId: pickup.id,
          offer: generateRewardOffer(this.random, {
            loadout: this.loadout,
            globalPerkStacks:
              this.progressionState.getSnapshot().globalPerkStacks,
          }),
        });
      }
    }
  }

  private declareVictoryIfClear(elapsedMs: number): boolean {
    if (
      this.runState.phase !== "running" ||
      elapsedMs < this.eventConfig.finalAssaultEndMs ||
      this.enemies.length > 0
    ) {
      return false;
    }

    this.uiBridge.publishEvent({ type: "run-won" });
    return true;
  }

  private queueRewardChoice(event: RewardChoiceEvent): void {
    this.uiBridge.publishAudioCue(
      event.type === "level-up-queued" ? "level-up" : "reward-collected",
    );
    if (this.pendingRewardChoiceCount === 0) {
      this.rewardChoiceResumePhase =
        this.runState.phase === "running" ? "running" : "paused";
    }
    this.pendingRewardChoiceCount += 1;
    if (this.runState.phase === "running") {
      this.pause();
    }
    this.uiBridge.publishEvent(event);
  }

  private completeRewardChoice(): void {
    if (this.pendingRewardChoiceCount === 0) {
      return;
    }
    this.pendingRewardChoiceCount -= 1;
    if (this.pendingRewardChoiceCount > 0) {
      return;
    }

    const shouldResume = this.rewardChoiceResumePhase === "running";
    this.rewardChoiceResumePhase = null;
    if (shouldResume) {
      this.resume();
    }
  }

  private getNextRewardWeaponIdentity(): {
    readonly id: string;
    readonly nextIndex: number;
  } {
    let index = this.nextRewardWeaponId;
    let id = `run-reward-weapon-${index}`;
    while (
      this.loadout.weaponSlots.some((weapon) => weapon?.id === id) ||
      this.loadout.stash.some(
        (cell) => cell?.kind === "weapon" && cell.weapon.id === id,
      )
    ) {
      index += 1;
      id = `run-reward-weapon-${index}`;
    }
    return { id, nextIndex: index + 1 };
  }

  private publishHud(force = false): void {
    this.uiBridge.publishHud(
      this.getHudSnapshot(),
      this.runState.elapsedMs,
      force,
    );
  }

  private recordCompletedEnemyDefeat(
    event: Extract<GameSemanticEvent, { readonly type: "reward-eligibility" }>,
  ): void {
    const identity =
      "enemyId" in event
        ? `enemy:${event.enemyId}`
        : `splitter-family:${event.familyId}`;
    if (this.completedDefeatIdentities.has(identity)) {
      return;
    }

    this.completedDefeatIdentities.add(identity);
    this.completedEnemyDefeats += 1;
  }

  private advanceToTestScenarioStart(): void {
    const startTimeMs =
      this.testScenario === "eclipse-boss"
        ? this.eventConfig.eclipseStartMs
        : this.testScenario === "final-assault"
          ? this.eventConfig.finalAssaultStartMs
          : 0;
    this.runState.advanceTime(startTimeMs);
    this.enemySpawner.reset(this.runState.elapsedMs);
  }

  private seedTestScenarioProgression(): void {
    if (!this.testScenario) {
      return;
    }

    const preset = TEST_SCENARIO_PROGRESSION[this.testScenario];
    let startingXp = 0;
    for (let level = 1; level < preset.level; level += 1) {
      startingXp += getLevelXpThreshold(level);
    }
    startingXp += Math.floor(getLevelXpThreshold(preset.level) * 0.25);
    this.progressionState.addExperience(startingXp);
    while (this.progressionState.resolveNextLevelUpChoice() !== null) {
      // Discard synthetic choices created while seeding the quick-start level.
    }

    for (const type of ["damage", "attack-speed", "range"] as const) {
      for (let stack = 0; stack < preset.globalPerkStacks[type]; stack += 1) {
        if (!this.progressionState.addGlobalPerk(type)) {
          throw new Error(`Could not seed the ${type} test perk.`);
        }
      }
    }
  }
}

function createWeaponSystems(
  slots: readonly (WeaponDefinition | null)[],
): ArenaWeaponSystem[] {
  const systems: ArenaWeaponSystem[] = [];

  for (const [slotIndex, weapon] of slots.entries()) {
    if (!weapon || weapon.type === "amplifier") {
      continue;
    }

    switch (weapon.type) {
      case "gatling":
        systems.push({
          slotIndex,
          type: weapon.type,
          system: new GatlingCombatSystem(weapon.config),
        });
        break;
      case "scatter":
        systems.push({
          slotIndex,
          type: weapon.type,
          system: new ScatterCombatSystem(weapon.config),
        });
        break;
      case "railgun":
        systems.push({
          slotIndex,
          type: weapon.type,
          system: new RailgunCombatSystem(weapon.config),
        });
        break;
      case "tesla":
        systems.push({
          slotIndex,
          type: weapon.type,
          system: new TeslaCombatSystem(weapon.config),
        });
        break;
    }
  }

  return systems;
}

function applyAmplifierBonusesToSlots(
  slots: readonly (WeaponDefinition | null)[],
  baseSlots: readonly (WeaponDefinition | null)[],
  globalPerkStacks: Readonly<ReturnType<RunProgressionState["getSnapshot"]>["globalPerkStacks"]>,
  globalPerkInstances: ReturnType<
    RunProgressionState["getSnapshot"]
  >["globalPerkInstances"],
): (WeaponDefinition | null)[] {
  if (baseSlots.length !== slots.length) {
    throw new RangeError("Base and effective weapon slots must have equal length.");
  }

  return slots.map((weapon, slotIndex): WeaponDefinition | null => {
    if (!weapon || weapon.type === "amplifier") {
      if (!weapon) {
        return null;
      }
      const baseWeapon = baseSlots[slotIndex];
      if (!baseWeapon) {
        throw new RangeError("A weapon is missing its base progression profile.");
      }
      return capWeaponDefinition(
        applyGlobalPerkBonuses(
          weapon,
          globalPerkStacks,
          globalPerkInstances,
        ),
        baseWeapon,
      );
    }

    const bonuses: AmplifierBonuses = getAmplifierBonuses(slots, slotIndex);
    const baseWeapon = baseSlots[slotIndex];
    if (!baseWeapon) {
      throw new RangeError("A weapon is missing its base progression profile.");
    }
    switch (weapon.type) {
      case "gatling":
        return capWeaponDefinition(applyGlobalPerkBonuses({
          type: weapon.type,
          config: applyAmplifierBonuses(weapon.config, bonuses),
        }, globalPerkStacks, globalPerkInstances), baseWeapon);
      case "scatter":
        return capWeaponDefinition(applyGlobalPerkBonuses({
          type: weapon.type,
          config: applyAmplifierBonuses(weapon.config, bonuses),
        }, globalPerkStacks, globalPerkInstances), baseWeapon);
      case "railgun":
        return capWeaponDefinition(applyGlobalPerkBonuses({
          type: weapon.type,
          config: applyAmplifierBonuses(weapon.config, bonuses),
        }, globalPerkStacks, globalPerkInstances), baseWeapon);
      case "tesla":
        return capWeaponDefinition(applyGlobalPerkBonuses({
          type: weapon.type,
          config: applyAmplifierBonuses(weapon.config, bonuses),
        }, globalPerkStacks, globalPerkInstances), baseWeapon);
    }
  });
}

function createWeaponSlotReadouts(
  slots: readonly (WeaponDefinition | null)[],
  weaponInstances: readonly (WeaponInstance | null)[],
): WeaponSlotRenderState[] {
  if (slots.length !== weaponInstances.length) {
    throw new RangeError("Weapon profiles and instances must have equal lengths.");
  }
  return slots.flatMap<WeaponSlotRenderState>(
    (weapon, slotIndex): WeaponSlotRenderState[] => {
    if (!weapon) {
      return [];
    }

    const instance = weaponInstances[slotIndex];
    if (!instance) {
      throw new RangeError("A weapon profile is missing its loadout instance.");
    }
    const progression = {
      rarity: instance.rarity,
      level: instance.level,
      activeMilestones: getActiveWeaponMilestones(
        instance.type,
        instance.rarity,
      ),
      activeAffixes: [
        ...cloneRewardAffixInstances(instance.affixes, {
          category: "weapon",
          type: instance.type,
          rarity: instance.rarity,
        }).map((affix) => ({ affix, source: "weapon" as const, count: 1 })),
        ...instance.chips.flatMap((chip) =>
          cloneRewardAffixInstances(chip.affixes, {
            category: "chip",
            type: chip.type,
          }).map((affix) => ({
            affix,
            source: "chip" as const,
            count: chip.count,
          })),
        ),
      ],
    };

    if (weapon.type === "amplifier") {
      return [{
        weaponType: weapon.type,
        slotIndex,
        ...progression,
        damageBonus: weapon.config.damageBonus,
        attackSpeedBonus: weapon.config.attackSpeedBonus,
      }];
    }

    const common = {
      slotIndex,
      damage: weapon.config.damage,
      cooldownMs: weapon.config.attackIntervalMs,
      range: weapon.config.range,
      sectorAngleDeg: weapon.config.sectorAngleDeg,
    };

    switch (weapon.type) {
      case "gatling":
        return [{
          weaponType: weapon.type,
          ...common,
          ...progression,
          maxTargets: weapon.config.maxTargets,
        }];
      case "scatter":
        return [{
          weaponType: weapon.type,
          ...common,
          ...progression,
          pelletCount: weapon.config.pelletCount,
        }];
      case "railgun":
        return [{
          weaponType: weapon.type,
          ...common,
          ...progression,
          maxHits: weapon.config.maxHits,
        }];
      case "tesla":
        return [{
          weaponType: weapon.type,
          ...common,
          ...progression,
          maxJumps: weapon.config.maxJumps,
        }];
    }
    },
  );
}

function isEliteEnemy(enemy: EnemyState): boolean {
  return (
    enemy.type === "conductor" ||
    enemy.type === "phaser" ||
    enemy.type === "bastion"
  );
}

function getEnemyBehaviorRenderState(
  enemy: EnemyState,
): EnemyBehaviorRenderState {
  if (enemy instanceof Conductor) {
    return {
      kind: "conductor-aura",
      radius: enemy.auraConfig.auraRadius,
    };
  }
  if (enemy instanceof Phaser) {
    return enemy.getRenderBehaviorState();
  }
  if (enemy instanceof Bastion) {
    return enemy.getRenderBehaviorState();
  }
  return { kind: "none" };
}

function cloneLoadoutState(state: LoadoutState): LoadoutState {
  const cloneWeapon = (weapon: WeaponInstance): WeaponInstance => ({
    ...weapon,
    affixes: cloneRewardAffixInstances(weapon.affixes, {
      category: "weapon",
      type: weapon.type,
      rarity: weapon.rarity,
    }),
    chips: weapon.chips.map((chip) => ({
      ...chip,
      affixes: cloneRewardAffixInstances(chip.affixes, {
        category: "chip",
        type: chip.type,
      }),
    })),
  });
  return {
    stash: state.stash.map((cell) => {
      if (!cell) {
        return null;
      }
      if (cell.kind === "weapon") {
        return { kind: "weapon", weapon: cloneWeapon(cell.weapon) };
      }
      return {
        ...cell,
        affixes: cloneRewardAffixInstances(cell.affixes, {
          category: "chip",
          type: cell.type,
        }),
      };
    }),
    weaponSlots: state.weaponSlots.map((weapon) =>
      weapon ? cloneWeapon(weapon) : null,
    ),
  };
}

function validateLoadoutShape(state: LoadoutState): void {
  if (
    state.stash.length !== 10 ||
    state.weaponSlots.length !== 6
  ) {
    throw new RangeError(
      "Loadout state must contain ten stash cells and six weapon slots.",
    );
  }
  for (const weapon of [
    ...state.weaponSlots,
    ...state.stash.flatMap((cell) =>
      cell?.kind === "weapon" ? [cell.weapon] : [],
    ),
  ]) {
    if (
      weapon &&
      (!Number.isSafeInteger(weapon.level) ||
        weapon.level < 1 ||
        weapon.level > RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel ||
        !REWARD_RARITIES.includes(weapon.rarity))
    ) {
      throw new RangeError("Loadout contains invalid weapon progression data.");
    }
  }
}
