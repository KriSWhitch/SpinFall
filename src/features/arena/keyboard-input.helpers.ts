import type { KeyboardInputEvent } from "./keyboard-input.types";

export function isKeyboardInputEvent(
  event: Event,
): event is KeyboardInputEvent {
  return (
    "key" in event &&
    typeof event.key === "string" &&
    "code" in event &&
    typeof event.code === "string" &&
    "repeat" in event &&
    typeof event.repeat === "boolean"
  );
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") {
    return false;
  }
  if ("isContentEditable" in target && target.isContentEditable === true) {
    return true;
  }
  if (!("tagName" in target) || typeof target.tagName !== "string") {
    return false;
  }

  const tagName = target.tagName.toUpperCase();
  return tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT";
}
