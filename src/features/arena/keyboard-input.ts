import { TurretRotation } from "../../game/engine/turret-rotation";
import { isEditableTarget, isKeyboardInputEvent } from "./keyboard-input.helpers";

export function attachTurretKeyboardInput(
  target: EventTarget,
  rotation: TurretRotation,
  isRunActive: () => boolean,
): () => void {
  const onKeyDown = (event: Event): void => {
    if (
      isKeyboardInputEvent(event) &&
      rotation.handleKeyDown(
        event.key,
        isRunActive(),
        event.repeat,
        event.code,
      )
    ) {
      event.preventDefault();
    }
  };

  const onKeyUp = (event: Event): void => {
    if (isKeyboardInputEvent(event)) {
      rotation.handleKeyUp(event.key, event.code);
    }
  };

  const onBlur = (): void => {
    rotation.clearHeldInputs();
  };

  target.addEventListener("keydown", onKeyDown);
  target.addEventListener("keyup", onKeyUp);
  target.addEventListener("blur", onBlur);

  return () => {
    target.removeEventListener("keydown", onKeyDown);
    target.removeEventListener("keyup", onKeyUp);
    target.removeEventListener("blur", onBlur);
    rotation.clearHeldInputs();
  };
}

export function attachQuickbarKeyboardInput(
  target: EventTarget,
  selectCell: (cellIndex: number) => void,
): () => void {
  const onKeyDown = (event: Event): void => {
    if (!isKeyboardInputEvent(event) || event.repeat || isEditableTarget(event.target)) {
      return;
    }

    const cellIndex =
      event.key === "0"
        ? 9
        : /^[1-9]$/.test(event.key)
          ? Number(event.key) - 1
          : null;
    if (cellIndex === null) {
      return;
    }

    selectCell(cellIndex);
    event.preventDefault();
  };

  target.addEventListener("keydown", onKeyDown);
  return () => target.removeEventListener("keydown", onKeyDown);
}
