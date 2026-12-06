import type { ArenaRewardPickupRenderState } from "../arena-render-state.types";
import type { ArenaCanvasContext } from "./canvas-renderer.types";

export function drawRewardPickups(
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
