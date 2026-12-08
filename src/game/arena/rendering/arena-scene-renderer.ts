import type { ArenaEclipseRenderState } from "../arena-render-state.types";
import type { ArenaCanvasContext } from "./canvas-renderer.types";

export function drawEclipseDarkness(
  context: ArenaCanvasContext,
  width: number,
  height: number,
  visibilityRadius: number,
): void {
  context.save();
  context.beginPath();
  context.rect(0, 0, width, height);
  context.moveTo(width / 2 + visibilityRadius, height / 2);
  context.arc(width / 2, height / 2, visibilityRadius, 0, Math.PI * 2);
  context.fillStyle = "rgba(1, 4, 12, 0.78)";
  context.fill("evenodd");
  context.beginPath();
  context.arc(width / 2, height / 2, visibilityRadius, 0, Math.PI * 2);
  context.strokeStyle = "rgba(103, 232, 249, 0.18)";
  context.lineWidth = 1.5;
  context.stroke();
  context.restore();
}

export function drawEclipseAtmosphere(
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

export function drawEclipseObjectives(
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

export function drawGrid(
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
