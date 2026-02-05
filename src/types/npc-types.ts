export type NpcRole =
  | 'student'
  | 'shopkeeper'
  | 'friend'
  | 'resident'
  | 'vendor'
  | 'civilian';

export interface NpcPatrolPoint {
  x: number;
  y: number;
  waitMs?: number;
}

export interface NpcDialogueEntry {
  speaker?: string;
  text: string;
}

export interface NpcPatrolConfig {
  speed: number;
  loop: boolean;
  points: NpcPatrolPoint[];
}

export interface NpcPalette {
  outfit: string;
  accent: string;
  hair: string;
}

export interface NpcConfig {
  id: string;
  name: string;
  role: NpcRole;
  spawn: {
    x: number;
    y: number;
  };
  interactionRadius: number;
  patrol: NpcPatrolConfig;
  dialogue: NpcDialogueEntry[];
  palette: NpcPalette;
}
