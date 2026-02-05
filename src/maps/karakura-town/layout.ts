import { KARAKURA_MAP_DIMENSIONS, KARAKURA_LANDMARK_ZONES } from './landmarks';
import {
  KARAKURA_TILE_GROUPS,
  KarakuraTileId,
} from './tiles';

export interface KarakuraTownLayout {
  readonly columns: number;
  readonly rows: number;
  readonly ground: KarakuraTileId[][];
  readonly structures: KarakuraTileId[][];
  readonly details: KarakuraTileId[][];
}

function createLayer(fill: KarakuraTileId): KarakuraTileId[][] {
  return Array.from(
    { length: KARAKURA_MAP_DIMENSIONS.rows },
    () => Array.from({ length: KARAKURA_MAP_DIMENSIONS.columns }, () => fill)
  );
}

function forRect(
  x: number,
  y: number,
  width: number,
  height: number,
  apply: (tileX: number, tileY: number) => void
): void {
  const maxX = x + width;
  const maxY = y + height;

  for (let tileY = y; tileY < maxY; tileY++) {
    for (let tileX = x; tileX < maxX; tileX++) {
      if (
        tileX < 0 ||
        tileY < 0 ||
        tileX >= KARAKURA_MAP_DIMENSIONS.columns ||
        tileY >= KARAKURA_MAP_DIMENSIONS.rows
      ) {
        continue;
      }
      apply(tileX, tileY);
    }
  }
}

function paintRect(
  layer: KarakuraTileId[][],
  x: number,
  y: number,
  width: number,
  height: number,
  tileId: KarakuraTileId
): void {
  forRect(x, y, width, height, (tileX, tileY) => {
    layer[tileY][tileX] = tileId;
  });
}

function paintHorizontalRoad(
  ground: KarakuraTileId[][],
  x: number,
  y: number,
  width: number,
  height: number
): void {
  forRect(x, y, width, height, (tileX, tileY) => {
    ground[tileY][tileX] = (tileX + tileY) % 2 === 0
      ? KarakuraTileId.Asphalt
      : KarakuraTileId.AsphaltAlt;
  });
}

function paintVerticalRoad(
  ground: KarakuraTileId[][],
  x: number,
  y: number,
  width: number,
  height: number
): void {
  paintHorizontalRoad(ground, x, y, width, height);
}

function paintSidewalks(ground: KarakuraTileId[][]): void {
  const asphaltTiles = new Set<KarakuraTileId>(KARAKURA_TILE_GROUPS.asphalt);
  const foliageTiles = new Set<KarakuraTileId>([
    KarakuraTileId.Grass,
    KarakuraTileId.GrassAlt,
    KarakuraTileId.SchoolYard,
  ]);

  const clone = ground.map((row) => [...row]);

  for (let y = 0; y < KARAKURA_MAP_DIMENSIONS.rows; y++) {
    for (let x = 0; x < KARAKURA_MAP_DIMENSIONS.columns; x++) {
      if (!asphaltTiles.has(ground[y][x])) {
        continue;
      }

      const cardinalNeighbors = [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ];

      for (const [nx, ny] of cardinalNeighbors) {
        if (
          nx >= 0 &&
          ny >= 0 &&
          nx < KARAKURA_MAP_DIMENSIONS.columns &&
          ny < KARAKURA_MAP_DIMENSIONS.rows &&
          foliageTiles.has(ground[ny][nx])
        ) {
          clone[ny][nx] = KarakuraTileId.Sidewalk;
        }
      }

      const diagonalNeighbors = [
        [x - 1, y - 1],
        [x + 1, y - 1],
        [x - 1, y + 1],
        [x + 1, y + 1],
      ];

      for (const [nx, ny] of diagonalNeighbors) {
        if (
          nx >= 0 &&
          ny >= 0 &&
          nx < KARAKURA_MAP_DIMENSIONS.columns &&
          ny < KARAKURA_MAP_DIMENSIONS.rows &&
          foliageTiles.has(ground[ny][nx])
        ) {
          clone[ny][nx] = KarakuraTileId.SidewalkEdge;
        }
      }
    }
  }

  for (let y = 0; y < KARAKURA_MAP_DIMENSIONS.rows; y++) {
    for (let x = 0; x < KARAKURA_MAP_DIMENSIONS.columns; x++) {
      ground[y][x] = clone[y][x];
    }
  }
}

function placeTree(details: KarakuraTileId[][], trunkX: number, trunkY: number): void {
  details[trunkY][trunkX] = KarakuraTileId.TreeTrunk;

  const canopyOffsets = [
    [-1, -1], [0, -1], [1, -1],
    [-1, 0], [0, 0], [1, 0],
    [-1, 1], [0, 1], [1, 1],
  ];

  for (const [ox, oy] of canopyOffsets) {
    const x = trunkX + ox;
    const y = trunkY + oy;
    if (
      x < 0 ||
      y < 0 ||
      x >= KARAKURA_MAP_DIMENSIONS.columns ||
      y >= KARAKURA_MAP_DIMENSIONS.rows
    ) {
      continue;
    }

    if (details[y][x] === KarakuraTileId.Empty) {
      details[y][x] = KarakuraTileId.TreeCanopy;
    }
  }

  details[trunkY][trunkX] = KarakuraTileId.TreeTrunk;
}

function paintBuilding(
  structures: KarakuraTileId[][],
  details: KarakuraTileId[][],
  x: number,
  y: number,
  width: number,
  height: number,
  roofTile: KarakuraTileId,
  doorX: number,
  doorY: number
): void {
  paintRect(structures, x, y, width, height, roofTile);

  forRect(x, y + height - 1, width, 1, (tileX, tileY) => {
    details[tileY][tileX] = KarakuraTileId.WallCream;
  });

  forRect(x + 1, y + height - 1, Math.max(0, width - 2), 1, (tileX, tileY) => {
    if ((tileX + tileY) % 2 === 0) {
      details[tileY][tileX] = KarakuraTileId.Window;
    }
  });

  if (
    doorX >= 0 &&
    doorY >= 0 &&
    doorX < KARAKURA_MAP_DIMENSIONS.columns &&
    doorY < KARAKURA_MAP_DIMENSIONS.rows
  ) {
    details[doorY][doorX] = KarakuraTileId.Door;
  }
}

function paintCrosswalk(ground: KarakuraTileId[][], x: number, y: number, width: number, horizontal: boolean): void {
  if (horizontal) {
    forRect(x, y, width, 1, (tileX, tileY) => {
      ground[tileY][tileX] = tileX % 2 === 0
        ? KarakuraTileId.Crosswalk
        : KarakuraTileId.Asphalt;
    });
  } else {
    forRect(x, y, 1, width, (tileX, tileY) => {
      ground[tileY][tileX] = tileY % 2 === 0
        ? KarakuraTileId.Crosswalk
        : KarakuraTileId.AsphaltAlt;
    });
  }
}

function paintRiverside(ground: KarakuraTileId[][], details: KarakuraTileId[][]): void {
  const riverStart = 64;
  for (let y = 0; y < KARAKURA_MAP_DIMENSIONS.rows; y++) {
    ground[y][63] = KarakuraTileId.RiverWall;
    for (let x = riverStart; x < KARAKURA_MAP_DIMENSIONS.columns; x++) {
      ground[y][x] = (x + y) % 2 === 0 ? KarakuraTileId.River : KarakuraTileId.RiverFoam;
    }
  }

  // Bridge crossing toward riverside walk.
  paintRect(ground, 60, 28, 20, 4, KarakuraTileId.BridgeDeck);
  paintRect(details, 60, 28, 20, 1, KarakuraTileId.BridgeRail);
  paintRect(details, 60, 31, 20, 1, KarakuraTileId.BridgeRail);
}

export function buildKarakuraTownLayout(): KarakuraTownLayout {
  const ground = createLayer(KarakuraTileId.Grass);
  const structures = createLayer(KarakuraTileId.Empty);
  const details = createLayer(KarakuraTileId.Empty);

  // Add grass variation to break repetition in suburban blocks.
  for (let y = 0; y < KARAKURA_MAP_DIMENSIONS.rows; y++) {
    for (let x = 0; x < KARAKURA_MAP_DIMENSIONS.columns; x++) {
      if ((x * 17 + y * 11) % 7 === 0) {
        ground[y][x] = KarakuraTileId.GrassAlt;
      }
    }
  }

  // Canon-relative road spine: clinic west, high school north-east, shopping street east of center.
  paintHorizontalRoad(ground, 0, 27, 64, 5);
  paintHorizontalRoad(ground, 24, 35, 40, 4);
  paintVerticalRoad(ground, 35, 0, 5, KARAKURA_MAP_DIMENSIONS.rows);
  paintVerticalRoad(ground, 18, 13, 4, KARAKURA_MAP_DIMENSIONS.rows - 13);

  // Landmark grounds.
  paintRect(ground, 46, 6, 18, 15, KarakuraTileId.SchoolYard);
  paintRect(ground, 31, 21, 15, 11, KarakuraTileId.PlazaStone);
  paintRect(ground, 25, 33, 34, 9, KarakuraTileId.Sidewalk);

  // Crosswalks at major intersections.
  paintCrosswalk(ground, 32, 29, 12, true);
  paintCrosswalk(ground, 37, 24, 12, false);
  paintCrosswalk(ground, 17, 37, 10, false);

  // Core building massing.
  paintBuilding(structures, details, 9, 33, 10, 7, KarakuraTileId.RoofBrown, 13, 39); // Kurosaki Clinic
  paintBuilding(structures, details, 13, 18, 8, 6, KarakuraTileId.RoofRed, 16, 24); // Urahara Shop
  paintBuilding(structures, details, 48, 8, 12, 6, KarakuraTileId.RoofGray, 54, 14); // Karakura High main
  paintBuilding(structures, details, 50, 15, 8, 4, KarakuraTileId.RoofBrown, 54, 19); // Karakura High annex

  // Shopping street row houses and stores.
  const roofCycle = [KarakuraTileId.RoofRed, KarakuraTileId.RoofBrown, KarakuraTileId.RoofGray];
  let roofIndex = 0;
  for (let x = 27; x <= 53; x += 6) {
    paintBuilding(structures, details, x, 34, 5, 3, roofCycle[roofIndex % roofCycle.length], x + 2, 37);
    roofIndex++;
  }

  // Town square kiosk and signage.
  paintBuilding(structures, details, 37, 24, 4, 3, KarakuraTileId.RoofRed, 38, 27);
  details[39][13] = KarakuraTileId.Sign;
  details[25][16] = KarakuraTileId.Sign;
  details[23][53] = KarakuraTileId.Sign;
  details[37][43] = KarakuraTileId.Sign;

  // Foliage and hedges around calm neighborhood zones.
  const trees = [
    [7, 29], [22, 29], [24, 19], [44, 6], [64, 38], [67, 44], [73, 47], [59, 43], [57, 19], [32, 18],
  ];
  for (const [x, y] of trees) {
    placeTree(details, x, y);
  }

  paintRect(details, 6, 44, 16, 1, KarakuraTileId.Hedge);
  paintRect(details, 45, 22, 18, 1, KarakuraTileId.Hedge);
  paintRect(details, 57, 40, 7, 1, KarakuraTileId.Hedge);

  // River channel and bridge toward riverside district.
  paintRiverside(ground, details);

  // Soft shadows to make rooftop masses read with anime-style depth.
  forRect(9, 40, 10, 1, (x, y) => { details[y][x] = KarakuraTileId.Shadow; });
  forRect(13, 24, 8, 1, (x, y) => { details[y][x] = KarakuraTileId.Shadow; });
  forRect(48, 14, 12, 1, (x, y) => { details[y][x] = KarakuraTileId.Shadow; });

  // Keep declared landmark zones represented in detail layer for quick validation.
  for (const zone of KARAKURA_LANDMARK_ZONES) {
    const centerX = zone.x + Math.floor(zone.width / 2);
    const centerY = zone.y + Math.floor(zone.height / 2);
    if (details[centerY][centerX] === KarakuraTileId.Empty) {
      details[centerY][centerX] = KarakuraTileId.Sign;
    }
  }

  paintSidewalks(ground);

  return {
    columns: KARAKURA_MAP_DIMENSIONS.columns,
    rows: KARAKURA_MAP_DIMENSIONS.rows,
    ground,
    structures,
    details,
  };
}

export const KARAKURA_LAYOUT = buildKarakuraTownLayout();
