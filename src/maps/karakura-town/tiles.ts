import { GAME_CONFIG } from '../../config/constants';

export const KARAKURA_TILE_SIZE = GAME_CONFIG.TILE_SIZE;

export const KARAKURA_TILESET_COLUMNS = 8;
export const KARAKURA_TILESET_ROWS = 8;

export enum KarakuraTileId {
  Empty = 0,
  Asphalt = 1,
  AsphaltAlt = 2,
  Sidewalk = 3,
  SidewalkEdge = 4,
  Crosswalk = 5,
  PlazaStone = 6,
  SchoolYard = 7,
  Grass = 8,
  GrassAlt = 9,
  River = 10,
  RiverFoam = 11,
  RiverWall = 12,
  RoofRed = 13,
  RoofBrown = 14,
  RoofGray = 15,
  WallCream = 16,
  Window = 17,
  Door = 18,
  TreeCanopy = 19,
  TreeTrunk = 20,
  Hedge = 21,
  Sign = 22,
  Shadow = 23,
  BridgeDeck = 24,
  BridgeRail = 25,
}

export interface TileFrame {
  col: number;
  row: number;
}

export const TILE_FRAMES: Readonly<Record<KarakuraTileId, TileFrame>> = {
  [KarakuraTileId.Empty]: { col: 0, row: 0 },
  [KarakuraTileId.Asphalt]: { col: 1, row: 0 },
  [KarakuraTileId.AsphaltAlt]: { col: 2, row: 0 },
  [KarakuraTileId.Sidewalk]: { col: 3, row: 0 },
  [KarakuraTileId.SidewalkEdge]: { col: 4, row: 0 },
  [KarakuraTileId.Crosswalk]: { col: 5, row: 0 },
  [KarakuraTileId.PlazaStone]: { col: 6, row: 0 },
  [KarakuraTileId.SchoolYard]: { col: 7, row: 0 },
  [KarakuraTileId.Grass]: { col: 0, row: 1 },
  [KarakuraTileId.GrassAlt]: { col: 1, row: 1 },
  [KarakuraTileId.River]: { col: 2, row: 1 },
  [KarakuraTileId.RiverFoam]: { col: 3, row: 1 },
  [KarakuraTileId.RiverWall]: { col: 4, row: 1 },
  [KarakuraTileId.RoofRed]: { col: 5, row: 1 },
  [KarakuraTileId.RoofBrown]: { col: 6, row: 1 },
  [KarakuraTileId.RoofGray]: { col: 7, row: 1 },
  [KarakuraTileId.WallCream]: { col: 0, row: 2 },
  [KarakuraTileId.Window]: { col: 1, row: 2 },
  [KarakuraTileId.Door]: { col: 2, row: 2 },
  [KarakuraTileId.TreeCanopy]: { col: 3, row: 2 },
  [KarakuraTileId.TreeTrunk]: { col: 4, row: 2 },
  [KarakuraTileId.Hedge]: { col: 5, row: 2 },
  [KarakuraTileId.Sign]: { col: 6, row: 2 },
  [KarakuraTileId.Shadow]: { col: 7, row: 2 },
  [KarakuraTileId.BridgeDeck]: { col: 0, row: 3 },
  [KarakuraTileId.BridgeRail]: { col: 1, row: 3 },
};

export const KARAKURA_TILE_GROUPS = {
  asphalt: [KarakuraTileId.Asphalt, KarakuraTileId.AsphaltAlt, KarakuraTileId.Crosswalk],
  sidewalk: [KarakuraTileId.Sidewalk, KarakuraTileId.SidewalkEdge],
  walls: [KarakuraTileId.WallCream],
  roofs: [KarakuraTileId.RoofRed, KarakuraTileId.RoofBrown, KarakuraTileId.RoofGray],
  river: [KarakuraTileId.River, KarakuraTileId.RiverFoam, KarakuraTileId.RiverWall],
  foliage: [KarakuraTileId.Grass, KarakuraTileId.GrassAlt, KarakuraTileId.TreeCanopy, KarakuraTileId.TreeTrunk, KarakuraTileId.Hedge],
  signage: [KarakuraTileId.Sign],
} as const;

export const BLOCKING_STRUCTURE_TILES = new Set<KarakuraTileId>([
  KarakuraTileId.RoofRed,
  KarakuraTileId.RoofBrown,
  KarakuraTileId.RoofGray,
  KarakuraTileId.WallCream,
  KarakuraTileId.Door,
  KarakuraTileId.Window,
]);

export const BLOCKING_DETAIL_TILES = new Set<KarakuraTileId>([
  KarakuraTileId.TreeTrunk,
  KarakuraTileId.Hedge,
  KarakuraTileId.Sign,
  KarakuraTileId.BridgeRail,
]);

export const BLOCKING_GROUND_TILES = new Set<KarakuraTileId>([
  KarakuraTileId.River,
  KarakuraTileId.RiverFoam,
]);
