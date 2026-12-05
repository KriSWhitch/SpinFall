export class EclipseObelisk {
  readonly kind = "obelisk";
  readonly type = "eclipse-obelisk";
  readonly config: { readonly radius: number };
  health: number;

  constructor(
    readonly id: string,
    public x: number,
    public y: number,
    readonly maxHealth: number,
    radius = 14,
  ) {
    if (
      !id.trim() ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isSafeInteger(maxHealth) ||
      maxHealth <= 0 ||
      !Number.isFinite(radius) ||
      radius <= 0
    ) {
      throw new RangeError("Eclipse obelisk values must be finite and positive.");
    }

    this.health = maxHealth;
    this.config = Object.freeze({ radius });
  }
}
