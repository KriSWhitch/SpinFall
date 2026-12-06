export interface MenuOptionsDialogProps {
  readonly volume: number;
  readonly onVolumeChange: (volume: number) => void;
  readonly onClose: () => void;
}
