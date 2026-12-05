import { describe, expect, it, vi } from "vitest";

import {
  ENEMY_CONFIGS,
  WEAPON_CONFIGS,
  type EnemyType,
} from "../config/game-config";
import type { EnemyState } from "../entities/enemy-state";
import {
  renderArena,
  toArenaEnemyRenderState,
  type WeaponAttackRenderState,
  type WeaponSlotRenderState,
} from "./canvas-renderer";

const COMMON_PROGRESSION_READOUT = {
  rarity: "common" as const,
  level: 1,
  activeMilestones: [],
  activeAffixes: [],
};

function createEnemy(type: EnemyType, x: number, y: number): EnemyState {
  return {
    id: `${type}-test`,
    type,
    x,
    y,
    health: ENEMY_CONFIGS[type].maxHealth,
    config: ENEMY_CONFIGS[type],
  };
}

function createRecordingContext() {
  const fillStyles: string[] = [];
  const strokeStyles: string[] = [];
  const arcs: { x: number; y: number; radius: number }[] = [];
  const texts: string[] = [];
  let fillStyle: CanvasRenderingContext2D["fillStyle"] = "";
  let strokeStyle: CanvasRenderingContext2D["strokeStyle"] = "";
  let globalAlpha = 1;
  const alphaValues: number[] = [];

  const context = {
    arc: vi.fn((x: number, y: number, radius: number) => {
      arcs.push({ x, y, radius });
    }),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    get fillStyle() {
      return fillStyle;
    },
    set fillStyle(value: CanvasRenderingContext2D["fillStyle"]) {
      fillStyle = value;
      if (typeof value === "string") {
        fillStyles.push(value);
      }
    },
    fillText: vi.fn((text: string) => texts.push(text)),
    font: "",
    get globalAlpha() {
      return globalAlpha;
    },
    set globalAlpha(value: number) {
      globalAlpha = value;
      alphaValues.push(value);
    },
    lineTo: vi.fn(),
    lineWidth: 1,
    moveTo: vi.fn(),
    restore: vi.fn(),
    save: vi.fn(),
    setLineDash: vi.fn(),
    shadowBlur: 0,
    shadowColor: "",
    stroke: vi.fn(),
    strokeRect: vi.fn(),
    get strokeStyle() {
      return strokeStyle;
    },
    set strokeStyle(value: CanvasRenderingContext2D["strokeStyle"]) {
      strokeStyle = value;
      if (typeof value === "string") {
        strokeStyles.push(value);
      }
    },
    textBaseline: "top",
  } satisfies Parameters<typeof renderArena>[0];

  return { context, fillStyles, strokeStyles, arcs, texts, alphaValues };
}

describe("arena enemy render state", () => {
  it("preserves enemy identity and behavior-specific phases", () => {
    const phaser: EnemyState = {
      id: "phaser-1",
      type: "phaser",
      x: 120,
      y: 80,
      health: 60,
      config: ENEMY_CONFIGS.phaser,
    };
    const bastion: EnemyState = {
      id: "bastion-1",
      type: "bastion",
      x: 160,
      y: 100,
      health: 180,
      config: ENEMY_CONFIGS.bastion,
    };

    expect(
      toArenaEnemyRenderState(phaser, {
        kind: "phaser-warning",
        directionDeg: 45,
        sectorAngleDeg: 60,
        maxDisplacementPx: 82.8,
      }),
    ).toMatchObject({
      type: "phaser",
      behavior: {
        kind: "phaser-warning",
        directionDeg: 45,
        sectorAngleDeg: 60,
        maxDisplacementPx: 82.8,
      },
    });

    expect(
      toArenaEnemyRenderState(bastion, {
        kind: "bastion-shield",
        active: true,
        radius: 90,
      }),
    ).toMatchObject({
      type: "bastion",
      behavior: {
        kind: "bastion-shield",
        active: true,
        radius: 90,
      },
    });
  });

  it("distinguishes Conductor's aura from an unmodified enemy", () => {
    const conductor: EnemyState = {
      id: "conductor-1",
      type: "conductor",
      x: 200,
      y: 120,
      health: 160,
      config: ENEMY_CONFIGS.conductor,
    };

    expect(
      toArenaEnemyRenderState(conductor, {
        kind: "conductor-aura",
        radius: 120,
      }).behavior,
    ).toEqual({ kind: "conductor-aura", radius: 120 });
    expect(toArenaEnemyRenderState(conductor).behavior).toEqual({
      kind: "none",
    });
  });

  it("renders distinct silhouettes and active behavior cues for the roster", () => {
    const enemyTypes: EnemyType[] = [
      "swarmer",
      "tank",
      "splitter",
      "splitter-fragment",
      "conductor",
      "phaser",
      "bastion",
    ];
    const enemies = enemyTypes.map((type, index) =>
      toArenaEnemyRenderState(
        createEnemy(type, 30 + index * 40, 80),
        type === "conductor"
          ? { kind: "conductor-aura", radius: 120 }
          : type === "phaser"
            ? {
                kind: "phaser-warning",
                directionDeg: 45,
                sectorAngleDeg: 60,
                maxDisplacementPx: 82.8,
              }
            : type === "bastion"
              ? { kind: "bastion-shield", active: true, radius: 90 }
              : { kind: "none" },
      ),
    );
    const vulnerableBastion = toArenaEnemyRenderState(
      createEnemy("bastion", 350, 140),
      { kind: "bastion-shield", active: false, radius: 90 },
    );
    const { context, fillStyles, arcs } = createRecordingContext();

    expect(enemies.map((enemy) => enemy.type)).toEqual(enemyTypes);
    renderArena(context, {
      width: 400,
      height: 300,
      turretAngleDeg: 0,
      sectors: [],
      weaponSlots: [],
      enemies: [...enemies, vulnerableBastion],
    });

    const rosterFillStyles = [
      "#9f284a",
      "#78350f",
      "#9a3412",
      "#c2410c",
      "#155e75",
      "#581c87",
      "#713f12",
    ];
    expect(fillStyles).toEqual(expect.arrayContaining(rosterFillStyles));
    expect(arcs).toContainEqual({ x: 190, y: 80, radius: 120 });
    expect(arcs).toContainEqual({
      x: 230,
      y: 80,
      radius: 82.8,
    });
    expect(arcs).toContainEqual({ x: 270, y: 80, radius: 90 });
    expect(arcs).toContainEqual({
      x: 350,
      y: 140,
      radius: ENEMY_CONFIGS.bastion.radius + 5,
    });
  });

  it("renders XP and booster-chest pickups with distinct shapes and colors", () => {
    const { context, fillStyles, strokeStyles, arcs } =
      createRecordingContext();

    renderArena(context, {
      width: 400,
      height: 300,
      turretAngleDeg: 0,
      sectors: [],
      weaponSlots: [],
      rewardPickups: [
        { id: "xp-1", kind: "xp", amount: 3, x: 80, y: 90 },
        { id: "chest-1", kind: "booster-chest", x: 160, y: 180 },
      ],
    });

    expect(arcs).toContainEqual({ x: 80, y: 90, radius: 5 });
    expect(context.fillRect).toHaveBeenCalledWith(154, 174, 12, 12);
    expect(fillStyles).toEqual(
      expect.arrayContaining([
        "rgba(34, 211, 238, 0.9)",
        "rgba(251, 191, 36, 0.95)",
      ]),
    );
    expect(strokeStyles).toEqual(
      expect.arrayContaining(["#cffafe", "#fef3c7"]),
    );
  });

  it("shows effective weapon stats and multi-hit limits in the existing readout", () => {
      const cases: {
        weapon: WeaponSlotRenderState;
        expectedLines: string[];
      }[] = [
        {
          weapon: {
            weaponType: "gatling",
            slotIndex: 0,
            rarity: "rare",
            level: 2,
            activeMilestones: [{ kind: "additional-targets", amount: 1 }],
            activeAffixes: [
              {
                affix: {
                  id: "weapon-force",
                  group: "force",
                  slot: "prefix",
                  category: "weapon",
                  tier: 2,
                  effect: { kind: "damage-bonus", amount: 0.05 },
                },
                source: "weapon",
                count: 1,
              },
              {
                affix: {
                  id: "chip-force",
                  group: "force",
                  slot: "prefix",
                  category: "chip",
                  tier: 2,
                  effect: { kind: "damage-bonus", amount: 0.04 },
                },
                source: "chip",
                count: 2,
              },
            ],
            damage: 8.8,
            maxTargets: 2,
            cooldownMs: 350 / 1.1,
            range: 270,
            sectorAngleDeg: 75,
          },
          expectedLines: [
            "SLOT 1 / GATLING / 0.0°",
            "RARITY RARE / LEVEL 2",
            "MILESTONE +1 TARGETS",
            "AFFIX WEAPON FORCE T2 / DAMAGE +5%",
            "AFFIX CHIP x2 FORCE T2 / DAMAGE +8%",
            "DAMAGE 8.8 / SHOT",
            "TARGETS x2",
            "COOLDOWN 318 MS",
            "RANGE 270 / CONE 75°",
          ],
        },
        {
          weapon: {
            weaponType: "scatter",
            slotIndex: 2,
            ...COMMON_PROGRESSION_READOUT,
            damage: 5.5,
            pelletCount: 12,
            cooldownMs: 700 / 1.1,
            range: 180,
            sectorAngleDeg: 90,
          },
          expectedLines: [
            "SLOT 3 / SCATTER / 120.0°",
            "DAMAGE 5.5 / PELLET x12",
            "COOLDOWN 636 MS",
          ],
        },
        {
          weapon: {
            weaponType: "railgun",
            slotIndex: 3,
            ...COMMON_PROGRESSION_READOUT,
            damage: 40,
            maxHits: 3,
            cooldownMs: 1200,
            range: 330,
            sectorAngleDeg: 24,
          },
          expectedLines: ["DAMAGE 40 / HIT / MAX 3 HITS"],
        },
        {
          weapon: {
            weaponType: "tesla",
            slotIndex: 4,
            ...COMMON_PROGRESSION_READOUT,
            damage: 12,
            maxJumps: 2,
            cooldownMs: 850,
            range: 260,
            sectorAngleDeg: 60,
          },
          expectedLines: ["DAMAGE 12 / HIT / MAX 2 JUMPS"],
        },
      ];

      for (const { weapon, expectedLines } of cases) {
        const { context, texts } = createRecordingContext();
        renderArena(context, {
          width: 400,
          height: 300,
          turretAngleDeg: 0,
          sectors: [],
          weaponSlots: [weapon],
          highlightedSlotIndex: weapon.slotIndex,
        });

        expect(texts).toEqual(expect.arrayContaining(expectedLines));
      }
  });

  it("draws a weapon sector from the core center regardless of its target slot", () => {
    const { context } = createRecordingContext();

    renderArena(context, {
      width: 400,
      height: 300,
      turretAngleDeg: 0,
      sectors: [{ slotIndex: 4, range: 260, angleDeg: 60 }],
      weaponSlots: [],
    });

    expect(context.moveTo).toHaveBeenCalledWith(200, 150);
  });

  it("renders the longest base weapon range fully inside the expanded arena", () => {
    const { context, arcs } = createRecordingContext();

    renderArena(context, {
      width: 840,
      height: 840,
      turretAngleDeg: 0,
      sectors: [
        {
          slotIndex: 0,
          range: WEAPON_CONFIGS.railgun.range,
          angleDeg: WEAPON_CONFIGS.railgun.sectorAngleDeg,
        },
      ],
      weaponSlots: [],
    });

    expect(arcs).toContainEqual({
      x: 420,
      y: 420,
      radius: WEAPON_CONFIGS.railgun.range,
    });
  });

  it("shows Amplifier bonuses without attack or cooldown stats", () => {
      const { context, texts } = createRecordingContext();
      const amplifier: WeaponSlotRenderState = {
        weaponType: "amplifier",
        slotIndex: 1,
        ...COMMON_PROGRESSION_READOUT,
        damageBonus: 0.1,
        attackSpeedBonus: 0.1,
      };

      renderArena(context, {
        width: 400,
        height: 300,
        turretAngleDeg: 0,
        sectors: [],
        weaponSlots: [amplifier],
        highlightedSlotIndex: 1,
      });

      expect(texts).toEqual(
        expect.arrayContaining([
          "SLOT 2 / AMPLIFIER / 60.0°",
          "DAMAGE +10% / ATTACK SPEED +10%",
          "PASSIVE / NO ATTACK OR COOLDOWN",
        ]),
      );
      expect(texts).not.toContain("COOLDOWN 0 MS");
  });

  it("renders Amplifier as an energized occupied slot without an attack sector", () => {
    const { context, fillStyles, strokeStyles } = createRecordingContext();

    renderArena(context, {
      width: 400,
      height: 300,
      turretAngleDeg: 0,
      sectors: [],
      weaponSlots: [
        {
          weaponType: "amplifier",
          slotIndex: 1,
          ...COMMON_PROGRESSION_READOUT,
          damageBonus: 0.1,
          attackSpeedBonus: 0.1,
        },
      ],
    });

    expect(fillStyles).toContain("#2a1d3d");
    expect(fillStyles).toContain("#f5d0fe");
    expect(fillStyles).toContain("#101c29");
    expect(strokeStyles).toContain("#c084fc");
    expect(strokeStyles).toContain("#e9d5ff");
    expect(strokeStyles).toContain("#526579");
    expect(fillStyles).not.toContain("rgba(34, 211, 238, 0.08)");
  });

  it("renders distinct projectile, beam, and Tesla-chain effects", () => {
      const baseline = createRecordingContext();
      renderArena(baseline.context, {
        width: 400,
        height: 300,
        turretAngleDeg: 0,
        sectors: [],
        weaponSlots: [],
      });
      const baseStrokeCount = baseline.context.stroke.mock.calls.length;
      const source = { x: 200, y: 150 };
      const cases: {
        effect: WeaponAttackRenderState;
        additionalStrokes: number;
      }[] = [
        {
          effect: {
            weaponType: "gatling",
            slotIndex: 0,
            source,
            pathPoints: [{ x: 310, y: 150 }],
            elapsedMs: 120,
            durationMs: 240,
          },
          additionalStrokes: 1,
        },
        {
          effect: {
            weaponType: "scatter",
            slotIndex: 2,
            source,
            pathPoints: Array.from({ length: 8 }, (_, index) => ({
              x: 300,
              y: 100 + index * 15,
            })),
            elapsedMs: 120,
            durationMs: 240,
          },
          additionalStrokes: 8,
        },
        {
          effect: {
            weaponType: "railgun",
            slotIndex: 3,
            source,
            pathPoints: [
              { x: 260, y: 150 },
              { x: 320, y: 150 },
            ],
            elapsedMs: 120,
            durationMs: 240,
          },
          additionalStrokes: 2,
        },
        {
          effect: {
            weaponType: "tesla",
            slotIndex: 4,
            source,
            pathPoints: [
              { x: 260, y: 150 },
              { x: 290, y: 190 },
            ],
            elapsedMs: 180,
            durationMs: 240,
          },
          additionalStrokes: 2,
        },
      ];

      for (const { effect, additionalStrokes } of cases) {
        const { context } = createRecordingContext();
        renderArena(context, {
          width: 400,
          height: 300,
          turretAngleDeg: 0,
          sectors: [],
          weaponSlots: [],
          weaponAttackEffects: [effect],
        });

        expect(context.stroke).toHaveBeenCalledTimes(
          baseStrokeCount + additionalStrokes,
        );
      }
  });

  it("renders Scatter pellets as a simultaneous warm-colored fan", () => {
    const baseline = createRecordingContext();
    renderArena(baseline.context, {
      width: 400,
      height: 300,
      turretAngleDeg: 0,
      sectors: [],
      weaponSlots: [],
    });
    const { context, strokeStyles } = createRecordingContext();

    renderArena(context, {
      width: 400,
      height: 300,
      turretAngleDeg: 0,
      sectors: [],
      weaponSlots: [],
      weaponAttackEffects: [
        {
          weaponType: "scatter",
          slotIndex: 2,
          source: { x: 200, y: 150 },
          pathPoints: [
            { x: 300, y: 100 },
            { x: 300, y: 200 },
          ],
          elapsedMs: 120,
          durationMs: 240,
        },
      ],
    });

    expect(strokeStyles).toContain("rgba(251, 191, 36, 0.96)");
    expect(context.stroke).toHaveBeenCalledTimes(
      baseline.context.stroke.mock.calls.length + 2,
    );
  });

  it("darkens the arena, fades distant enemies, and illuminates Eclipse targets", () => {
    const { context, fillStyles, arcs, texts, alphaValues } =
      createRecordingContext();
    const eclipse = {
      visibilityRadius: 138,
      boss: {
        x: 300,
        y: 80,
        radius: 20,
        breachProgress: 0.5,
        breachRemainingMs: 30_000,
      },
      obelisks: [
        {
          id: "obelisk-1",
          x: 446,
          y: 154,
          radius: 14,
          health: 20,
          maxHealth: 40,
        },
      ],
    };
    renderArena(context, {
      width: 600,
      height: 600,
      turretAngleDeg: 0,
      sectors: [],
      weaponSlots: [],
      enemies: [
        toArenaEnemyRenderState(createEnemy("swarmer", 500, 300)),
        toArenaEnemyRenderState(createEnemy("swarmer", 350, 300)),
      ],
      eclipse,
    });

    expect(fillStyles).toContain("rgba(1, 4, 12, 0.78)");
    expect(alphaValues).toContain(0.035);
    expect(alphaValues).toContain(1);
    expect(alphaValues.some((alpha) => alpha > 0.08 && alpha < 0.17)).toBe(
      true,
    );
    expect(arcs).toContainEqual({ x: 300, y: 80, radius: 29 });
    expect(arcs.filter(({ radius }) => radius < 3)).toHaveLength(8);
    expect(fillStyles).toContain("#164e63");
    expect(fillStyles).toContain("#7f1d3d");
    expect(texts).toContain("BREACH 30s");
  });

  it("moves Eclipse particles with active event time", () => {
    const renderFrame = (breachProgress: number) => {
      const { context, arcs } = createRecordingContext();
      renderArena(context, {
        width: 600,
        height: 600,
        turretAngleDeg: 0,
        sectors: [],
        weaponSlots: [],
        eclipse: {
          visibilityRadius: 138,
          boss: {
            x: 300,
            y: 80,
            radius: 20,
            breachProgress,
            breachRemainingMs: (1 - breachProgress) * 60_000,
          },
          obelisks: [],
        },
      });
      return arcs.filter(({ radius }) => radius < 3);
    };

    expect(renderFrame(0.5)).not.toEqual(renderFrame(0.6));
  });

  it("restores normal lighting after the Eclipse is resolved", () => {
    const { context, fillStyles } = createRecordingContext();
    renderArena(context, {
      width: 600,
      height: 600,
      turretAngleDeg: 0,
      sectors: [],
      weaponSlots: [],
      eclipse: null,
    });

    expect(fillStyles).not.toContain("rgba(1, 4, 12, 0.78)");
  });
});
