import {
  CORE_CONFIG,
  type EnemyType,
  type WeaponType,
} from "../config/game-config";
import type {
  RewardAffixEffect,
  RewardAffixInstance,
  RewardRarity,
  WeaponMilestoneEffect,
} from "../config/progression-config";
import type { EnemyState } from "../entities/enemy-state";
import { TURRET_SLOT_COUNT, getSlotWorldAngleDeg } from "./turret-angles";
import { getTurretSlotCenter } from "./canvas-viewport";

type ArenaCanvasContext = Pick<
  CanvasRenderingContext2D,
  | "arc"
  | "beginPath"
  | "clearRect"
  | "closePath"
  | "fill"
  | "fillRect"
  | "fillStyle"
  | "fillText"
  | "font"
  | "globalAlpha"
  | "lineTo"
  | "lineWidth"
  | "moveTo"
  | "restore"
  | "save"
  | "setLineDash"
  | "shadowBlur"
  | "shadowColor"
  | "stroke"
  | "strokeRect"
  | "strokeStyle"
  | "textBaseline"
>;

export interface WeaponSector {
  slotIndex: number;
  range: number;
  angleDeg: number;
}

interface WeaponSlotProgressionReadout {
  readonly rarity: RewardRarity;
  readonly level: number;
  readonly activeMilestones: readonly WeaponMilestoneEffect[];
  readonly activeAffixes: readonly ActiveAffixReadout[];
}

interface ActiveAffixReadout {
  readonly affix: RewardAffixInstance;
  readonly source: "weapon" | "chip";
  readonly count: number;
}

export interface ArenaWeaponSectorPreview {
  readonly sector: WeaponSector;
  readonly weaponSlot: WeaponSlotRenderState;
}

export interface WeaponAttackPoint {
  readonly x: number;
  readonly y: number;
}

export interface WeaponAttackRenderState {
  readonly weaponType: Exclude<WeaponType, "amplifier">;
  readonly slotIndex: number;
  readonly source: WeaponAttackPoint;
  readonly pathPoints: readonly WeaponAttackPoint[];
  readonly elapsedMs: number;
  readonly durationMs: number;
}

export type WeaponSlotRenderState =
  | (WeaponSlotProgressionReadout & {
      weaponType: "gatling";
      slotIndex: number;
      damage: number;
      maxTargets: number;
      cooldownMs: number;
      range: number;
      sectorAngleDeg: number;
    })
  | (WeaponSlotProgressionReadout & {
      weaponType: "scatter";
      slotIndex: number;
      damage: number;
      pelletCount: number;
      cooldownMs: number;
      range: number;
      sectorAngleDeg: number;
    })
  | (WeaponSlotProgressionReadout & {
      weaponType: "railgun";
      slotIndex: number;
      damage: number;
      maxHits: number;
      cooldownMs: number;
      range: number;
      sectorAngleDeg: number;
    })
  | (WeaponSlotProgressionReadout & {
      weaponType: "tesla";
      slotIndex: number;
      damage: number;
      maxJumps: number;
      cooldownMs: number;
      range: number;
      sectorAngleDeg: number;
    })
  | (WeaponSlotProgressionReadout & {
      weaponType: "amplifier";
      slotIndex: number;
      damageBonus: number;
      attackSpeedBonus: number;
    });

export type EnemyBehaviorRenderState =
  | { kind: "none" }
  | { kind: "conductor-aura"; radius: number }
  | {
      kind: "phaser-warning";
      directionDeg: number;
      sectorAngleDeg: number;
      maxDisplacementPx: number;
    }
  | { kind: "bastion-shield"; active: boolean; radius: number };

export interface ArenaEnemyRenderState {
  type: EnemyType;
  x: number;
  y: number;
  radius: number;
  health: number;
  maxHealth: number;
  behavior: EnemyBehaviorRenderState;
}

export type ArenaRewardPickupRenderState =
  | {
      readonly id: string;
      readonly kind: "xp";
      readonly amount: number;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly id: string;
      readonly kind: "booster-chest";
      readonly x: number;
      readonly y: number;
    };

export function toArenaEnemyRenderState(
  enemy: EnemyState,
  behavior: EnemyBehaviorRenderState = { kind: "none" },
): ArenaEnemyRenderState {
  return {
    type: enemy.type,
    x: enemy.x,
    y: enemy.y,
    radius: enemy.config.radius,
    health: enemy.health,
    maxHealth: enemy.config.maxHealth,
    behavior,
  };
}

export interface ArenaRenderState {
  turretAngleDeg: number;
  sectors: readonly WeaponSector[];
  weaponSlots: readonly WeaponSlotRenderState[];
  weaponAttackEffects: readonly WeaponAttackRenderState[];
  enemies: readonly ArenaEnemyRenderState[];
  rewardPickups: readonly ArenaRewardPickupRenderState[];
  eclipse?: ArenaEclipseRenderState | null;
}

export interface ArenaEclipseRenderState {
  readonly visibilityRadius: number;
  readonly boss: {
    readonly x: number;
    readonly y: number;
    readonly radius: number;
    readonly breachProgress: number;
    readonly breachRemainingMs: number;
  };
  readonly obelisks: readonly {
    readonly id: string;
    readonly x: number;
    readonly y: number;
    readonly radius: number;
    readonly health: number;
    readonly maxHealth: number;
  }[];
}

export interface ArenaRenderOptions {
  width: number;
  height: number;
  turretAngleDeg: number;
  sectors: readonly WeaponSector[];
  weaponSlots: readonly WeaponSlotRenderState[];
  weaponAttackEffects?: readonly WeaponAttackRenderState[];
  enemies?: readonly ArenaEnemyRenderState[];
  rewardPickups?: readonly ArenaRewardPickupRenderState[];
  eclipse?: ArenaEclipseRenderState | null;
  highlightedSlotIndex?: number | null;
}

export function renderArena(
  context: ArenaCanvasContext,
  {
    width,
    height,
    turretAngleDeg,
    sectors,
    weaponSlots,
    weaponAttackEffects = [],
    enemies = [],
    rewardPickups = [],
    eclipse = null,
    highlightedSlotIndex = null,
  }: ArenaRenderOptions,
): void {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new RangeError("Arena dimensions must be positive finite numbers.");
  }

  const centerX = width / 2;
  const centerY = height / 2;
  const arenaRadius = Math.min(width, height) * 0.46;
  const slotOrbitRadius = Math.min(width, height) * 0.27;
  const slotRadius = Math.min(width, height) * 0.045;
  const coreRadius = Math.min(width, height) * CORE_CONFIG.radiusRatio;

  context.clearRect(0, 0, width, height);
  context.fillStyle = "#07111c";
  context.fillRect(0, 0, width, height);
  drawGrid(context, width, height);
  if (eclipse) {
    drawEclipseDarkness(context, width, height, eclipse.visibilityRadius);
    drawEclipseAtmosphere(context, width, height, eclipse);
  }

  for (const sector of sectors) {
    if (!Number.isFinite(sector.range) || sector.range <= 0) {
      throw new RangeError("Weapon range must be a positive finite number.");
    }

    if (
      !Number.isFinite(sector.angleDeg) ||
      sector.angleDeg <= 0 ||
      sector.angleDeg > 360
    ) {
      throw new RangeError("Weapon sector angle must be in the range (0, 360].");
    }

    const worldAngleDeg = getSlotWorldAngleDeg(
      turretAngleDeg,
      sector.slotIndex,
    );
    const isHighlighted = sector.slotIndex === highlightedSlotIndex;
    const centerAngle = (worldAngleDeg * Math.PI) / 180;
    const halfAngle = (sector.angleDeg * Math.PI) / 360;
    const range = Math.min(sector.range, arenaRadius);

    context.save();
    context.beginPath();
    context.moveTo(centerX, centerY);
    context.arc(
      centerX,
      centerY,
      range,
      centerAngle - halfAngle,
      centerAngle + halfAngle,
    );
    context.closePath();
    context.fillStyle = isHighlighted
      ? "rgba(34, 211, 238, 0.34)"
      : "rgba(34, 211, 238, 0.08)";
    context.strokeStyle = isHighlighted
      ? "rgba(165, 243, 252, 0.9)"
      : "rgba(103, 232, 249, 0.24)";
    context.lineWidth = 1;
    context.shadowColor = isHighlighted
      ? "rgba(34, 211, 238, 0.8)"
      : "rgba(34, 211, 238, 0.14)";
    context.shadowBlur = isHighlighted ? 24 : 8;
    context.fill();
    context.stroke();
    context.restore();
  }

  drawEnemies(context, enemies, eclipse, centerX, centerY);
  if (eclipse) {
    drawEclipseObjectives(context, eclipse);
  }
  drawWeaponAttackEffects(context, weaponAttackEffects);
  drawRewardPickups(context, rewardPickups);

  context.beginPath();
  context.arc(centerX, centerY, arenaRadius, 0, Math.PI * 2);
  context.strokeStyle = "rgba(71, 110, 140, 0.35)";
  context.lineWidth = 1;
  context.stroke();

  context.beginPath();
  context.arc(centerX, centerY, slotOrbitRadius, 0, Math.PI * 2);
  context.strokeStyle = "rgba(71, 110, 140, 0.28)";
  context.setLineDash([3, 7]);
  context.stroke();
  context.setLineDash([]);

  for (let slotIndex = 0; slotIndex < TURRET_SLOT_COUNT; slotIndex += 1) {
    const angleDeg = getSlotWorldAngleDeg(turretAngleDeg, slotIndex);
    const angleRad = (angleDeg * Math.PI) / 180;
    const slotCenter = getTurretSlotCenter(
      width,
      height,
      turretAngleDeg,
      slotIndex,
      slotOrbitRadius,
    );
    const slotX = slotCenter.x;
    const slotY = slotCenter.y;
    const installedWeapon = weaponSlots.find(
      (weapon) => weapon.slotIndex === slotIndex,
    );
    const hasWeapon = installedWeapon !== undefined;
    const isAmplifier = installedWeapon?.weaponType === "amplifier";
    const isHighlighted = slotIndex === highlightedSlotIndex;

    context.beginPath();
    context.moveTo(
      centerX + Math.cos(angleRad) * (coreRadius + 10),
      centerY + Math.sin(angleRad) * (coreRadius + 10),
    );
    context.lineTo(
      slotX - Math.cos(angleRad) * slotRadius,
      slotY - Math.sin(angleRad) * slotRadius,
    );
    context.strokeStyle = isAmplifier
      ? "rgba(192, 132, 252, 0.82)"
      : hasWeapon
        ? "rgba(103, 232, 249, 0.72)"
        : "rgba(100, 116, 139, 0.42)";
    context.lineWidth = hasWeapon ? 3 : 2;
    context.stroke();

    context.beginPath();
    for (let vertex = 0; vertex < 6; vertex += 1) {
      const vertexAngle = angleRad + (vertex * Math.PI) / 3;
      const x = slotX + Math.cos(vertexAngle) * slotRadius;
      const y = slotY + Math.sin(vertexAngle) * slotRadius;
      if (vertex === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.closePath();
    context.fillStyle = isHighlighted
      ? isAmplifier
        ? "#49335f"
        : "#1b5360"
      : isAmplifier
        ? "#2a1d3d"
        : hasWeapon
          ? "#123342"
          : "#101c29";
    context.strokeStyle = isHighlighted
      ? isAmplifier
        ? "#f3e8ff"
        : "#cffafe"
      : isAmplifier
        ? "#c084fc"
        : hasWeapon
          ? "#67e8f9"
          : "#526579";
    context.lineWidth = isHighlighted ? 3 : hasWeapon ? 2 : 1.5;
    context.fill();
    context.stroke();

    if (isAmplifier) {
      drawAmplifierGlyph(context, slotX, slotY, slotRadius);
    } else if (hasWeapon) {
      context.beginPath();
      context.moveTo(slotX, slotY);
      context.lineTo(
        slotX + Math.cos(angleRad) * slotRadius * 0.8,
        slotY + Math.sin(angleRad) * slotRadius * 0.8,
      );
      context.strokeStyle = "#a5f3fc";
      context.lineWidth = 3;
      context.stroke();
    }
  }

  context.beginPath();
  context.arc(centerX, centerY, coreRadius, 0, Math.PI * 2);
  context.fillStyle = "#0b1c29";
  context.strokeStyle = "#38bdf8";
  context.lineWidth = 2;
  context.shadowColor = "rgba(56, 189, 248, 0.7)";
  context.shadowBlur = 22;
  context.fill();
  context.stroke();
  context.shadowBlur = 0;

  context.beginPath();
  context.arc(centerX, centerY, coreRadius * 0.42, 0, Math.PI * 2);
  context.fillStyle = "#67e8f9";
  context.fill();

  const highlightedWeapon = weaponSlots.find(
    (weapon) => weapon.slotIndex === highlightedSlotIndex,
  );
  if (highlightedWeapon) {
    drawWeaponSlotReadout(
      context,
      highlightedWeapon,
      getSlotWorldAngleDeg(turretAngleDeg, highlightedWeapon.slotIndex),
    );
  }
}

function drawRewardPickups(
  context: ArenaCanvasContext,
  pickups: readonly ArenaRewardPickupRenderState[],
): void {
  for (const pickup of pickups) {
    if (!Number.isFinite(pickup.x) || !Number.isFinite(pickup.y)) {
      throw new RangeError("Reward pickup positions must be finite.");
    }

    context.save();
    context.fillStyle =
      pickup.kind === "xp" ? "rgba(34, 211, 238, 0.9)" : "rgba(251, 191, 36, 0.95)";
    context.strokeStyle =
      pickup.kind === "xp" ? "#cffafe" : "#fef3c7";
    context.shadowColor =
      pickup.kind === "xp" ? "rgba(34, 211, 238, 0.9)" : "rgba(251, 191, 36, 0.9)";
    context.shadowBlur = 10;

    if (pickup.kind === "xp") {
      context.beginPath();
      context.arc(pickup.x, pickup.y, 5, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    } else {
      context.fillRect(pickup.x - 6, pickup.y - 6, 12, 12);
      context.strokeRect(pickup.x - 6, pickup.y - 6, 12, 12);
    }
    context.restore();
  }
}

function drawAmplifierGlyph(
  context: ArenaCanvasContext,
  centerX: number,
  centerY: number,
  slotRadius: number,
): void {
  context.save();
  context.beginPath();
  context.arc(centerX, centerY, slotRadius * 0.58, 0, Math.PI * 2);
  context.strokeStyle = "#e9d5ff";
  context.lineWidth = 1.5;
  context.shadowColor = "#c084fc";
  context.shadowBlur = 12;
  context.stroke();

  context.beginPath();
  context.moveTo(centerX + slotRadius * 0.14, centerY - slotRadius * 0.36);
  context.lineTo(centerX - slotRadius * 0.16, centerY + slotRadius * 0.02);
  context.lineTo(centerX - slotRadius * 0.02, centerY + slotRadius * 0.02);
  context.lineTo(centerX - slotRadius * 0.12, centerY + slotRadius * 0.36);
  context.lineTo(centerX + slotRadius * 0.17, centerY - slotRadius * 0.04);
  context.lineTo(centerX + slotRadius * 0.03, centerY - slotRadius * 0.04);
  context.closePath();
  context.fillStyle = "#f5d0fe";
  context.fill();
  context.restore();
}

function drawEnemies(
  context: ArenaCanvasContext,
  enemies: readonly ArenaEnemyRenderState[],
  eclipse: ArenaEclipseRenderState | null,
  centerX: number,
  centerY: number,
): void {
  for (const enemy of enemies) {
    if (eclipse) {
      const distanceFromCore = Math.hypot(
        enemy.x - centerX,
        enemy.y - centerY,
      );
      context.save();
      context.globalAlpha =
        distanceFromCore > eclipse.visibilityRadius ? 0.035 : 1;
    }
    drawEnemy(context, enemy);
    if (eclipse) {
      context.restore();
    }
  }
}

function drawEclipseDarkness(
  context: ArenaCanvasContext,
  width: number,
  height: number,
  visibilityRadius: number,
): void {
  context.save();
  context.fillStyle = "rgba(1, 4, 12, 0.78)";
  context.fillRect(0, 0, width, height);
  context.beginPath();
  context.arc(width / 2, height / 2, visibilityRadius, 0, Math.PI * 2);
  context.strokeStyle = "rgba(103, 232, 249, 0.18)";
  context.lineWidth = 1.5;
  context.stroke();
  context.restore();
}

function drawEclipseAtmosphere(
  context: ArenaCanvasContext,
  width: number,
  height: number,
  eclipse: ArenaEclipseRenderState,
): void {
  const elapsedSeconds = eclipse.boss.breachProgress * 60;
  const centerX = width / 2;
  const centerY = height / 2;
  const arenaRadius = Math.min(width, height) * 0.46;
  const particles = [
    { angle: -2.7, orbit: 0.28, speed: 0.035, radius: 1.5 },
    { angle: -1.9, orbit: 0.62, speed: -0.027, radius: 1.8 },
    { angle: -0.8, orbit: 0.43, speed: 0.031, radius: 1.4 },
    { angle: 0.1, orbit: 0.76, speed: -0.024, radius: 1.7 },
    { angle: 1.05, orbit: 0.34, speed: 0.039, radius: 1.6 },
    { angle: 2.15, orbit: 0.68, speed: -0.03, radius: 1.5 },
    { angle: 2.95, orbit: 0.48, speed: 0.026, radius: 1.8 },
    { angle: 3.8, orbit: 0.82, speed: -0.022, radius: 1.4 },
  ] as const;

  for (const [index, particle] of particles.entries()) {
    const angle = particle.angle + elapsedSeconds * particle.speed;
    const distance = arenaRadius * particle.orbit;
    const pulse =
      0.5 + 0.5 * Math.sin(elapsedSeconds * 0.55 + index * 1.7);
    context.save();
    context.globalAlpha = 0.07 + pulse * 0.06;
    context.beginPath();
    context.arc(
      centerX + Math.cos(angle) * distance,
      centerY + Math.sin(angle) * distance,
      particle.radius,
      0,
      Math.PI * 2,
    );
    context.fillStyle = "#67e8f9";
    context.shadowColor = "#22d3ee";
    context.shadowBlur = 5;
    context.fill();
    context.restore();
  }
}

function drawEclipseObjectives(
  context: ArenaCanvasContext,
  eclipse: ArenaEclipseRenderState,
): void {
  const { boss } = eclipse;
  const pulse =
    0.5 + 0.5 * Math.sin(boss.breachProgress * Math.PI * 8);
  context.save();
  context.globalAlpha = 0.06 + pulse * 0.08;
  context.beginPath();
  context.arc(
    boss.x,
    boss.y,
    boss.radius + 14 + pulse * 5,
    0,
    Math.PI * 2,
  );
  context.fillStyle = "#fb7185";
  context.fill();
  for (const obelisk of eclipse.obelisks) {
    context.beginPath();
    context.arc(
      obelisk.x,
      obelisk.y,
      obelisk.radius + 8 + pulse * 4,
      0,
      Math.PI * 2,
    );
    context.fillStyle = "#22d3ee";
    context.fill();
  }
  context.restore();

  context.save();
  context.beginPath();
  context.arc(
    boss.x,
    boss.y,
    boss.radius + 9,
    -Math.PI / 2,
    -Math.PI / 2 + Math.PI * 2 * boss.breachProgress,
  );
  context.strokeStyle = "rgba(251, 113, 133, 0.95)";
  context.lineWidth = 3;
  context.shadowColor = "rgba(251, 113, 133, 0.9)";
  context.shadowBlur = 12;
  context.stroke();

  context.beginPath();
  context.moveTo(boss.x, boss.y - boss.radius);
  context.lineTo(boss.x + boss.radius * 0.85, boss.y);
  context.lineTo(boss.x, boss.y + boss.radius);
  context.lineTo(boss.x - boss.radius * 0.85, boss.y);
  context.closePath();
  context.fillStyle = "#7f1d3d";
  context.strokeStyle = "#fda4af";
  context.lineWidth = 2;
  context.shadowColor = "#fb7185";
  context.shadowBlur = 20;
  context.fill();
  context.stroke();
  context.font = "700 11px monospace";
  context.textBaseline = "bottom";
  context.fillStyle = "#fecdd3";
  context.shadowColor = "#fb7185";
  context.shadowBlur = 8;
  context.fillText(
    `BREACH ${Math.ceil(boss.breachRemainingMs / 1_000)}s`,
    boss.x - 38,
    boss.y - boss.radius - 6,
  );
  context.restore();

  for (const obelisk of eclipse.obelisks) {
    const healthRatio = Math.max(
      0,
      Math.min(1, obelisk.health / obelisk.maxHealth),
    );
    context.save();
    context.beginPath();
    context.moveTo(obelisk.x, obelisk.y - obelisk.radius);
    context.lineTo(obelisk.x + obelisk.radius, obelisk.y);
    context.lineTo(obelisk.x, obelisk.y + obelisk.radius);
    context.lineTo(obelisk.x - obelisk.radius, obelisk.y);
    context.closePath();
    context.fillStyle = "#164e63";
    context.strokeStyle = "#67e8f9";
    context.lineWidth = 2;
    context.shadowColor = "#22d3ee";
    context.shadowBlur = 16;
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = "rgba(15, 23, 42, 0.9)";
    context.fillRect(obelisk.x - obelisk.radius, obelisk.y + obelisk.radius + 5, obelisk.radius * 2, 3);
    context.fillStyle = "#67e8f9";
    context.fillRect(
      obelisk.x - obelisk.radius,
      obelisk.y + obelisk.radius + 5,
      obelisk.radius * 2 * healthRatio,
      3,
    );
    context.restore();
  }
}

interface EnemyVisual {
  fill: string;
  stroke: string;
  shadow: string;
  sides: number;
  rotation: number;
}

const ENEMY_VISUALS: Record<EnemyType, EnemyVisual> = {
  swarmer: {
    fill: "#9f284a",
    stroke: "#fda4af",
    shadow: "rgba(251, 113, 133, 0.7)",
    sides: 6,
    rotation: 0,
  },
  tank: {
    fill: "#78350f",
    stroke: "#fbbf24",
    shadow: "rgba(245, 158, 11, 0.7)",
    sides: 4,
    rotation: Math.PI / 4,
  },
  splitter: {
    fill: "#9a3412",
    stroke: "#fdba74",
    shadow: "rgba(251, 146, 60, 0.7)",
    sides: 3,
    rotation: -Math.PI / 2,
  },
  "splitter-fragment": {
    fill: "#c2410c",
    stroke: "#fed7aa",
    shadow: "rgba(251, 146, 60, 0.55)",
    sides: 3,
    rotation: -Math.PI / 2,
  },
  conductor: {
    fill: "#155e75",
    stroke: "#67e8f9",
    shadow: "rgba(34, 211, 238, 0.75)",
    sides: 4,
    rotation: 0,
  },
  phaser: {
    fill: "#581c87",
    stroke: "#d8b4fe",
    shadow: "rgba(192, 132, 252, 0.75)",
    sides: 5,
    rotation: -Math.PI / 2,
  },
  bastion: {
    fill: "#713f12",
    stroke: "#fde68a",
    shadow: "rgba(251, 191, 36, 0.75)",
    sides: 6,
    rotation: Math.PI / 6,
  },
};

function drawEnemy(context: ArenaCanvasContext, enemy: ArenaEnemyRenderState): void {
  const visual = ENEMY_VISUALS[enemy.type];
  const healthRatio = Math.max(0, Math.min(1, enemy.health / enemy.maxHealth));
  const healthBarWidth = Math.max(20, enemy.radius * 2);

  context.save();
  drawEnemyBehavior(context, enemy);
  context.beginPath();
  for (let vertex = 0; vertex < visual.sides; vertex += 1) {
    const angle = visual.rotation + (vertex * Math.PI * 2) / visual.sides;
    const x = enemy.x + Math.cos(angle) * enemy.radius;
    const y = enemy.y + Math.sin(angle) * enemy.radius;
    if (vertex === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }
  context.closePath();
  context.fillStyle = visual.fill;
  context.strokeStyle = visual.stroke;
  context.lineWidth = 1.5;
  context.shadowColor = visual.shadow;
  context.shadowBlur = 12;
  context.fill();
  context.stroke();
  context.shadowBlur = 0;

  const healthBarX = enemy.x - healthBarWidth / 2;
  const healthBarY = enemy.y - enemy.radius - 7;
  context.fillStyle = "rgba(15, 23, 42, 0.9)";
  context.fillRect(healthBarX, healthBarY, healthBarWidth, 3);
  context.fillStyle = visual.stroke;
  context.fillRect(healthBarX, healthBarY, healthBarWidth * healthRatio, 3);
  context.restore();
}

function drawEnemyBehavior(
  context: ArenaCanvasContext,
  enemy: ArenaEnemyRenderState,
): void {
  switch (enemy.behavior.kind) {
    case "conductor-aura":
      context.beginPath();
      context.arc(enemy.x, enemy.y, enemy.behavior.radius, 0, Math.PI * 2);
      context.strokeStyle = "rgba(34, 211, 238, 0.65)";
      context.lineWidth = 1.5;
      context.setLineDash([6, 4]);
      context.stroke();
      context.setLineDash([]);
      return;
    case "phaser-warning": {
      const direction = (enemy.behavior.directionDeg * Math.PI) / 180;
      const halfSector = (enemy.behavior.sectorAngleDeg * Math.PI) / 360;
      context.beginPath();
      context.moveTo(enemy.x, enemy.y);
      context.arc(
        enemy.x,
        enemy.y,
        enemy.behavior.maxDisplacementPx,
        direction - halfSector,
        direction + halfSector,
      );
      context.closePath();
      context.fillStyle = "rgba(192, 132, 252, 0.24)";
      context.strokeStyle = "rgba(216, 180, 254, 0.9)";
      context.lineWidth = 1.5;
      context.fill();
      context.stroke();
      return;
    }
    case "bastion-shield":
      context.beginPath();
      context.arc(
        enemy.x,
        enemy.y,
        enemy.behavior.active
          ? enemy.behavior.radius
          : enemy.radius + 5,
        0,
        Math.PI * 2,
      );
      context.strokeStyle = enemy.behavior.active
        ? "rgba(103, 232, 249, 0.85)"
        : "rgba(253, 230, 138, 0.85)";
      context.lineWidth = enemy.behavior.active ? 2.5 : 1.5;
      context.setLineDash(enemy.behavior.active ? [] : [3, 4]);
      context.stroke();
      context.setLineDash([]);
      return;
    case "none":
      return;
  }
}

function drawWeaponAttackEffects(
  context: ArenaCanvasContext,
  effects: readonly WeaponAttackRenderState[],
): void {
  for (const effect of effects) {
    if (
      !Number.isFinite(effect.elapsedMs) ||
      effect.elapsedMs < 0 ||
      !Number.isFinite(effect.durationMs) ||
      effect.durationMs <= 0 ||
      effect.pathPoints.length === 0
    ) {
      throw new RangeError("Weapon attack render effect is invalid.");
    }

    const progress = Math.min(1, effect.elapsedMs / effect.durationMs);
    switch (effect.weaponType) {
      case "gatling":
        for (const point of effect.pathPoints) {
          drawProjectileTracer(context, effect.source, point, progress);
        }
        break;
      case "scatter":
        for (const point of effect.pathPoints) {
          drawProjectileTracer(context, effect.source, point, progress, true);
        }
        break;
      case "railgun": {
        const endpoint = effect.pathPoints.at(-1);
        if (!endpoint) {
          throw new Error("Railgun effect must include a shot endpoint.");
        }
        drawRailgunBeam(context, effect.source, endpoint, progress);
        break;
      }
      case "tesla":
        drawTeslaChain(context, effect.source, effect.pathPoints, progress);
        break;
    }
  }
}

function drawProjectileTracer(
  context: ArenaCanvasContext,
  source: WeaponAttackPoint,
  endpoint: WeaponAttackPoint,
  progress: number,
  isScatterPellet = false,
): void {
  const tailProgress = Math.max(0, progress - 0.18);
  const tailX = source.x + (endpoint.x - source.x) * tailProgress;
  const tailY = source.y + (endpoint.y - source.y) * tailProgress;
  const headX = source.x + (endpoint.x - source.x) * progress;
  const headY = source.y + (endpoint.y - source.y) * progress;

  context.save();
  context.beginPath();
  context.moveTo(tailX, tailY);
  context.lineTo(headX, headY);
  context.strokeStyle = isScatterPellet
    ? "rgba(251, 191, 36, 0.96)"
    : "rgba(125, 211, 252, 0.95)";
  context.lineWidth = isScatterPellet ? 2.5 : 2;
  context.shadowColor = isScatterPellet ? "#f59e0b" : "#7dd3fc";
  context.shadowBlur = isScatterPellet ? 11 : 9;
  context.stroke();
  context.beginPath();
  context.arc(headX, headY, isScatterPellet ? 3 : 2.5, 0, Math.PI * 2);
  context.fillStyle = isScatterPellet ? "#fef3c7" : "#e0f2fe";
  context.shadowBlur = 5;
  context.fill();
  context.restore();
}

function drawRailgunBeam(
  context: ArenaCanvasContext,
  source: WeaponAttackPoint,
  endpoint: WeaponAttackPoint,
  progress: number,
): void {
  const headX = source.x + (endpoint.x - source.x) * progress;
  const headY = source.y + (endpoint.y - source.y) * progress;

  context.save();
  context.beginPath();
  context.moveTo(source.x, source.y);
  context.lineTo(headX, headY);
  context.strokeStyle = "rgba(56, 189, 248, 0.7)";
  context.lineWidth = 7;
  context.shadowColor = "#38bdf8";
  context.shadowBlur = 20;
  context.stroke();
  context.strokeStyle = "rgba(255, 255, 255, 0.98)";
  context.lineWidth = 2.5;
  context.shadowBlur = 8;
  context.stroke();
  context.restore();
}

function drawTeslaChain(
  context: ArenaCanvasContext,
  source: WeaponAttackPoint,
  targets: readonly WeaponAttackPoint[],
  progress: number,
): void {
  const chainProgress = progress * targets.length;
  for (let index = 0; index < targets.length; index += 1) {
    const segmentProgress = Math.min(
      1,
      Math.max(0, chainProgress - index),
    );
    if (segmentProgress === 0) {
      continue;
    }

    const start = index === 0 ? source : targets[index - 1];
    const end = targets[index];
    if (!start || !end) {
      throw new Error("Tesla chain effect contains a missing target.");
    }
    drawLightningSegment(context, start, end, segmentProgress, index);
  }
}

function drawLightningSegment(
  context: ArenaCanvasContext,
  start: WeaponAttackPoint,
  endpoint: WeaponAttackPoint,
  progress: number,
  segmentIndex: number,
): void {
  const deltaX = endpoint.x - start.x;
  const deltaY = endpoint.y - start.y;
  const length = Math.hypot(deltaX, deltaY);
  const endX = start.x + deltaX * progress;
  const endY = start.y + deltaY * progress;
  const perpendicularX = length === 0 ? 0 : -deltaY / length;
  const perpendicularY = length === 0 ? 0 : deltaX / length;

  context.save();
  context.beginPath();
  context.moveTo(start.x, start.y);
  for (let step = 1; step <= 4; step += 1) {
    const fraction = step / 5;
    if (fraction >= progress) {
      break;
    }
    const side = (step + segmentIndex) % 2 === 0 ? -1 : 1;
    const offset = side * (7 + ((step + segmentIndex) % 3) * 2);
    context.lineTo(
      start.x + deltaX * fraction + perpendicularX * offset,
      start.y + deltaY * fraction + perpendicularY * offset,
    );
  }
  context.lineTo(endX, endY);
  context.strokeStyle = "#bae6fd";
  context.lineWidth = 2.5;
  context.shadowColor = "#38bdf8";
  context.shadowBlur = 13;
  context.stroke();
  context.restore();
}

function drawWeaponSlotReadout(
  context: ArenaCanvasContext,
  weapon: WeaponSlotRenderState,
  worldAngleDeg: number,
): void {
  const lines = getWeaponSlotReadoutLines(weapon, worldAngleDeg);
  const cardWidth = 300;
  const cardHeight = 16 + lines.length * 18;

  context.save();
  context.fillStyle = "rgba(4, 14, 23, 0.9)";
  context.strokeStyle = "rgba(103, 232, 249, 0.55)";
  context.lineWidth = 1;
  context.fillRect(16, 16, cardWidth, cardHeight);
  context.strokeRect(16, 16, cardWidth, cardHeight);
  context.font = "600 11px Consolas, monospace";
  context.textBaseline = "top";
  lines.forEach((line, index) => {
    context.fillStyle = index === 0 ? "#a5f3fc" : "#d6e8f1";
    context.fillText(line, 27, 25 + index * 18);
  });
  context.restore();
}

function getWeaponSlotReadoutLines(
  weapon: WeaponSlotRenderState,
  worldAngleDeg: number,
): string[] {
  const weaponName = weapon.weaponType.toUpperCase();
  const lines = [
    `SLOT ${weapon.slotIndex + 1} / ${weaponName} / ${worldAngleDeg.toFixed(1)}°`,
    `RARITY ${weapon.rarity.toUpperCase()} / LEVEL ${weapon.level}`,
  ];
  lines.push(...weapon.activeMilestones.map(formatMilestone));
  lines.push(...weapon.activeAffixes.map(formatAffix));

  if (weapon.weaponType === "amplifier") {
    lines.push(
      `DAMAGE +${formatPercent(weapon.damageBonus)}% / ATTACK SPEED +${formatPercent(weapon.attackSpeedBonus)}%`,
      "PASSIVE / NO ATTACK OR COOLDOWN",
    );
    return lines;
  }

  switch (weapon.weaponType) {
    case "gatling":
      lines.push(
        `DAMAGE ${formatDamage(weapon.damage)} / SHOT`,
        `TARGETS x${weapon.maxTargets}`,
      );
      break;
    case "scatter":
      lines.push(
        `DAMAGE ${formatDamage(weapon.damage)} / PELLET x${weapon.pelletCount}`,
      );
      break;
    case "railgun":
      lines.push(
        `DAMAGE ${formatDamage(weapon.damage)} / HIT / MAX ${weapon.maxHits} HITS`,
      );
      break;
    case "tesla":
      lines.push(
        `DAMAGE ${formatDamage(weapon.damage)} / HIT / MAX ${weapon.maxJumps} JUMPS`,
      );
      break;
  }

  lines.push(
    `COOLDOWN ${Math.round(weapon.cooldownMs)} MS`,
    `RANGE ${weapon.range} / CONE ${weapon.sectorAngleDeg}°`,
  );
  return lines;
}

function formatMilestone(milestone: WeaponMilestoneEffect): string {
  switch (milestone.kind) {
    case "additional-targets":
      return `MILESTONE +${milestone.amount} TARGETS`;
    case "additional-pellets":
      return `MILESTONE +${milestone.amount} PELLETS`;
    case "additional-pierces":
      return `MILESTONE +${milestone.amount} PIERCES`;
    case "additional-jumps":
      return `MILESTONE +${milestone.amount} JUMPS`;
    case "range-bonus":
      return `MILESTONE +${formatPercent(milestone.amount)}% RANGE`;
    case "amplifier-damage-bonus":
      return `MILESTONE +${formatPercent(milestone.amount)}% AMPLIFIER DAMAGE`;
    case "amplifier-attack-speed-bonus":
      return `MILESTONE +${formatPercent(milestone.amount)}% AMPLIFIER SPEED`;
  }
}

function formatAffix({ affix, source, count }: ActiveAffixReadout): string {
  const sourceLabel = source === "weapon" ? "WEAPON" : `CHIP x${count}`;
  return `AFFIX ${sourceLabel} ${affix.group.toUpperCase()} T${affix.tier} / ${formatAffixEffect(affix.effect, count)}`;
}

function formatAffixEffect(
  effect: RewardAffixEffect,
  count: number,
): string {
  switch (effect.kind) {
    case "damage-bonus":
      return `DAMAGE +${formatPercent(effect.amount * count)}%`;
    case "attack-speed-bonus":
      return `SPEED +${formatPercent(effect.amount * count)}%`;
    case "range-bonus":
      return `RANGE +${formatPercent(effect.amount * count)}%`;
    case "additional-targets":
      return `+${effect.amount * count} TARGETS`;
    case "additional-pellets":
      return `+${effect.amount * count} PELLETS`;
    case "additional-pierces":
      return `+${effect.amount * count} PIERCES`;
    case "additional-jumps":
      return `+${effect.amount * count} JUMPS`;
    case "amplifier-damage-bonus":
      return `AMP DAMAGE +${formatPercent(effect.amount * count)}%`;
    case "amplifier-attack-speed-bonus":
      return `AMP SPEED +${formatPercent(effect.amount * count)}%`;
  }
}

function formatDamage(damage: number): string {
  return Number.isInteger(damage) ? `${damage}` : `${Number(damage.toFixed(1))}`;
}

function formatPercent(value: number): number {
  return Math.round(value * 100);
}

function drawGrid(
  context: ArenaCanvasContext,
  width: number,
  height: number,
): void {
  context.beginPath();
  for (let x = 0; x <= width; x += 36) {
    context.moveTo(x, 0);
    context.lineTo(x, height);
  }
  for (let y = 0; y <= height; y += 36) {
    context.moveTo(0, y);
    context.lineTo(width, y);
  }
  context.strokeStyle = "rgba(71, 110, 140, 0.12)";
  context.lineWidth = 1;
  context.stroke();
}
