export const ROLES = ["Top", "Jungle", "Mid", "Bot", "Support"] as const;

export type Role = (typeof ROLES)[number];
export type Side = "blue" | "red";
export type ActionKind = "ban" | "pick";

export interface Champion {
  id: string;
  name: string;
  roles: Role[];
  traits: string[];
  meta: number;
}

export interface DraftStep {
  index: number;
  kind: ActionKind;
  side: Side;
  phase: string;
}

export interface DraftAction {
  step: number;
  kind: ActionKind;
  side: Side;
  championId: string;
}

export interface DraftGame {
  winner?: Side;
  notes: string;
  actions: DraftAction[];
}

export interface Series {
  schema: 1;
  id: string;
  title: string;
  format: 3 | 5;
  currentGame: number;
  games: DraftGame[];
  updatedAt: string;
  isExample: boolean;
}

export interface Recommendation {
  champion: Champion;
  score: number;
  reasons: string[];
}

export interface SeriesSummary {
  blue: number;
  red: number;
  completed: number;
  exhausted: Champion[];
}
