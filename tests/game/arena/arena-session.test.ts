import { describe, expect, it } from "vitest";

import { WEAPON_CONFIGS } from "../../../src/game/config/game-config";
import { RUN_PROGRESSION_CONFIG } from "../../../src/game/config/progression-config";
import type { RewardAffixInstance } from "../../../src/game/config/progression-config.types";
import { ArenaSession } from "../../../src/game/arena/arena-session";
import type {
  ArenaAudioCue,
  GameSemanticEvent,
} from "../../../src/game/engine/game-ui-bridge.types";
import {
  createInitialLoadout,
} from "../../../src/game/loadout/loadout-state";
import {
  createEclipseEventTestLoadout,
  createFinalAssaultTestLoadout,
  createFullStashRewardTestLoadout,
  createUpgradedEventTestLoadout,
} from "../../../src/game/loadout/loadout-test-presets";
import { generateRewardOffer } from "../../../src/game/engine/reward-generation";

function createObeliskScatter(
  damage: number = WEAPON_CONFIGS.scatter.damage,
) {
  return {
    type: "scatter" as const,
    config: {
      ...WEAPON_CONFIGS.scatter,
      damage,
      range: 270,
      sectorAngleDeg: 90,
      pelletCount: 9,
    },
  };
}

describe("ArenaSession", () => {
  it("publishes the attacking weapon type for each firing cue", () => {
    const session = new ArenaSession({
      weaponSlots: [
        {
          type: "gatling",
          config: { ...WEAPON_CONFIGS.gatling, range: 1_000, sectorAngleDeg: 360 },
        },
        {
          type: "scatter",
          config: {
            ...WEAPON_CONFIGS.scatter,
            range: 1_000,
            sectorAngleDeg: 360,
            pelletCount: 1,
          },
        },
        {
          type: "railgun",
          config: { ...WEAPON_CONFIGS.railgun, range: 1_000, sectorAngleDeg: 360 },
        },
        {
          type: "tesla",
          config: { ...WEAPON_CONFIGS.tesla, range: 1_000, sectorAngleDeg: 360 },
        },
        { type: "amplifier", config: WEAPON_CONFIGS.amplifier },
        null,
      ],
      spawnSchedule: {
        firstSpawnDelayMs: 1,
        initialIntervalMs: 100_000,
        minimumIntervalMs: 100_000,
        rampDurationMs: 100_000,
      },
      random: () => 0,
    });
    const cues: ArenaAudioCue[] = [];
    session.uiBridge.subscribeToAudioCues((cue) => cues.push(cue));

    expect(session.start()).toBe(true);
    session.rotation.reset(300);
    session.runState.advanceTime(2_000);
    session.update(2_000, 840, 840);

    expect(
      cues
        .filter((cue) => typeof cue !== "string")
        .map((cue) => cue.weaponType),
    ).toEqual(["gatling", "scatter", "railgun", "tesla"]);
  });

  it("does not advance a fresh run until it is explicitly started", () => {
    const session = new ArenaSession();
    const initialRenderState = session.getRenderState();

    session.update(10_000, 800, 600);

    expect(session.runState.phase).toBe("ready");
    expect(session.runState.elapsedMs).toBe(0);
    expect(session.getRenderState()).toEqual(initialRenderState);
  });

  it("publishes pause and resume as semantic events", () => {
    const session = new ArenaSession();
    const events: string[] = [];
    session.uiBridge.subscribeToEvents((event) => events.push(event.type));

    expect(session.start()).toBe(true);
    expect(session.pause()).toBe(true);
    expect(session.resume()).toBe(true);

    expect(events).toEqual(["run-started", "run-paused", "run-resumed"]);
  });

  it("starts and restarts the Eclipse test scenario at the boss encounter", () => {
    const session = new ArenaSession({
      mode: "test",
      testScenario: "eclipse-boss",
      loadout: createEclipseEventTestLoadout(),
    });

    expect(session.start()).toBe(true);
    expect(session.runState.elapsedMs).toBe(300_000);
    expect(session.getProgressionSnapshot()).toMatchObject({
      level: 12,
      pendingLevelUpChoices: [],
      globalPerkStacks: { damage: 3, "attack-speed": 2, range: 2 },
    });
    expect(session.getHudSnapshot().coreHealth).toBe(100);
    expect(session.getLoadoutSnapshot()).toEqual(createEclipseEventTestLoadout());
    session.update(0, 840, 840);
    expect(session.getRenderState().eclipse?.boss.breachRemainingMs).toBe(
      60_000,
    );

    expect(session.pause()).toBe(true);
    expect(session.restart()).toBe(true);
    expect(session.runState.elapsedMs).toBe(300_000);
    expect(session.getProgressionSnapshot()).toMatchObject({
      level: 12,
      pendingLevelUpChoices: [],
      globalPerkStacks: { damage: 3, "attack-speed": 2, range: 2 },
    });
    expect(session.getLoadoutSnapshot()).toEqual(createEclipseEventTestLoadout());
    session.update(0, 840, 840);
    expect(session.getRenderState().eclipse?.obelisks).toHaveLength(4);
  });

  it("starts and restores a progressed final-assault test preset", () => {
    const session = new ArenaSession({
      mode: "test",
      testScenario: "final-assault",
      loadout: createFinalAssaultTestLoadout(),
    });

    expect(session.start()).toBe(true);
    expect(session.runState.elapsedMs).toBe(600_000);
    expect(session.getProgressionSnapshot()).toMatchObject({
      level: 21,
      pendingLevelUpChoices: [],
      globalPerkStacks: { damage: 4, "attack-speed": 3, range: 3 },
    });
    expect(session.getLoadoutSnapshot()).toEqual(
      createFinalAssaultTestLoadout(),
    );

    expect(session.pause()).toBe(true);
    expect(session.restart()).toBe(true);
    expect(session.runState.elapsedMs).toBe(600_000);
    expect(session.getProgressionSnapshot()).toMatchObject({
      level: 21,
      pendingLevelUpChoices: [],
      globalPerkStacks: { damage: 4, "attack-speed": 3, range: 3 },
    });
    expect(session.getLoadoutSnapshot()).toEqual(
      createFinalAssaultTestLoadout(),
    );
  });

  it("sustains the Epic level-four obelisk benchmark for 40 to 50 seconds", () => {
    const session = new ArenaSession({
      mode: "test",
      testScenario: "eclipse-boss",
      loadout: createUpgradedEventTestLoadout(),
      spawnSchedule: {
        firstSpawnDelayMs: 100_000,
        initialIntervalMs: 100_000,
        minimumIntervalMs: 100_000,
        rampDurationMs: 600_000,
      },
    });
    expect(session.start()).toBe(true);
    session.update(0, 840, 840);

    let activeFightMs = 0;
    while (
      activeFightMs < 55_000 &&
      (session.getRenderState().eclipse?.obelisks.length ?? 0) > 0
    ) {
      const obelisk = session.getRenderState().eclipse?.obelisks[0];
      if (!obelisk) {
        break;
      }
      const bearingDeg =
        (Math.atan2(obelisk.y - 420, obelisk.x - 420) * 180) / Math.PI;
      session.rotation.reset(bearingDeg);
      session.runState.advanceTime(50);
      session.update(50, 840, 840);
      activeFightMs += 50;
    }

    expect(activeFightMs).toBeGreaterThanOrEqual(40_000);
    expect(activeFightMs).toBeLessThanOrEqual(50_000);
    expect(session.getRenderState().eclipse).toBeNull();
  });

  it("clears the Eclipse obelisks before breach with the easier scenario preset", () => {
    const session = new ArenaSession({
      mode: "test",
      testScenario: "eclipse-boss",
      loadout: createEclipseEventTestLoadout(),
      spawnSchedule: {
        firstSpawnDelayMs: 100_000,
        initialIntervalMs: 100_000,
        minimumIntervalMs: 100_000,
        rampDurationMs: 600_000,
      },
    });
    expect(session.start()).toBe(true);
    session.update(0, 840, 840);

    let activeFightMs = 0;
    while (
      activeFightMs < 60_000 &&
      (session.getRenderState().eclipse?.obelisks.length ?? 0) > 0
    ) {
      const obelisk = session.getRenderState().eclipse?.obelisks[0];
      if (!obelisk) {
        break;
      }
      const bearingDeg =
        (Math.atan2(obelisk.y - 420, obelisk.x - 420) * 180) / Math.PI;
      session.rotation.reset(bearingDeg);
      session.runState.advanceTime(50);
      session.update(50, 840, 840);
      activeFightMs += 50;
    }

    expect(activeFightMs).toBeLessThan(60_000);
    expect(session.getRenderState().eclipse).toBeNull();
  });

  it("starts and restarts the final-assault scenario at 10:00 without replaying Eclipse", () => {
    const session = new ArenaSession({
      mode: "test",
      testScenario: "final-assault",
    });

    expect(session.start()).toBe(true);
    expect(session.runState.elapsedMs).toBe(600_000);
    session.update(0, 600, 600);
    expect(session.getRenderState().eclipse).toBeNull();

    expect(session.pause()).toBe(true);
    expect(session.restart()).toBe(true);
    expect(session.runState.elapsedMs).toBe(600_000);
    session.update(0, 600, 600);
    expect(session.getRenderState().eclipse).toBeNull();
  });

  it("uses the quick-start run clock for Eclipse and final-assault spawning", () => {
    const weaponSlots = [null, null, null, null, null, null] as const;
    const eclipse = new ArenaSession({
      mode: "test",
      testScenario: "eclipse-boss",
      weaponSlots,
      random: () => 0.94,
    });
    expect(eclipse.start()).toBe(true);
    eclipse.update(0, 840, 840);
    eclipse.runState.advanceTime(1_000);
    eclipse.update(1_000, 840, 840);
    expect(eclipse.getRenderState().enemies).toHaveLength(0);
    eclipse.runState.advanceTime(2);
    eclipse.update(2, 840, 840);
    expect(eclipse.getRenderState().enemies[0]?.type).toBe("conductor");

    const assault = new ArenaSession({
      mode: "test",
      testScenario: "final-assault",
      weaponSlots,
      random: () => 0.94,
    });
    expect(assault.start()).toBe(true);
    assault.runState.advanceTime(249);
    assault.update(249, 840, 840);
    expect(assault.getRenderState().enemies).toHaveLength(0);
    assault.runState.advanceTime(1);
    assault.update(1, 840, 840);
    expect(assault.getRenderState().enemies[0]?.type).toBe("phaser");
  });

  it("survives a dense final-assault window with the upgraded event loadout", () => {
    const session = new ArenaSession({
      mode: "test",
      testScenario: "final-assault",
      eventConfig: {
        eclipseStartMs: 100,
        eclipseBreachDurationMs: 1_000,
        finalAssaultStartMs: 2_000,
        finalAssaultEndMs: 32_000,
        finalAssaultSpawnIntervalMs: 250,
      },
      loadout: createUpgradedEventTestLoadout(),
      random: () => 0.25,
    });
    session.uiBridge.subscribeToEvents((event) => {
      if (
        event.type !== "level-up-queued" &&
        event.type !== "booster-chest-collected"
      ) {
        return;
      }

      const option = event.offer.options[0];
      if (!option) {
        throw new Error("Expected a reward choice.");
      }
      const result = session.resolveRewardChoice(option, { kind: "skip" });
      if (!result.ok) {
        throw new Error("Expected the reward choice to resolve.");
      }
    });
    expect(session.start()).toBe(true);
    session.rotation.reset(90);

    for (let frame = 0; frame < 150; frame += 1) {
      session.runState.advanceTime(100);
      session.update(100, 600, 600);
      if (session.runState.phase !== "running") {
        break;
      }
    }

    expect(session.runState.elapsedMs).toBe(17_000);
    expect(session.runState.phase).toBe("running");
    expect(session.getHudSnapshot().coreHealth).toBeGreaterThan(0);
  });

  it("rejects test scenarios in normal mode", () => {
    expect(
      () => new ArenaSession({ testScenario: "eclipse-boss" }),
    ).toThrow(RangeError);
  });

  it("fuses duplicate weapons through the stopped-session loadout API", () => {
    const session = new ArenaSession({
      mode: "test",
      loadout: createFullStashRewardTestLoadout(),
    });
    const retainedLocation = { kind: "stash", index: 2 } as const;
    const consumedLocation = { kind: "stash", index: 9 } as const;
    const before = session.getLoadoutSnapshot();

    const incompatible = session.fuseDuplicateWeapons(
      retainedLocation,
      { kind: "stash", index: 3 },
    );
    expect(incompatible).toMatchObject({
      ok: false,
      reason: "incompatible-weapons",
    });
    expect(session.getLoadoutSnapshot()).toEqual(before);

    const fused = session.fuseDuplicateWeapons(
      retainedLocation,
      consumedLocation,
    );
    expect(fused.ok).toBe(true);
    expect(session.getLoadoutSnapshot().stash[2]).toMatchObject({
      kind: "weapon",
      weapon: { id: "reward-test-gatling", type: "gatling", level: 2 },
    });
    expect(session.getLoadoutSnapshot().stash[9]).toBeNull();
  });

  it("keeps the equipped target when fusing a matching stash copy", () => {
    const session = new ArenaSession({
      mode: "test",
      loadout: createFullStashRewardTestLoadout(),
    });
    const equipped = session.getLoadoutSnapshot().weaponSlots[0];
    if (!equipped) {
      throw new Error("Expected an equipped Gatling.");
    }

    const fused = session.fuseDuplicateWeapons(
      { kind: "slot", index: 0 },
      { kind: "stash", index: 2 },
    );

    expect(fused.ok).toBe(true);
    expect(session.getLoadoutSnapshot().weaponSlots[0]).toMatchObject({
      id: equipped.id,
      type: "gatling",
      level: 2,
    });
    expect(session.getLoadoutSnapshot().stash[2]).toBeNull();
  });

  it("offers and commits reforge through the stopped-session API", () => {
    const session = new ArenaSession({
      mode: "test",
      loadout: createFullStashRewardTestLoadout(),
      random: () => 0,
    });
    const firstLocation = { kind: "stash", index: 2 } as const;
    const secondLocation = { kind: "stash", index: 9 } as const;

    session.start();
    expect(session.createReforgeOffer(firstLocation, secondLocation)).toMatchObject({
      ok: false,
      reason: "run-not-stopped",
    });
    session.pause();

    const prepared = session.createReforgeOffer(firstLocation, secondLocation);
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) {
      return;
    }

    const before = session.getLoadoutSnapshot();
    expect(session.commitReforge(prepared.offer, null)).toMatchObject({
      ok: false,
      reason: "cancelled",
    });
    expect(session.getLoadoutSnapshot()).toEqual(before);

    const selectedType = prepared.offer.options[0];
    if (!selectedType) {
      throw new Error("Expected a reforge option.");
    }
    const committed = session.commitReforge(prepared.offer, selectedType);
    expect(committed.ok).toBe(true);
    expect(session.getLoadoutSnapshot().stash[2]).toMatchObject({
      kind: "weapon",
      weapon: {
        id: "run-reward-weapon-0",
        type: selectedType,
        level: 2,
      },
    });
    expect(session.getLoadoutSnapshot().stash[9]).toBeNull();
  });

  it("commits valid reward choices and preserves loadout after invalid targets", () => {
    const session = new ArenaSession({ random: () => 1 });
    const offer = generateRewardOffer(() => 1, {
      loadout: session.getLoadoutSnapshot(),
      globalPerkStacks: session.getProgressionSnapshot().globalPerkStacks,
    });
    const weaponOption = offer.options[0];
    if (!weaponOption || weaponOption.kind !== "weapon") {
      throw new Error("Expected a weapon reward option.");
    }

    const before = session.getLoadoutSnapshot();
    const invalid = session.resolveRewardChoice(weaponOption, {
      kind: "direct-apply",
      targetSlotIndex: 1,
    });
    expect(invalid).toMatchObject({
      ok: false,
      reason: "invalid-reward-target",
    });
    expect(session.getLoadoutSnapshot()).toEqual(before);

    const stored = session.resolveRewardChoice(weaponOption, {
      kind: "store",
      stashIndex: 0,
    });
    expect(stored.ok).toBe(true);
    expect(session.getLoadoutSnapshot().stash[0]).toMatchObject({
      kind: "weapon",
      weapon: {
        type: weaponOption.weaponType,
        rarity: weaponOption.rarity,
        affixes: weaponOption.affixes,
      },
    });
  });

  it("pauses for a collected chest and resumes only after its choice resolves", () => {
    const session = new ArenaSession({
      mode: "test",
      spawnSchedule: {
        firstSpawnDelayMs: 1,
        initialIntervalMs: 10_000,
        minimumIntervalMs: 10_000,
        rampDurationMs: 10_000,
      },
      random: () => 0,
    });
    const events: GameSemanticEvent[] = [];
    session.uiBridge.subscribeToEvents((event) => events.push(event));
    session.start();
    session.update(1, 160, 160);
    for (let frame = 0; frame < 15; frame += 1) {
      if (session.getRenderState().enemies.length === 0) {
        break;
      }
      session.update(100, 160, 160);
    }

    session.update(500, 160, 160);
    const chestEvent = events.find(
      (event) => event.type === "booster-chest-collected",
    );
    if (chestEvent?.type !== "booster-chest-collected") {
      throw new Error("Expected a collected booster chest.");
    }
    expect(session.runState.phase).toBe("paused");
    expect(session.resume()).toBe(false);
    const pausedRenderState = session.getRenderState();
    session.update(1_000, 160, 160);
    expect(session.getRenderState()).toEqual(pausedRenderState);

    const skipped = session.resolveRewardChoice(
      chestEvent.offer.options[0]!,
      { kind: "skip" },
    );
    expect(skipped).toMatchObject({ ok: true, skipped: true });
    expect(session.runState.phase).toBe("running");
    expect(events.filter((event) => event.type === "run-paused")).toHaveLength(
      1,
    );
    expect(events.filter((event) => event.type === "run-resumed")).toHaveLength(
      1,
    );
  });

  it("keeps an already paused run paused when resolving a reward", () => {
    const session = new ArenaSession();
    session.start();
    session.pause();
    const offer = generateRewardOffer(() => 0, {
      loadout: session.getLoadoutSnapshot(),
      globalPerkStacks: session.getProgressionSnapshot().globalPerkStacks,
    });

    expect(
      session.resolveRewardChoice(offer.options[0]!, { kind: "skip" }).ok,
    ).toBe(true);
    expect(session.runState.phase).toBe("paused");
  });

  it("clears pending reward choices when restarting", () => {
    const session = new ArenaSession({
      mode: "test",
      spawnSchedule: {
        firstSpawnDelayMs: 1,
        initialIntervalMs: 10_000,
        minimumIntervalMs: 10_000,
        rampDurationMs: 10_000,
      },
      random: () => 0,
    });
    session.start();
    session.update(1, 160, 160);
    for (let frame = 0; frame < 15; frame += 1) {
      if (session.getRenderState().enemies.length === 0) {
        break;
      }
      session.update(100, 160, 160);
    }
    session.update(500, 160, 160);
    expect(session.runState.phase).toBe("paused");

    expect(session.restart()).toBe(true);
    expect(session.runState.phase).toBe("running");
    expect(session.pause()).toBe(true);
    expect(session.resume()).toBe(true);
  });

  it("resets earned XP and affixed global perks on restart", () => {
    const session = new ArenaSession({
      mode: "test",
      spawnSchedule: {
        firstSpawnDelayMs: 1,
        initialIntervalMs: 10_000,
        minimumIntervalMs: 10_000,
        rampDurationMs: 10_000,
      },
      random: () => 0,
    });
    const events: GameSemanticEvent[] = [];
    session.uiBridge.subscribeToEvents((event) => events.push(event));
    session.start();
    session.update(1, 160, 160);
    for (let frame = 0; frame < 15; frame += 1) {
      if (session.getRenderState().enemies.length === 0) {
        break;
      }
      session.update(100, 160, 160);
    }
    session.update(500, 160, 160);

    const chestEvent = events.find(
      (event) => event.type === "booster-chest-collected",
    );
    if (chestEvent?.type !== "booster-chest-collected") {
      throw new Error("Expected a collected booster chest.");
    }
    expect(session.getProgressionSnapshot().totalXp).toBeGreaterThan(0);
    expect(
      session.resolveRewardChoice(chestEvent.offer.options[0]!, {
        kind: "skip",
      }).ok,
    ).toBe(true);
    expect(session.pause()).toBe(true);

    const shuffleSamples = [1, 1, 0, 1, 1, 1, 1, 1, 1];
    let randomCalls = 0;
    const perkOffer = generateRewardOffer(
      () => {
        const sample = shuffleSamples[randomCalls];
        randomCalls += 1;
        return sample ?? 1;
      },
      {
        loadout: session.getLoadoutSnapshot(),
        globalPerkStacks: session.getProgressionSnapshot().globalPerkStacks,
      },
    );
    const perkOption = perkOffer.options.find(
      (option) => option.kind === "global-perk",
    );
    if (perkOption?.kind !== "global-perk") {
      throw new Error("Expected an affixed global-perk option.");
    }
    expect(perkOption.affixes.length).toBeGreaterThan(0);
    expect(
      session.resolveRewardChoice(perkOption, { kind: "claim-perk" }).ok,
    ).toBe(true);
    expect(
      session.getProgressionSnapshot().globalPerkInstances[0]?.affixes.length,
    ).toBeGreaterThan(0);

    expect(session.restart()).toBe(true);
    expect(session.getProgressionSnapshot()).toMatchObject({
      totalXp: 0,
      level: 1,
      globalPerkStacks: { damage: 0, "attack-speed": 0, range: 0 },
      globalPerkInstances: [],
    });
  });

  it("does not simulate or advance runtime entities while paused", () => {
    const session = new ArenaSession();
    session.start();
    session.pause();
    const before = session.getRenderState();
    const hudBefore = session.getHudSnapshot();

    session.update(10_000, 800, 600);

    expect(session.getRenderState()).toEqual(before);
    expect(session.getHudSnapshot()).toEqual(hudBefore);
  });

  it("freezes in-flight attacks while paused and resumes their movement", () => {
    const session = new ArenaSession({
      mode: "test",
      spawnSchedule: {
        firstSpawnDelayMs: 1,
        initialIntervalMs: 10_000,
        minimumIntervalMs: 10_000,
        rampDurationMs: 10_000,
      },
      random: () => 0,
    });
    session.start();
    session.update(1, 160, 160);
    const attackBeforePause = session
      .getRenderState()
      .weaponAttackEffects.find((effect) => effect.weaponType === "gatling");
    const enemyHealthBeforePause =
      session.getRenderState().enemies[0]?.health;

    expect(attackBeforePause).toBeDefined();
    expect(session.pause()).toBe(true);
    session.update(1_000, 160, 160);
    expect(
      session
        .getRenderState()
        .weaponAttackEffects.find((effect) => effect.weaponType === "gatling"),
    ).toEqual(attackBeforePause);
    expect(session.getRenderState().enemies[0]?.health).toBe(
      enemyHealthBeforePause,
    );

    expect(session.resume()).toBe(true);
    session.update(200, 160, 160);
    expect(
      session
        .getRenderState()
        .weaponAttackEffects.some((effect) => effect.weaponType === "gatling"),
    ).toBe(false);
    expect(session.getRenderState().enemies[0]?.health).toBeLessThan(
      enemyHealthBeforePause ?? 0,
    );
  });

  it("clears in-flight attacks on restart", () => {
    const session = new ArenaSession({
      mode: "test",
      spawnSchedule: {
        firstSpawnDelayMs: 1,
        initialIntervalMs: 10_000,
        minimumIntervalMs: 10_000,
        rampDurationMs: 10_000,
      },
      random: () => 0,
    });
    const startingLoadout = session.getLoadoutSnapshot();
    session.start();
    session.update(1, 160, 160);
    expect(session.getRenderState().weaponAttackEffects.length).toBeGreaterThan(
      0,
    );
    expect(session.pause()).toBe(true);
    expect(session.moveSlotWeaponToStash(0, 9).ok).toBe(true);
    session.uiBridge.publishEvent({ type: "run-defeated" });
    expect(session.restart()).toBe(true);

    expect(session.getRenderState().weaponAttackEffects).toEqual([]);
    expect(session.getLoadoutSnapshot()).toEqual(startingLoadout);
  });

  it("restarts a paused run with the loadout captured when the run started", () => {
    const session = new ArenaSession({ mode: "test" });
    const startingLoadout = session.getLoadoutSnapshot();
    session.start();
    session.runState.advanceTime(1_234);
    expect(session.pause()).toBe(true);
    expect(session.moveSlotWeaponToStash(0, 9).ok).toBe(true);
    expect(session.applyChipToWeapon(0, 2).ok).toBe(true);
    expect(session.restart()).toBe(true);

    expect(session.runState.phase).toBe("running");
    expect(session.runState.elapsedMs).toBe(0);
    expect(session.getLoadoutSnapshot()).toEqual(startingLoadout);
    expect(session.getProgressionSnapshot()).toMatchObject({
      totalXp: 0,
      level: 1,
      globalPerkStacks: { damage: 0, "attack-speed": 0, range: 0 },
    });
    expect(session.getRenderState().enemies).toHaveLength(0);
    expect(session.getRenderState().weaponAttackEffects).toEqual([]);
  });

  it("captures loadout edits made before the first run starts", () => {
    const session = new ArenaSession({ mode: "test" });
    expect(session.moveSlotWeaponToStash(0, 9).ok).toBe(true);
    const preRunLoadout = session.getLoadoutSnapshot();

    expect(session.start()).toBe(true);
    expect(session.pause()).toBe(true);
    expect(session.moveStashWeaponToSlot(9, 0).ok).toBe(true);
    expect(session.getLoadoutSnapshot()).not.toEqual(preRunLoadout);

    expect(session.restart()).toBe(true);
    expect(session.getLoadoutSnapshot()).toEqual(preRunLoadout);
  });

  it("deeply snapshots affixed loadout state at the first run start", () => {
    const affix: RewardAffixInstance = {
      id: "weapon-force",
      group: "force",
      slot: "prefix",
      category: "weapon",
      tier: 2,
      effect: { kind: "damage-bonus", amount: 0.05 },
    };
    const chipAffix: RewardAffixInstance = {
      id: "chip-force",
      group: "force",
      slot: "prefix",
      category: "chip",
      tier: 2,
      effect: { kind: "damage-bonus", amount: 0.04 },
    };
    const initialLoadout = createInitialLoadout("normal");
    const loadout = {
      ...initialLoadout,
      weaponSlots: initialLoadout.weaponSlots.map((weapon, index) =>
        index === 0 && weapon
          ? {
              ...weapon,
              rarity: "rare" as const,
              affixes: [affix],
              chips: [{ type: "damage" as const, count: 2, affixes: [chipAffix] }],
            }
          : weapon,
      ),
    };
    const session = new ArenaSession({ loadout });
    const beforeStart = session.getLoadoutSnapshot();
    expect(session.getRenderState().weaponSlots[0]?.activeAffixes).toEqual([
      { affix, source: "weapon", count: 1 },
      { affix: chipAffix, source: "chip", count: 2 },
    ]);
    const externalAffix = loadout.weaponSlots[0]?.affixes[0];
    const snapshotAffix = beforeStart.weaponSlots[0]?.affixes[0];
    if (!externalAffix || !snapshotAffix) {
      throw new Error("Expected the starting weapon affix.");
    }
    const expectedAffix = { ...affix, effect: { ...affix.effect } };

    expect(session.start()).toBe(true);
    expect(session.pause()).toBe(true);
    Reflect.set(externalAffix.effect, "amount", 0.9);
    Reflect.set(snapshotAffix.effect, "amount", 0.8);

    expect(session.restart()).toBe(true);
    expect(session.getLoadoutSnapshot().weaponSlots[0]?.affixes).toEqual([
      expectedAffix,
    ]);
  });

  it("restarts a defeated session with fresh state and a reset HUD timer", () => {
    const session = new ArenaSession();
    const events: string[] = [];
    const snapshots: number[] = [];
    session.uiBridge.subscribeToEvents((event) => events.push(event.type));
    session.uiBridge.subscribeToHud((snapshot) =>
      snapshots.push(snapshot.elapsedMs),
    );
    session.start();
    session.runState.advanceTime(1_234);
    session.uiBridge.publishEvent({ type: "run-defeated" });

    expect(session.runState.phase).toBe("ended");
    expect(session.getHudSnapshot().elapsedMs).toBe(1_234);
    expect(snapshots.at(-1)).toBe(1_234);
    expect(session.restart()).toBe(true);

    expect(session.runState.phase).toBe("running");
    expect(session.runState.elapsedMs).toBe(0);
    expect(session.getHudSnapshot()).toMatchObject({
      elapsedMs: 0,
      coreHealth: 100,
      maxCoreHealth: 100,
    });
    expect(session.getRenderState().enemies).toHaveLength(0);
    expect(events.at(-1)).toBe("run-restarted");
    expect(snapshots.at(-1)).toBe(0);
  });

  it("keeps normal runs Gatling-only and opens the full roster in Test Arena", () => {
    const spawnSchedule = {
      firstSpawnDelayMs: 1,
      initialIntervalMs: 10_000,
      minimumIntervalMs: 10_000,
      rampDurationMs: 10_000,
    };
    const normalSession = new ArenaSession({
      spawnSchedule,
      random: () => 1,
    });
    const testSession = new ArenaSession({
      mode: "test",
      spawnSchedule,
      random: () => 1,
    });

    expect(
      normalSession.getRenderState().sectors.map((sector) => sector.slotIndex),
    ).toEqual([0]);
    expect(
      testSession.getRenderState().sectors.map((sector) => sector.slotIndex),
    ).toEqual([0, 2, 3, 4]);

    normalSession.start();
    testSession.start();
    normalSession.update(1, 800, 600);
    testSession.update(1, 800, 600);

    expect(normalSession.getRenderState().enemies[0]?.type).toBe("swarmer");
    expect(testSession.getRenderState().enemies[0]?.type).toBe("bastion");
  });

  it("maps configured attacking weapons to their slots without exposing Amplifier as an attack", () => {
    const session = new ArenaSession({ mode: "test" });

    expect(session.getRenderState().sectors.map((sector) => sector.slotIndex)).toEqual([
      0,
      2,
      3,
      4,
    ]);
  });

  it("updates effective readouts after applying chips to the loadout", () => {
    const session = new ArenaSession({ mode: "test" });

    const initialGatling = session
      .getRenderState()
      .weaponSlots.find((weapon) => weapon.weaponType === "gatling");
    expect(initialGatling?.damage).toBeCloseTo(8.8);

    const appliedDamage = session.applyChipToWeapon(0, 0);
    expect(appliedDamage.ok).toBe(true);
    expect(session.getLoadoutSnapshot().stash[0]).toMatchObject({
      kind: "chip",
      type: "damage",
      count: 1,
    });
    const upgradedGatling = session
      .getRenderState()
      .weaponSlots.find((weapon) => weapon.weaponType === "gatling");
    expect(upgradedGatling?.damage).toBeCloseTo(9.68);

    const appliedSpeed = session.applyChipToWeapon(1, 0);
    expect(appliedSpeed.ok).toBe(true);
    const fastestGatling = session
      .getRenderState()
      .weaponSlots.find((weapon) => weapon.weaponType === "gatling");
    expect(fastestGatling?.cooldownMs).toBeCloseTo(350 / 1.1 / 1.1);
  });

  it("previews the effective chip- and amplifier-adjusted weapon at a target slot", () => {
    const session = new ArenaSession({ mode: "test" });
    expect(session.applyChipToWeapon(0, 0).ok).toBe(true);
    const loadoutBeforePreview = session.getLoadoutSnapshot();

    const preview = session.getWeaponSectorPreview("slot", 0, 2);
    expect(preview).toMatchObject({
      sector: {
        slotIndex: 2,
        range: 270,
        angleDeg: 75,
      },
      weaponSlot: {
        weaponType: "gatling",
        slotIndex: 2,
        cooldownMs: 350 / 1.1,
      },
    });
    const previewDamage =
      preview && "damage" in preview.weaponSlot
        ? preview.weaponSlot.damage
        : null;
    expect(previewDamage).toBeCloseTo(9.68);
    expect(session.getLoadoutSnapshot()).toEqual(loadoutBeforePreview);
  });

  it("does not preview chips, amplifiers, or weapons during an active run", () => {
    const session = new ArenaSession({ mode: "test" });

    expect(session.getWeaponSectorPreview("stash", 0, 2)).toBeNull();
    expect(session.getWeaponSectorPreview("slot", 1, 2)).toBeNull();
    expect(session.start()).toBe(true);
    expect(session.getWeaponSectorPreview("slot", 0, 2)).toBeNull();
  });

  it("rejects active-run loadout edits and preserves launched attacks after unequipping", () => {
    const session = new ArenaSession({
      mode: "test",
      spawnSchedule: {
        firstSpawnDelayMs: 1,
        initialIntervalMs: 10_000,
        minimumIntervalMs: 10_000,
        rampDurationMs: 10_000,
      },
      random: () => 0,
    });
    const beforeStart = session.getLoadoutSnapshot();
    session.start();
    expect(session.applyChipToWeapon(0, 0)).toMatchObject({
      ok: false,
      reason: "run-not-stopped",
    });
    expect(session.getLoadoutSnapshot()).toEqual(beforeStart);

    session.update(1, 160, 160);
    const healthBeforeImpact = session.getRenderState().enemies[0]?.health;
    expect(healthBeforeImpact).toBe(24);
    expect(session.pause()).toBe(true);
    const removedWeapon = session.moveSlotWeaponToStash(0, 9);
    expect(removedWeapon.ok).toBe(true);
    expect(session.getLoadoutSnapshot().weaponSlots[0]).toBeNull();
    expect(
      session.getRenderState().weaponAttackEffects.some(
        (effect) => effect.weaponType === "gatling",
      ),
    ).toBe(true);

    expect(session.resume()).toBe(true);
    session.update(200, 160, 160);
    expect(session.getRenderState().enemies[0]?.health).toBeLessThan(
      healthBeforeImpact ?? 0,
    );
  });

  it("exposes combat-effective weapon stats and passive Amplifier bonuses", () => {
    const session = new ArenaSession({ mode: "test" });
    const weaponSlots = session.getRenderState().weaponSlots;

    expect(weaponSlots).toHaveLength(5);
    expect(weaponSlots).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          weaponType: "gatling",
          slotIndex: 0,
          damage: 8.8,
          cooldownMs: 350 / 1.1,
        }),
        expect.objectContaining({
          weaponType: "amplifier",
          slotIndex: 1,
          damageBonus: 0.1,
          attackSpeedBonus: 0.1,
        }),
        expect.objectContaining({
          weaponType: "scatter",
          slotIndex: 2,
          damage: 5.5,
          pelletCount: 12,
          cooldownMs: 700 / 1.1,
        }),
        expect.objectContaining({
          weaponType: "railgun",
          slotIndex: 3,
          damage: 40,
          maxHits: 3,
          cooldownMs: 1_200,
        }),
        expect.objectContaining({
          weaponType: "tesla",
          slotIndex: 4,
          damage: 12,
          maxJumps: 2,
          cooldownMs: 850,
        }),
      ]),
    );
  });

  it("runs configured weapons from different slots against spawned enemies", () => {
    const cases = [
      { slotIndex: 0, minimumDamage: 8.8 },
      { slotIndex: 2, minimumDamage: 4 },
      { slotIndex: 3, minimumDamage: 24 },
      { slotIndex: 4, minimumDamage: 12 },
    ];

    for (const { slotIndex, minimumDamage } of cases) {
      const session = new ArenaSession({
        mode: "test",
        spawnSchedule: {
          firstSpawnDelayMs: 1,
          initialIntervalMs: 10_000,
          minimumIntervalMs: 10_000,
          rampDurationMs: 10_000,
        },
        random: () => 0,
      });
      session.start();
      session.rotation.reset(-slotIndex * 60);
      session.update(1, 160, 160);
      for (let frame = 0; frame < 20; frame += 1) {
        const remainingHealth =
          session.getRenderState().enemies[0]?.health ?? 0;
        if (remainingHealth < 24) {
          break;
        }
        session.update(10, 160, 160);
      }

      const enemies = session.getRenderState().enemies;
      const remainingHealth = enemies[0]?.health ?? 0;
      expect(24 - remainingHealth).toBeGreaterThanOrEqual(minimumDamage);
    }
  });

  it("captures and expires transient visual data for resolved attacks", () => {
    const session = new ArenaSession({
      mode: "test",
      spawnSchedule: {
        firstSpawnDelayMs: 1,
        initialIntervalMs: 10_000,
        minimumIntervalMs: 10_000,
        rampDurationMs: 10_000,
      },
      random: () => 0,
    });
    session.start();
    session.update(1, 160, 160);

    const effect = session
      .getRenderState()
      .weaponAttackEffects.find((item) => item.weaponType === "gatling");
    const target = session.getRenderState().enemies[0];

    expect(effect).toMatchObject({
      weaponType: "gatling",
      slotIndex: 0,
      source: { x: 80, y: 80 },
      elapsedMs: 0,
      durationMs: (270 / 640) * 1_000,
    });
    expect(effect?.pathPoints).toEqual([{ x: 350, y: 80 }]);
    expect(target?.health).toBe(target?.maxHealth);

    session.update(200, 160, 160);

    expect(session.getRenderState().weaponAttackEffects).toEqual([]);
    expect(session.getRenderState().enemies[0]?.health).toBeLessThan(
      target?.maxHealth ?? 0,
    );
  });

  it("publishes enemy identity when an arena weapon defeats a target", () => {
    const session = new ArenaSession({
      mode: "test",
      spawnSchedule: {
        firstSpawnDelayMs: 1,
        initialIntervalMs: 10_000,
        minimumIntervalMs: 10_000,
        rampDurationMs: 10_000,
      },
      random: () => 0,
    });
    const events: GameSemanticEvent[] = [];
    session.uiBridge.subscribeToEvents((event) => events.push(event));
    session.start();
    session.rotation.reset(-3 * 60);
    session.update(1, 160, 160);
    for (let frame = 0; frame < 15; frame += 1) {
      if (session.getRenderState().enemies.length === 0) {
        break;
      }
      session.update(100, 160, 160);
    }

    expect(session.getRenderState().enemies).toHaveLength(0);
    expect(events).toContainEqual({
      type: "reward-eligibility",
      enemyType: "swarmer",
      enemyId: "swarmer-1",
    });
    expect(session.getRenderState().rewardPickups).toHaveLength(2);

    session.update(500, 160, 160);

    expect(session.getProgressionSnapshot().totalXp).toBe(
      RUN_PROGRESSION_CONFIG.enemyRewards.swarmer.xp,
    );
    expect(session.getRenderState().rewardPickups).toEqual([]);
    const chestEvent = events.find(
      (event) => event.type === "booster-chest-collected",
    );
    expect(chestEvent?.type).toBe("booster-chest-collected");
    if (chestEvent?.type === "booster-chest-collected") {
      expect(chestEvent.offer.options).toHaveLength(3);
    }
    session.update(500, 160, 160);
    expect(session.getProgressionSnapshot().totalXp).toBe(
      RUN_PROGRESSION_CONFIG.enemyRewards.swarmer.xp,
    );
  });

  it("preserves normal enemy XP and chest rolls at the assault and clear boundaries", () => {
    const scatter = createObeliskScatter(100);
    const session = new ArenaSession({
      eventConfig: {
        eclipseStartMs: 100,
        eclipseBreachDurationMs: 1_000,
        eclipseObeliskHealth: 1,
        eclipseCompletionXp: 1,
        finalAssaultSpawnIntervalMs: 650,
      },
      weaponSlots: [scatter, null, null, scatter, null, null],
      spawnSchedule: {
        firstSpawnDelayMs: 1_000,
        initialIntervalMs: 100_000,
        minimumIntervalMs: 100_000,
        rampDurationMs: 100_000,
      },
      random: () => 0,
    });
    const events: GameSemanticEvent[] = [];
    session.uiBridge.subscribeToEvents((event) => {
      events.push(event);
      if (event.type !== "booster-chest-collected") {
        return;
      }

      const option = event.offer.options[0];
      if (!option) {
        throw new Error("Expected a booster chest choice.");
      }
      const result = session.resolveRewardChoice(option, { kind: "skip" });
      if (!result.ok) {
        throw new Error("Expected the booster chest choice to resolve.");
      }
    });
    session.start();

    session.runState.advanceTime(100);
    session.update(1, 600, 600);
    session.runState.advanceTime(500);
    session.update(500, 600, 600);
    expect(session.getRenderState().eclipse).toBeNull();

    session.runState.advanceTime(599_399);
    session.runState.advanceTime(1);
    session.update(1, 600, 600);
    expect(session.runState.elapsedMs).toBe(600_000);
    session.runState.advanceTime(650);
    session.update(650, 600, 600);
    session.runState.advanceTime(400);
    session.update(400, 600, 600);

    expect(
      events.filter(
        (event) =>
          event.type === "reward-eligibility" &&
          event.enemyType === "swarmer",
      ),
    ).toHaveLength(1);

    session.rotation.reset(90);
    session.runState.advanceTime(98);
    session.update(98, 600, 600);
    session.runState.advanceTime(650);
    session.update(650, 600, 600);
    session.runState.advanceTime(58_201);
    session.update(1, 600, 600);
    session.runState.advanceTime(1);
    session.update(1, 600, 600);
    expect(session.runState.elapsedMs).toBe(660_000);
    expect(session.getRenderState().enemies).toHaveLength(2);

    session.rotation.reset(0);
    session.runState.advanceTime(200);
    session.update(200, 600, 600);
    session.runState.advanceTime(400);
    session.update(400, 600, 600);
    session.runState.advanceTime(400);
    session.update(400, 600, 600);

    expect(
      events.filter(
        (event) =>
          event.type === "reward-eligibility" &&
          event.enemyType === "swarmer",
      ),
    ).toHaveLength(2);
    const collectedXp = session.getProgressionSnapshot().totalXp;
    const pendingXp = session
      .getRenderState()
      .rewardPickups.filter((pickup) => pickup.kind === "xp")
      .reduce((total, pickup) => total + pickup.amount, 0);
    expect(collectedXp + pendingXp - 1).toBe(
      RUN_PROGRESSION_CONFIG.enemyRewards.swarmer.xp * 2,
    );
    const chestRewards =
      events.filter((event) => event.type === "booster-chest-collected").length +
      session
        .getRenderState()
        .rewardPickups.filter((pickup) => pickup.kind === "booster-chest").length;
    expect(chestRewards).toBe(3);
  });

  it("maintains final-assault spawn pressure until cutoff and keeps existing enemies active", () => {
    const session = new ArenaSession({
      mode: "test",
      testScenario: "final-assault",
      eventConfig: {
        eclipseStartMs: 100,
        eclipseBreachDurationMs: 1_000,
        finalAssaultStartMs: 2_000,
        finalAssaultEndMs: 6_000,
        finalAssaultSpawnIntervalMs: 250,
        eclipseObeliskHealth: 1,
        eclipseCompletionXp: 1,
      },
      weaponSlots: [null, null, null, null, null, null],
      random: () => 0.25,
    });
    expect(session.start()).toBe(true);
    expect(session.runState.elapsedMs).toBe(2_000);
    session.update(0, 600, 600);

    session.runState.advanceTime(3_900);
    session.update(3_900, 600, 600);
    const enemiesBeforeCutoff = session.getRenderState().enemies;
    expect(enemiesBeforeCutoff).toHaveLength(15);

    session.runState.advanceTime(100);
    session.update(100, 600, 600);
    expect(session.runState.elapsedMs).toBe(6_000);
    const enemiesAtCutoff = session.getRenderState().enemies;
    expect(enemiesAtCutoff).toHaveLength(enemiesBeforeCutoff.length);

    session.runState.advanceTime(100);
    session.update(100, 600, 600);
    expect(
      session
        .getRenderState()
        .enemies.some(
          (enemy) =>
            enemiesAtCutoff.some(
              (prior) =>
                prior.type === enemy.type &&
                (prior.x !== enemy.x || prior.y !== enemy.y),
            ),
        ),
    ).toBe(true);
  });

  it("publishes victory on the last post-assault enemy and clears all pending pickups", () => {
    const scatter = createObeliskScatter(100);
    const session = new ArenaSession({
      eventConfig: {
        eclipseStartMs: 100,
        eclipseBreachDurationMs: 1_000,
        finalAssaultStartMs: 2_000,
        finalAssaultEndMs: 4_000,
        eclipseObeliskHealth: 1,
        eclipseCompletionXp: 1,
      },
      weaponSlots: [scatter, null, null, scatter, null, null],
      spawnSchedule: {
        firstSpawnDelayMs: 1_500,
        initialIntervalMs: 100_000,
        minimumIntervalMs: 100_000,
        rampDurationMs: 100_000,
      },
      random: () => 0,
    });
    const events: GameSemanticEvent[] = [];
    let autoResolveChoices = true;
    session.uiBridge.subscribeToEvents((event) => {
      events.push(event);
      if (event.type !== "booster-chest-collected" || !autoResolveChoices) {
        return;
      }

      const option = event.offer.options[0];
      if (!option) {
        throw new Error("Expected a booster chest choice.");
      }
      const result = session.resolveRewardChoice(option, { kind: "skip" });
      if (!result.ok) {
        throw new Error("Expected the booster chest choice to resolve.");
      }
    });
    session.start();

    session.runState.advanceTime(100);
    session.update(1, 600, 600);
    session.runState.advanceTime(500);
    session.update(500, 600, 600);
    session.runState.advanceTime(500);
    session.update(500, 600, 600);
    expect(session.getRenderState().enemies).toEqual([]);
    session.rotation.reset(90);

    session.runState.advanceTime(900);
    session.update(1, 600, 600);
    session.runState.advanceTime(650);
    session.update(650, 600, 600);
    expect(session.getRenderState().enemies).toHaveLength(1);

    session.runState.advanceTime(1_350);
    session.update(1, 600, 600);
    expect(session.runState.elapsedMs).toBe(4_000);
    expect(session.runState.phase).toBe("running");
    expect(session.getRenderState().enemies).toHaveLength(1);

    autoResolveChoices = false;
    session.rotation.reset(0);
    session.runState.advanceTime(1);
    session.update(1, 600, 600);
    session.runState.advanceTime(5_000);
    session.update(5_000, 600, 600);

    expect(session.runState.phase).toBe("ended");
    expect(events).toContainEqual({ type: "run-won" });
    expect(events).not.toContainEqual({ type: "run-defeated" });
    expect(session.getRenderState().enemies).toEqual([]);
    expect(session.getRenderState().rewardPickups).toEqual([]);
  });

  it("wins at the 11:00 cutoff with no enemies and restarts a fresh event state", () => {
    const scatter = createObeliskScatter(100);
    const session = new ArenaSession({
      eventConfig: {
        eclipseStartMs: 100,
        eclipseBreachDurationMs: 1_000,
        finalAssaultStartMs: 2_000,
        finalAssaultEndMs: 3_000,
        eclipseObeliskHealth: 1,
        eclipseCompletionXp: 1,
      },
      weaponSlots: [scatter, null, null, scatter, null, null],
      spawnSchedule: {
        firstSpawnDelayMs: 100_000,
        initialIntervalMs: 100_000,
        minimumIntervalMs: 100_000,
        rampDurationMs: 100_000,
      },
    });
    const events: GameSemanticEvent[] = [];
    session.uiBridge.subscribeToEvents((event) => events.push(event));
    session.start();
    const startingLoadout = session.getLoadoutSnapshot();

    session.runState.advanceTime(100);
    session.update(1, 600, 600);
    session.runState.advanceTime(500);
    session.update(500, 600, 600);
    expect(session.getRenderState().rewardPickups).toHaveLength(2);

    session.runState.advanceTime(2_400);
    session.update(1, 600, 600);
    expect(session.runState.elapsedMs).toBe(3_000);
    expect(session.runState.phase).toBe("ended");
    expect(events).toContainEqual({ type: "run-won" });
    expect(session.getRenderState().rewardPickups).toEqual([]);

    expect(session.restart()).toBe(true);
    expect(session.runState.phase).toBe("running");
    expect(session.runState.elapsedMs).toBe(0);
    expect(session.getLoadoutSnapshot()).toEqual(startingLoadout);
    expect(session.getRenderState()).toMatchObject({
      enemies: [],
      rewardPickups: [],
      eclipse: null,
    });

    session.update(1, 600, 600);
    expect(session.getRenderState().eclipse).toBeNull();
    session.runState.advanceTime(100);
    session.update(1, 600, 600);
    expect(session.getRenderState().eclipse?.obelisks).toHaveLength(4);
  });

  it("resets the configured weapon cooldowns and spawn schedule for a new run", () => {
    const session = new ArenaSession({
      mode: "test",
      spawnSchedule: {
        firstSpawnDelayMs: 1,
        initialIntervalMs: 10_000,
        minimumIntervalMs: 10_000,
        rampDurationMs: 10_000,
      },
      random: () => 0,
    });
    session.start();
    session.update(1, 160, 160);
    for (let frame = 0; frame < 15; frame += 1) {
      if ((session.getRenderState().enemies[0]?.health ?? 24) < 24) {
        break;
      }
      session.update(100, 160, 160);
    }
    expect(session.getRenderState().enemies[0]?.health).toBeCloseTo(15.2);

    session.uiBridge.publishEvent({ type: "run-defeated" });
    expect(session.restart()).toBe(true);
    session.update(1, 160, 160);
    for (let frame = 0; frame < 15; frame += 1) {
      if ((session.getRenderState().enemies[0]?.health ?? 24) < 24) {
        break;
      }
      session.update(100, 160, 160);
    }

    expect(session.getRenderState().enemies[0]?.health).toBeCloseTo(15.2);
  });

  it("includes live Conductor and Bastion behavior in arena render state", () => {
    const cases = [
      {
        unlockAtMs: 150_000,
        type: "conductor",
        behavior: { kind: "conductor-aura", radius: 120 },
      },
      {
        unlockAtMs: 240_000,
        type: "bastion",
        behavior: { kind: "bastion-shield", active: true, radius: 90 },
      },
    ] as const;

    for (const testCase of cases) {
      const session = new ArenaSession({
        spawnSchedule: {
          firstSpawnDelayMs: testCase.unlockAtMs,
          initialIntervalMs: 1_000_000,
          minimumIntervalMs: 1_000_000,
          rampDurationMs: 600_000,
        },
        random: () => 1,
      });
      session.start();
      session.update(testCase.unlockAtMs - 1, 1200, 900);
      session.update(1, 1200, 900);

      expect(session.getRenderState().enemies[0]).toMatchObject({
        type: testCase.type,
        behavior: testCase.behavior,
      });
    }
  });

  it("renders a live Phaser teleport warning through the arena session", () => {
    const randomSamples = [1, 0.25, 0.25];
    const session = new ArenaSession({
      spawnSchedule: {
        firstSpawnDelayMs: 195_000,
        initialIntervalMs: 1_000_000,
        minimumIntervalMs: 1_000_000,
        rampDurationMs: 600_000,
      },
      random: () => randomSamples.shift() ?? 0.25,
    });
    session.start();
    session.update(194_999, 1200, 900);
    session.update(1, 1200, 900);
    session.update(2_000, 1200, 900);

    expect(session.getRenderState().enemies[0]).toMatchObject({
      type: "phaser",
      behavior: {
        kind: "phaser-warning",
        sectorAngleDeg: 60,
        maxDisplacementPx: 180,
      },
    });
  });
});
