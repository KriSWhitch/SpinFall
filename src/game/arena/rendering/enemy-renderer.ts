import type { ArenaEnemyRenderState, ArenaEclipseRenderState } from "../arena-render-state.types";
import { ENEMY_VISUALS } from "./canvas-renderer.constants";
import type { ArenaCanvasContext } from "./canvas-renderer.types";

export function drawEnemies(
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
