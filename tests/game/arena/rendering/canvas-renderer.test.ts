import { describe, expect, it, vi } from "vitest";

import { ENEMY_CONFIGS, WEAPON_CONFIGS } from "../../../../src/game/config/game-config";
import type { EnemyType } from "../../../../src/game/config/game-config.types";
import type { EnemyState } from "../../../../src/game/entities/enemy-state.types";
import { renderArena } from "../../../../src/game/arena/rendering/canvas-renderer";
import { toArenaEnemyRenderState } from "../../../../src/game/arena/arena-render-state.helpers";
import type {
  WeaponAttackRenderState,
  WeaponSlotRenderState,
} from "../../../../src/game/arena/arena-render-state.types";

const COMMON_PROGRESSION_READOUT = {
  rarity: "common" as const,
  level: 1,
  activeMilestones: [],
  activeAffixes: [],
};

const WEAPON_SLOT_STATES: readonly WeaponSlotRenderState[] = [
  {
    weaponType: "gatling",
    slotIndex: 0,
    ...COMMON_PROGRESSION_READOUT,
    damage: 12,
    maxTargets: 2,
    cooldownMs: 500,
    range: 200,
    sectorAngleDeg: 60,
  },
  {
    weaponType: "scatter",
    slotIndex: 0,
    ...COMMON_PROGRESSION_READOUT,
    damage: 8,
    pelletCount: 6,
    cooldownMs: 700,
    range: 180,
    sectorAngleDeg: 60,
  },
  {
    weaponType: "railgun",
    slotIndex: 0,
    ...COMMON_PROGRESSION_READOUT,
    damage: 25,
    maxHits: 3,
    cooldownMs: 1200,
    range: 260,
    sectorAngleDeg: 35,
  },
  {
    weaponType: "tesla",
    slotIndex: 0,
    ...COMMON_PROGRESSION_READOUT,
    damage: 10,
    maxJumps: 4,
    cooldownMs: 900,
    range: 180,
    sectorAngleDeg: 60,
  },
  {
    weaponType: "amplifier",
    slotIndex: 0,
    ...COMMON_PROGRESSION_READOUT,
    damageBonus: 0.1,
    attackSpeedBonus: 0.1,
  },
];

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
  const fills: { style: string; alpha: number }[] = [];
  const strokes: { style: string; alpha: number }[] = [];
  const drawOrder: { kind: string; style: string; alpha: number }[] = [];
  const arcs: { x: number; y: number; radius: number }[] = [];
  const rectangles: { x: number; y: number; width: number; height: number }[] = [];
  const texts: string[] = [];
  let fillStyle: CanvasRenderingContext2D["fillStyle"] = "";
  let strokeStyle: CanvasRenderingContext2D["strokeStyle"] = "";
  let globalAlpha = 1;
  const alphaValues: number[] = [];
  const alphaStack: number[] = [];

  const context = {
    arc: vi.fn((x: number, y: number, radius: number) => {
      arcs.push({ x, y, radius });
    }),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(() => {
      if (typeof fillStyle === "string") {
        fills.push({ style: fillStyle, alpha: globalAlpha });
        drawOrder.push({ kind: "fill", style: fillStyle, alpha: globalAlpha });
      }
    }),
    fillRect: vi.fn((x: number, y: number, width: number, height: number) => {
      rectangles.push({ x, y, width, height });
      if (typeof fillStyle === "string") {
        fills.push({ style: fillStyle, alpha: globalAlpha });
        drawOrder.push({ kind: "fillRect", style: fillStyle, alpha: globalAlpha });
      }
    }),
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
    rect: vi.fn(),
    restore: vi.fn(() => {
      const savedAlpha = alphaStack.pop();
      if (savedAlpha !== undefined) {
        globalAlpha = savedAlpha;
      }
    }),
    save: vi.fn(() => alphaStack.push(globalAlpha)),
    setLineDash: vi.fn(),
    shadowBlur: 0,
    shadowColor: "",
    stroke: vi.fn(() => {
      if (typeof strokeStyle === "string") {
        strokes.push({ style: strokeStyle, alpha: globalAlpha });
        drawOrder.push({ kind: "stroke", style: strokeStyle, alpha: globalAlpha });
      }
    }),
    strokeRect: vi.fn(() => {
      if (typeof strokeStyle === "string") {
        strokes.push({ style: strokeStyle, alpha: globalAlpha });
        drawOrder.push({ kind: "strokeRect", style: strokeStyle, alpha: globalAlpha });
      }
    }),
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

  return {
    context,
    fillStyles,
    strokeStyles,
    fills,
    strokes,
    drawOrder,
    arcs,
    rectangles,
    texts,
    alphaValues,
  };
}

describe("weapon slot rendering", () => {
  it("draws a distinct geometric silhouette for each weapon type", () => {
    const baseline = createRecordingContext();
    renderArena(baseline.context, {
      width: 400,
      height: 300,
      turretAngleDeg: 0,
      sectors: [],
      weaponSlots: [],
    });

    const baselineArcs = baseline.arcs.length;
    const baselineLines = baseline.context.lineTo.mock.calls.length;
    const muzzleMarkCounts = new Map<string, number>();
    const silhouettes = WEAPON_SLOT_STATES.map((weapon) => {
      const { context, arcs } = createRecordingContext();
      renderArena(context, {
        width: 400,
        height: 300,
        turretAngleDeg: 0,
        sectors: [],
        weaponSlots: [weapon],
      });

      muzzleMarkCounts.set(weapon.weaponType, arcs.length - baselineArcs);
      return [
        arcs.length - baselineArcs,
        context.lineTo.mock.calls.length - baselineLines,
      ].join(":");
    });

    expect(new Set(silhouettes).size).toBe(WEAPON_SLOT_STATES.length);
    expect(muzzleMarkCounts.get("gatling")).toBe(0);
    expect(muzzleMarkCounts.get("scatter")).toBe(6);
    expect(muzzleMarkCounts.get("railgun")).toBe(0);
    expect(muzzleMarkCounts.get("tesla")).toBe(1);
  });

  it("subdues only idle hardware and restores its emphasis on hover", () => {
    const weapon = WEAPON_SLOT_STATES[0];
    if (!weapon) {
      throw new Error("Expected a Gatling render state.");
    }

    const scene = {
      width: 400,
      height: 300,
      turretAngleDeg: 0,
      sectors: [{ slotIndex: 0, range: 100, angleDeg: 60 }],
      weaponSlots: [weapon],
      weaponAttackEffects: [
        {
          weaponType: "gatling" as const,
          slotIndex: 0,
          source: { x: 200, y: 150 },
          pathPoints: [{ x: 270, y: 150 }],
          elapsedMs: 120,
          durationMs: 240,
        },
      ],
      enemies: [toArenaEnemyRenderState(createEnemy("swarmer", 100, 100))],
      rewardPickups: [
        { id: "xp-1", kind: "xp" as const, amount: 3, x: 280, y: 210 },
      ],
    };

    const idle = createRecordingContext();
    renderArena(idle.context, scene);
    expect(idle.fills).toContainEqual({ style: "#123342", alpha: 0.62 });
    expect(idle.fills).toContainEqual({ style: "#9f284a", alpha: 1 });
    expect(idle.fills).toContainEqual({
      style: "rgba(34, 211, 238, 0.9)",
      alpha: 1,
    });
    expect(idle.fills).toContainEqual({
      style: "rgba(34, 211, 238, 0.08)",
      alpha: 1,
    });
    expect(idle.strokes).toContainEqual({
      style: "rgba(125, 211, 252, 0.95)",
      alpha: 1,
    });
    expect(idle.context.globalAlpha).toBe(1);

    const hovered = createRecordingContext();
    renderArena(hovered.context, { ...scene, highlightedSlotIndex: 0 });
    expect(hovered.fills).toContainEqual({ style: "#1b5360", alpha: 1 });
    expect(hovered.context.globalAlpha).toBe(1);

    const dragged = createRecordingContext();
    renderArena(dragged.context, { ...scene, draggedSlotIndex: 0 });
    expect(dragged.fills).toContainEqual({ style: "#123342", alpha: 0.34 });
    expect(dragged.context.globalAlpha).toBe(1);
  });

  it("draws idle sectors and hardware behind enemies, attacks, and pickups", () => {
    const gatling = WEAPON_SLOT_STATES[0];
    const scatter = WEAPON_SLOT_STATES[1];
    if (!gatling || !scatter) {
      throw new Error("Expected Gatling and Scatter render states.");
    }

    const scene = {
      width: 400,
      height: 300,
      turretAngleDeg: 0,
      sectors: [{ slotIndex: 0, range: 120, angleDeg: 60 }],
      weaponSlots: [gatling, { ...scatter, slotIndex: 1 }],
      weaponAttackEffects: [
        {
          weaponType: "gatling" as const,
          slotIndex: 0,
          source: { x: 200, y: 150 },
          pathPoints: [{ x: 270, y: 150 }],
          elapsedMs: 120,
          durationMs: 240,
        },
      ],
      enemies: [toArenaEnemyRenderState(createEnemy("swarmer", 200, 150))],
      rewardPickups: [
        { id: "xp-1", kind: "xp" as const, amount: 3, x: 280, y: 210 },
      ],
    };
    const idle = createRecordingContext();
    renderArena(idle.context, scene);

    const idleSectorIndex = idle.drawOrder.findIndex(
      (call) =>
        call.kind === "fill" &&
        call.style === "rgba(34, 211, 238, 0.08)",
    );
    const idleGatlingIndex = idle.drawOrder.findIndex(
      (call) => call.kind === "fill" && call.style === "#123342",
    );
    const idleScatterIndex = idle.drawOrder.findIndex(
      (call) => call.kind === "fill" && call.style === "#3b2b18",
    );
    const enemyIndex = idle.drawOrder.findIndex(
      (call) => call.kind === "fill" && call.style === "#9f284a",
    );
    const attackIndex = idle.drawOrder.findIndex(
      (call) =>
        call.kind === "stroke" &&
        call.style === "rgba(125, 211, 252, 0.95)",
    );
    const pickupIndex = idle.drawOrder.findIndex(
      (call) =>
        call.kind === "fill" &&
        call.style === "rgba(34, 211, 238, 0.9)",
    );

    expect(idleSectorIndex).toBeLessThan(enemyIndex);
    expect(idleGatlingIndex).toBeLessThan(enemyIndex);
    expect(idleScatterIndex).toBeLessThan(enemyIndex);
    expect(enemyIndex).toBeLessThan(attackIndex);
    expect(attackIndex).toBeLessThan(pickupIndex);

    const hovered = createRecordingContext();
    renderArena(hovered.context, { ...scene, highlightedSlotIndex: 0 });
    const hoveredSectorIndex = hovered.drawOrder.findIndex(
      (call) =>
        call.kind === "fill" &&
        call.style === "rgba(34, 211, 238, 0.34)",
    );
    const hoveredWeaponIndex = hovered.drawOrder.findIndex(
      (call) => call.kind === "fill" && call.style === "#1b5360",
    );
    const hoveredPickupIndex = hovered.drawOrder.findIndex(
      (call) =>
        call.kind === "fill" &&
        call.style === "rgba(34, 211, 238, 0.9)",
    );

    expect(hoveredPickupIndex).toBeLessThan(hoveredSectorIndex);
    expect(hoveredSectorIndex).toBeLessThan(hoveredWeaponIndex);
    expect(
      hovered.drawOrder.findIndex(
        (call) => call.kind === "fill" && call.style === "#3b2b18",
      ),
    ).toBeLessThan(
      hovered.drawOrder.findIndex(
        (call) => call.kind === "fill" && call.style === "#9f284a",
      ),
    );
  });
});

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
            damage: 8.876,
            maxTargets: 2,
            cooldownMs: 350 / 1.1,
            range: 320.76000000000005,
            sectorAngleDeg: 75,
          },
          expectedLines: [
            "SLOT 1 / GATLING / 0°",
            "RARITY RARE / LEVEL 2",
            "MILESTONE +1 TARGETS",
            "AFFIX WEAPON FORCE T2 / DAMAGE +5%",
            "AFFIX CHIP x2 FORCE T2 / DAMAGE +8%",
            "DAMAGE 8.88 / SHOT",
            "TARGETS x2",
            "COOLDOWN 318.18 MS",
            "RANGE 320.76 / CONE 75°",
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
            "SLOT 3 / SCATTER / 120°",
            "DAMAGE 5.5 / PELLET x12",
            "COOLDOWN 636.36 MS",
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

  it("enlarges the hovered weapon readout while keeping it inside the canvas", () => {
    const weapon = WEAPON_SLOT_STATES[0];
    if (!weapon) {
      throw new Error("Expected a Gatling fixture for the readout test.");
    }

    const wide = createRecordingContext();
    renderArena(wide.context, {
      width: 840,
      height: 840,
      turretAngleDeg: 0,
      sectors: [],
      weaponSlots: [weapon],
      highlightedSlotIndex: weapon.slotIndex,
    });

    const wideReadout = wide.rectangles.find(
      ({ x, y }) => x === 16 && y === 16,
    );
    expect(wideReadout).toEqual({ x: 16, y: 16, width: 700, height: 220 });
    expect(wide.context.font).toBe("600 22.0px Consolas, monospace");

    const narrow = createRecordingContext();
    renderArena(narrow.context, {
      width: 400,
      height: 300,
      turretAngleDeg: 0,
      sectors: [],
      weaponSlots: [weapon],
      highlightedSlotIndex: weapon.slotIndex,
    });

    const narrowReadout = narrow.rectangles.find(
      ({ x, y }) => x === 16 && y === 16,
    );
    expect(narrowReadout?.width).toBe(368);
    expect(narrowReadout && narrowReadout.x + narrowReadout.width).toBe(384);
    expect(narrow.context.font).toBe("600 11.6px Consolas, monospace");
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
          "SLOT 2 / AMPLIFIER / 60°",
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

  it.each([[600, 600], [600, 1000]])("keeps turret controls visible without expanding the Eclipse spotlight on a %sx%s arena", (width, height) => {
    const { context, fillStyles, fills, drawOrder, arcs, texts, alphaValues } =
      createRecordingContext();
    const centerX = width / 2;
    const centerY = height / 2;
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
      width,
      height,
      turretAngleDeg: 0,
      sectors: [{ slotIndex: 0, range: 120, angleDeg: 60 }],
      weaponSlots: WEAPON_SLOT_STATES,
      enemies: [
        toArenaEnemyRenderState(createEnemy("swarmer", centerX + 139, centerY)),
        toArenaEnemyRenderState(createEnemy("swarmer", centerX + 138, centerY)),
        toArenaEnemyRenderState(createEnemy("tank", centerX + width * 0.27, centerY)),
      ],
      eclipse,
    });

    expect(fillStyles).toContain("rgba(1, 4, 12, 0.78)");
    expect(context.rect).toHaveBeenCalledWith(0, 0, width, height);
    expect(context.fill).toHaveBeenCalledWith("evenodd");
    expect(arcs).toContainEqual({ x: centerX, y: centerY, radius: 138 });
    expect(fills.filter(({ style }) => style === "#9f284a")).toEqual([
      { style: "#9f284a", alpha: 1 },
    ]);
    expect(fillStyles).not.toContain("#78350f");

    const maskIndex = drawOrder.findIndex(({ style }) => style === "rgba(1, 4, 12, 0.78)");
    const litHardware = drawOrder.slice(maskIndex + 1);
    const equippedSlotIndex = litHardware.findIndex(({ style }) => style === "#123342");
    const emptySlotIndex = litHardware.findIndex(({ style }) => style === "#101c29");
    expect(litHardware.slice(equippedSlotIndex - 1, equippedSlotIndex + 1)).toEqual([
      { kind: "stroke", style: "#67e8f9", alpha: 0.62 },
      { kind: "fill", style: "#123342", alpha: 0.62 },
    ]);
    expect(litHardware.slice(emptySlotIndex - 1, emptySlotIndex + 1)).toEqual([
      { kind: "stroke", style: "rgba(100, 116, 139, 0.42)", alpha: 1 },
      { kind: "fill", style: "#101c29", alpha: 1 },
    ]);
    expect(drawOrder.slice(0, maskIndex)).toContainEqual({
      kind: "fill",
      style: "rgba(34, 211, 238, 0.08)",
      alpha: 1,
    });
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
