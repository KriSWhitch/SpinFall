export interface KeyboardInputEvent extends Event {
  key: string;
  code: string;
  repeat: boolean;
}
