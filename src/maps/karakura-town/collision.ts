import { KARAKURA_LAYOUT } from './layout';
import { KARAKURA_MAP_DIMENSIONS } from './landmarks';
import {
  BLOCKING_DETAIL_TILES,
  BLOCKING_GROUND_TILES,
  BLOCKING_STRUCTURE_TILES,
  KARAKURA_TILE_SIZE,
  KarakuraTileId,
} from './tiles';

export interface CollisionBox {
  x: number;
  y: number;
  width: number;
  height: number;
  reason: string;
}

function mergeBlockedRuns(
  layer: KarakuraTileId[][],
  isBlocked: (tile: KarakuraTileId) => boolean,
  reasonPrefix: string
): CollisionBox[] {
  const boxes: CollisionBox[] = [];

  for (let y = 0; y < KARAKURA_MAP_DIMENSIONS.rows; y++) {
    let x = 0;
    while (x < KARAKURA_MAP_DIMENSIONS.columns) {
      if (!isBlocked(layer[y][x])) {
        x++;
        continue;
      }

      const startX = x;
      while (x < KARAKURA_MAP_DIMENSIONS.columns && isBlocked(layer[y][x])) {
        x++;
      }

      boxes.push({
        x: startX * KARAKURA_TILE_SIZE,
        y: y * KARAKURA_TILE_SIZE,
        width: (x - startX) * KARAKURA_TILE_SIZE,
        height: KARAKURA_TILE_SIZE,
        reason: `${reasonPrefix}-${y}-${startX}`,
      });
    }
  }

  return boxes;
}

function createPerimeterCollision(): CollisionBox[] {
  const thickness = KARAKURA_TILE_SIZE;
  const worldWidth = KARAKURA_MAP_DIMENSIONS.worldWidth;
  const worldHeight = KARAKURA_MAP_DIMENSIONS.worldHeight;

  return [
    { x: 0, y: -thickness, width: worldWidth, height: thickness, reason: 'world-top-boundary' },
    { x: 0, y: worldHeight, width: worldWidth, height: thickness, reason: 'world-bottom-boundary' },
    { x: -thickness, y: 0, width: thickness, height: worldHeight, reason: 'world-left-boundary' },
    { x: worldWidth, y: 0, width: thickness, height: worldHeight, reason: 'world-right-boundary' },
  ];
}

export function buildKarakuraCollisionBoxes(): CollisionBox[] {
  const structureBoxes = mergeBlockedRuns(
    KARAKURA_LAYOUT.structures,
    (tile) => BLOCKING_STRUCTURE_TILES.has(tile),
    'structure'
  );

  const detailBoxes = mergeBlockedRuns(
    KARAKURA_LAYOUT.details,
    (tile) => BLOCKING_DETAIL_TILES.has(tile),
    'detail'
  );

  const waterBoxes = mergeBlockedRuns(
    KARAKURA_LAYOUT.ground,
    (tile) => BLOCKING_GROUND_TILES.has(tile),
    'water'
  );

  return [
    ...structureBoxes,
    ...detailBoxes,
    ...waterBoxes,
    ...createPerimeterCollision(),
  ];
}

export const KARAKURA_COLLISION_BOXES = buildKarakuraCollisionBoxes();
