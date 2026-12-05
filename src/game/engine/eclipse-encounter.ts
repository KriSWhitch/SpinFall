import { CORE_CONFIG } from "../config/game-config";
import type { ArenaEventConfig } from "../config/arena-event-config";
import { EclipseObelisk } from "../entities/eclipse-obelisk";
import type { ArenaEclipseRenderState } from "./canvas-renderer";

const ARENA_RADIUS_RATIO = 0.46;
const BOSS_RADIUS = 20;
const OBELISK_ANGLES_RAD = [
  -Math.PI / 4,
  Math.PI / 4,
  (3 * Math.PI) / 4,
  (5 * Math.PI) / 4,
] as const;

type EclipseEncounterStatus =
  | "inactive"
  | "active"
  | "completed"
  | "breached";

export class EclipseEncounter {
  private status: EclipseEncounterStatus = "inactive";
  private obelisks: EclipseObelisk[] = [];
  private bossPosition = { x: 0, y: 0 };
  private breachProgress = 0;
  private breachRemainingMs: number;

  constructor(
    private readonly config: Readonly<ArenaEventConfig>,
    initiallyResolved = false,
  ) {
    this.status = initiallyResolved ? "completed" : "inactive";
    this.breachRemainingMs = config.eclipseBreachDurationMs;
  }

  get isActive(): boolean {
    return this.status === "active";
  }

  get damageableObelisks(): readonly EclipseObelisk[] {
    return this.obelisks;
  }

  update(elapsedMs: number, width: number, height: number): boolean {
    if (
      !Number.isFinite(elapsedMs) ||
      elapsedMs < 0 ||
      !Number.isFinite(width) ||
      width <= 0 ||
      !Number.isFinite(height) ||
      height <= 0
    ) {
      throw new RangeError("Eclipse time and arena dimensions must be valid.");
    }

    this.lastWidth = width;
    this.lastHeight = height;

    if (
      this.status === "inactive" &&
      elapsedMs >= this.config.eclipseStartMs
    ) {
      this.status = "active";
      this.obelisks = OBELISK_ANGLES_RAD.map(
        (angle, index) =>
          new EclipseObelisk(
            `eclipse-obelisk-${index + 1}`,
            0,
            0,
            this.config.eclipseObeliskHealth,
          ),
      );
    }

    if (!this.isActive) {
      return false;
    }

    const arenaRadius = Math.min(width, height) * ARENA_RADIUS_RATIO;
    const coreRadius = Math.min(width, height) * CORE_CONFIG.radiusRatio;
    const elapsedInEncounter = elapsedMs - this.config.eclipseStartMs;
    this.breachProgress = Math.min(
      elapsedInEncounter / this.config.eclipseBreachDurationMs,
      1,
    );
    this.breachRemainingMs = Math.max(
      0,
      this.config.eclipseBreachDurationMs - elapsedInEncounter,
    );
    const bossDistance =
      arenaRadius -
      (arenaRadius - coreRadius - BOSS_RADIUS) * this.breachProgress;
    this.bossPosition = {
      x: width / 2,
      y: height / 2 - bossDistance,
    };

    const obeliskDistance =
      arenaRadius * this.config.eclipseObeliskRadiusRatio;
    this.obelisks.forEach((obelisk, index) => {
      const angle = OBELISK_ANGLES_RAD[index];
      if (angle === undefined) {
        return;
      }
      obelisk.x = width / 2 + Math.cos(angle) * obeliskDistance;
      obelisk.y = height / 2 + Math.sin(angle) * obeliskDistance;
    });

    if (elapsedInEncounter >= this.config.eclipseBreachDurationMs) {
      this.status = "breached";
      return true;
    }

    return false;
  }

  defeatObelisk(id: string): boolean {
    if (!this.isActive) {
      return false;
    }
    const index = this.obelisks.findIndex((obelisk) => obelisk.id === id);
    if (index < 0) {
      return false;
    }

    this.obelisks.splice(index, 1);
    if (this.obelisks.length !== 0) {
      return false;
    }

    this.status = "completed";
    return true;
  }

  getRenderState(): ArenaEclipseRenderState | null {
    if (!this.isActive) {
      return null;
    }

    return {
      visibilityRadius:
        ARENA_RADIUS_RATIO *
        this.config.eclipseVisibilityRadiusRatio *
        Math.min(this.lastWidth, this.lastHeight),
      boss: {
        ...this.bossPosition,
        radius: BOSS_RADIUS,
        breachProgress: this.breachProgress,
        breachRemainingMs: this.breachRemainingMs,
      },
      obelisks: this.obelisks.map((obelisk) => ({
        id: obelisk.id,
        x: obelisk.x,
        y: obelisk.y,
        radius: obelisk.config.radius,
        health: obelisk.health,
        maxHealth: obelisk.maxHealth,
      })),
    };
  }

  reset(initiallyResolved = false): void {
    this.status = initiallyResolved ? "completed" : "inactive";
    this.obelisks = [];
    this.bossPosition = { x: 0, y: 0 };
    this.breachProgress = 0;
    this.breachRemainingMs = this.config.eclipseBreachDurationMs;
  }

  private lastWidth = 600;
  private lastHeight = 600;
}
