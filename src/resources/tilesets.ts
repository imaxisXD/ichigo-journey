import { LdtkResource } from '@excaliburjs/plugin-ldtk';
import {
  LDTK_ENTITIES,
  parsePlayerStart,
  parseHollowSpawn,
  LdtkEntityInstance,
} from '../types/ldtk-types';

/**
 * LDtk level resources
 */

// Soul Society level
export const soulSocietyLevel = new LdtkResource(
  './assets/levels/soul-society.ldtk',
  {
    // Configure path resolver for Vite
    useTilemapCameraStrategy: true,
  }
);

// Export all level resources for the loader
export const LevelResources = {
  SoulSociety: soulSocietyLevel,
} as const;

/**
 * Entity factory for processing LDtk entities
 */
export function processLdtkEntities(entities: LdtkEntityInstance[]) {
  const result = {
    playerStart: null as ReturnType<typeof parsePlayerStart> | null,
    hollowSpawns: [] as ReturnType<typeof parseHollowSpawn>[],
  };

  for (const entity of entities) {
    switch (entity.__identifier) {
      case LDTK_ENTITIES.PLAYER_START:
        result.playerStart = parsePlayerStart(entity);
        break;
      case LDTK_ENTITIES.HOLLOW_SPAWN:
        result.hollowSpawns.push(parseHollowSpawn(entity));
        break;
    }
  }

  return result;
}
