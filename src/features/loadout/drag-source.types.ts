export type ArenaLoadoutDragSource =
  | { readonly type: "stash"; readonly index: number }
  | { readonly type: "slot"; readonly index: number };
