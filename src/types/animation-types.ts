import { Animation } from 'excalibur';
import { Direction, AnimationState } from '../config/constants';

// Animation tag names as they appear in Aseprite files
export const ANIMATION_TAGS = {
  // Directional idle animations (8 directions)
  IDLE_DOWN: 'idle_down',
  IDLE_DOWN_LEFT: 'idle_down-left',
  IDLE_LEFT: 'idle_left',
  IDLE_UP_LEFT: 'idle_up-left',
  IDLE_UP: 'idle_up',
  IDLE_UP_RIGHT: 'idle_up-right',
  IDLE_RIGHT: 'idle_right',
  IDLE_DOWN_RIGHT: 'idle_down-right',

  // Directional walk animations (8 directions)
  WALK_DOWN: 'walk_down',
  WALK_DOWN_LEFT: 'walk_down-left',
  WALK_LEFT: 'walk_left',
  WALK_UP_LEFT: 'walk_up-left',
  WALK_UP: 'walk_up',
  WALK_UP_RIGHT: 'walk_up-right',
  WALK_RIGHT: 'walk_right',
  WALK_DOWN_RIGHT: 'walk_down-right',

  // Combat animations (non-directional)
  ATTACK1: 'attack1',
  ATTACK2: 'attack2',
  ATTACK3: 'attack3',
  DASH: 'dash',
  HURT: 'hurt',
  DEATH: 'death',
  SPECIAL: 'special',
} as const;

export type AnimationTag = typeof ANIMATION_TAGS[keyof typeof ANIMATION_TAGS];

// Interface for 8-directional animation sets
export interface DirectionalAnimations {
  up: Animation;
  'up-right': Animation;
  right: Animation;
  'down-right': Animation;
  down: Animation;
  'down-left': Animation;
  left: Animation;
  'up-left': Animation;
}

// Complete character animations collection
export interface CharacterAnimations {
  idle: DirectionalAnimations;
  walk: DirectionalAnimations;
  attack1: Animation;
  attack2: Animation;
  attack3: Animation;
  dash: Animation;
  hurt: Animation;
  death: Animation;
  special: Animation;
}

// Helper type for animation lookup
export type AnimationKey = `${AnimationState}_${Direction}` | AnimationState;

// Animation configuration for building animations
export interface AnimationConfig {
  tag: AnimationTag;
  loop: boolean;
  speed?: number; // Frame duration override in ms
}

// Map of animation states to their configurations
export const ANIMATION_CONFIGS: Record<string, AnimationConfig> = {
  // Looping directional idle animations (8 directions)
  idle_down: { tag: ANIMATION_TAGS.IDLE_DOWN, loop: true },
  'idle_down-left': { tag: ANIMATION_TAGS.IDLE_DOWN_LEFT, loop: true },
  idle_left: { tag: ANIMATION_TAGS.IDLE_LEFT, loop: true },
  'idle_up-left': { tag: ANIMATION_TAGS.IDLE_UP_LEFT, loop: true },
  idle_up: { tag: ANIMATION_TAGS.IDLE_UP, loop: true },
  'idle_up-right': { tag: ANIMATION_TAGS.IDLE_UP_RIGHT, loop: true },
  idle_right: { tag: ANIMATION_TAGS.IDLE_RIGHT, loop: true },
  'idle_down-right': { tag: ANIMATION_TAGS.IDLE_DOWN_RIGHT, loop: true },

  // Looping directional walk animations (8 directions)
  walk_down: { tag: ANIMATION_TAGS.WALK_DOWN, loop: true },
  'walk_down-left': { tag: ANIMATION_TAGS.WALK_DOWN_LEFT, loop: true },
  walk_left: { tag: ANIMATION_TAGS.WALK_LEFT, loop: true },
  'walk_up-left': { tag: ANIMATION_TAGS.WALK_UP_LEFT, loop: true },
  walk_up: { tag: ANIMATION_TAGS.WALK_UP, loop: true },
  'walk_up-right': { tag: ANIMATION_TAGS.WALK_UP_RIGHT, loop: true },
  walk_right: { tag: ANIMATION_TAGS.WALK_RIGHT, loop: true },
  'walk_down-right': { tag: ANIMATION_TAGS.WALK_DOWN_RIGHT, loop: true },

  // Non-looping combat animations
  attack1: { tag: ANIMATION_TAGS.ATTACK1, loop: false },
  attack2: { tag: ANIMATION_TAGS.ATTACK2, loop: false },
  attack3: { tag: ANIMATION_TAGS.ATTACK3, loop: false },
  dash: { tag: ANIMATION_TAGS.DASH, loop: false },
  hurt: { tag: ANIMATION_TAGS.HURT, loop: false },
  death: { tag: ANIMATION_TAGS.DEATH, loop: false },
  special: { tag: ANIMATION_TAGS.SPECIAL, loop: false },
};
