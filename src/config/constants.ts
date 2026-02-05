import { CharacterStats } from '../types/character-types';

// Game configuration constants for Bleach RPG
export const GAME_CONFIG = {
  // Display settings - HD resolution (16:9 aspect ratio)
  // 960x540 scales perfectly to 1080p (2x) and 4K (4x)
  WIDTH: 1920,
  HEIGHT: 1080,

  // Tile and sprite settings
  TILE_SIZE: 64,
  CHARACTER_WIDTH: 192,
  CHARACTER_HEIGHT: 192,

  // Movement speeds (pixels per second)
  PLAYER_SPEED: 800,
  DASH_SPEED: 1800,
  DASH_DURATION: 180, // milliseconds
  DASH_COOLDOWN: 400, // milliseconds

  // Animation frame durations (milliseconds)
  ANIMATION_SPEED: {
    IDLE: 150,
    WALK: 100,
    ATTACK: 50,
    DASH: 40,
    HURT: 80,
    DEATH: 100,
    SPECIAL: 60,
  },

  // Combat settings
  ATTACK_COMBO_WINDOW: 500, // milliseconds to chain attacks
} as const;

// Direction types for 8-directional movement
export type Direction =
  | 'up' | 'down' | 'left' | 'right'
  | 'up-left' | 'up-right' | 'down-left' | 'down-right';

// All 8 directions in clockwise order starting from down (front-facing)
export const ALL_DIRECTIONS: Direction[] = [
  'down', 'down-left', 'left', 'up-left',
  'up', 'up-right', 'right', 'down-right',
];

// All possible animation states
export type AnimationState =
  | 'idle'
  | 'walk'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'dash'
  | 'hurt'
  | 'death'
  | 'special';

// Input key bindings
export const INPUT_KEYS = {
  MOVE_UP: ['KeyW', 'ArrowUp'],
  MOVE_DOWN: ['KeyS', 'ArrowDown'],
  MOVE_LEFT: ['KeyA', 'ArrowLeft'],
  MOVE_RIGHT: ['KeyD', 'ArrowRight'],
  INTERACT: ['KeyE', 'Enter'],
  ATTACK: ['KeyJ', 'KeyZ'],
  DASH: ['KeyK', 'KeyX'],
  SPECIAL: ['KeyL', 'KeyC'],
} as const;

// Default character stats for different character types
export const DEFAULT_CHARACTER_STATS: CharacterStats = {
  maxHealth: 100,
  attack: 15,
  defense: 10,
  speed: 800,
  spiritualPressure: 100,
  maxSpiritualPressure: 100,
};

// Combat configuration
export const COMBAT_CONFIG = {
  // Damage calculation
  MIN_DAMAGE: 1,
  CRIT_MULTIPLIER: 1.5,

  // Invulnerability frames
  HURT_INVULNERABILITY_MS: 500,
  DASH_INVULNERABILITY_MS: 180,

  // Combo system
  MAX_COMBO_HITS: 3,
  COMBO_WINDOW_MS: 500,
} as const;
