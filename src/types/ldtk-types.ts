import { vec, Vector } from 'excalibur';

// LDtk entity types for the game
export interface LdtkEntityInstance {
  __identifier: string;
  __worldX: number;
  __worldY: number;
  __pivot: [number, number];
  width: number;
  height: number;
  fieldInstances: LdtkFieldInstance[];
}

export interface LdtkFieldInstance {
  __identifier: string;
  __value: unknown;
  __type: string;
}

// Custom entity types used in the game
export interface PlayerStartEntity {
  type: 'PlayerStart';
  position: Vector;
}

export interface HollowSpawnEntity {
  type: 'HollowSpawn';
  position: Vector;
  hollowType?: string;
}

export interface CollisionTile {
  x: number;
  y: number;
  solid: boolean;
}

// Layer names used in LDtk
export const LDTK_LAYERS = {
  COLLISIONS: 'Collisions',
  BACKGROUND: 'Background',
  ENTITIES: 'Entities',
} as const;

// Entity identifiers in LDtk
export const LDTK_ENTITIES = {
  PLAYER_START: 'PlayerStart',
  HOLLOW_SPAWN: 'HollowSpawn',
} as const;

// Collision values in IntGrid
export const COLLISION_VALUES = {
  PASSABLE: 0,
  SOLID: 1,
} as const;

// Helper function to convert LDtk entity to game entity
export function parsePlayerStart(entity: LdtkEntityInstance): PlayerStartEntity {
  return {
    type: 'PlayerStart',
    position: vec(entity.__worldX, entity.__worldY),
  };
}

export function parseHollowSpawn(entity: LdtkEntityInstance): HollowSpawnEntity {
  const hollowTypeField = entity.fieldInstances.find(
    f => f.__identifier === 'hollowType'
  );

  return {
    type: 'HollowSpawn',
    position: vec(entity.__worldX, entity.__worldY),
    hollowType: hollowTypeField?.__value as string | undefined,
  };
}
