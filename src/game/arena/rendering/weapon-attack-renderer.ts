import type { WeaponAttackPoint, WeaponAttackRenderState } from "../arena-render-state.types";
import type { ArenaCanvasContext } from "./canvas-renderer.types";

export function drawWeaponAttackEffects(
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
