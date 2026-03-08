export type AvatarRole = "boke" | "tsukkomi";

export type Expression =
  | "neutral"
  | "happy"
  | "surprised"
  | "angry"
  | "confused"
  | "smug"
  | "embarrassed";

export type Gesture = "none" | "point" | "wave" | "slap" | "bow" | "shrug";

export type Timing = "normal" | "fast" | "slow" | "pause";

export interface DialogueLine {
  role: AvatarRole;
  text: string;
  expression: Expression;
  gesture: Gesture;
  timing: Timing;
}

export interface ManzaiScript {
  title: string;
  topic: string;
  lines: DialogueLine[];
}

export interface GiftItem {
  id: string;
  name: string;
  emoji: string;
  weight: number;
}

export interface ActiveGift {
  id: string;
  item: GiftItem;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  createdAt: number;
}

export type ReactionType = "laugh" | "applause" | "heckle";

export interface ReactionState {
  laugh: number;
  applause: number;
  heckle: number;
}

export type PerformanceStatus =
  | "idle"
  | "loading"
  | "performing"
  | "paused"
  | "finished";
