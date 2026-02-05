import { KARAKURA_TILE_SIZE } from './tiles';

export interface TileRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LandmarkZone extends TileRect {
  id: string;
  name: string;
}

export interface LandmarkAnchor {
  id: string;
  label: string;
  tileX: number;
  tileY: number;
}

export interface WorldPoint {
  x: number;
  y: number;
}

export const KARAKURA_MAP_DIMENSIONS = {
  columns: 80,
  rows: 56,
  tileSize: KARAKURA_TILE_SIZE,
  worldWidth: 80 * KARAKURA_TILE_SIZE,
  worldHeight: 56 * KARAKURA_TILE_SIZE,
} as const;

export const KARAKURA_LANDMARK_ZONES: ReadonlyArray<LandmarkZone> = [
  {
    id: 'kurosaki-clinic',
    name: 'Kurosaki Clinic District',
    x: 7,
    y: 31,
    width: 15,
    height: 13,
  },
  {
    id: 'urahara-shop',
    name: 'Urahara Shop Block',
    x: 11,
    y: 16,
    width: 12,
    height: 9,
  },
  {
    id: 'karakura-high',
    name: 'Karakura High Grounds',
    x: 45,
    y: 5,
    width: 20,
    height: 17,
  },
  {
    id: 'shopping-street',
    name: 'Shopping Street',
    x: 25,
    y: 33,
    width: 34,
    height: 9,
  },
  {
    id: 'town-square',
    name: 'Town Square',
    x: 31,
    y: 21,
    width: 15,
    height: 11,
  },
  {
    id: 'riverside',
    name: 'Riverside Walk',
    x: 58,
    y: 40,
    width: 20,
    height: 13,
  },
];

export const KARAKURA_ANCHORS: Readonly<Record<string, LandmarkAnchor>> = {
  playerSpawn: {
    id: 'playerSpawn',
    label: 'Kurosaki Clinic Entrance',
    tileX: 13,
    tileY: 41,
  },
  clinicEntrance: {
    id: 'clinicEntrance',
    label: 'Kurosaki Clinic Door',
    tileX: 13,
    tileY: 39,
  },
  uraharaFront: {
    id: 'uraharaFront',
    label: 'Urahara Shop Front',
    tileX: 16,
    tileY: 25,
  },
  highSchoolGate: {
    id: 'highSchoolGate',
    label: 'Karakura High Gate',
    tileX: 53,
    tileY: 23,
  },
  shoppingArcade: {
    id: 'shoppingArcade',
    label: 'Shopping Arcade Center',
    tileX: 43,
    tileY: 37,
  },
  riversideBridge: {
    id: 'riversideBridge',
    label: 'Riverside Bridge',
    tileX: 63,
    tileY: 29,
  },
};

export function tileToWorldCenter(tileX: number, tileY: number): WorldPoint {
  return {
    x: (tileX + 0.5) * KARAKURA_TILE_SIZE,
    y: (tileY + 0.5) * KARAKURA_TILE_SIZE,
  };
}
