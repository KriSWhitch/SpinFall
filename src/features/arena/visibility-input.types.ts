export interface VisibilityChangeTarget extends EventTarget {
  readonly visibilityState: DocumentVisibilityState;
}
