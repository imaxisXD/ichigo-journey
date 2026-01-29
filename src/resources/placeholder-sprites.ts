import {
  Animation,
  AnimationStrategy,
  Color,
  GraphicsGroup,
  Rectangle,
  vec,
} from 'excalibur';
import { CharacterAnimations, DirectionalAnimations } from '../types/animation-types';
import { Direction, GAME_CONFIG } from '../config/constants';

/**
 * Creates placeholder animations for testing without actual Aseprite files.
 * Uses colored rectangles to represent different animation states.
 */

const CHAR_WIDTH = GAME_CONFIG.CHARACTER_WIDTH;
const CHAR_HEIGHT = GAME_CONFIG.CHARACTER_HEIGHT;

// Colors for different states
const COLORS = {
  idle: Color.fromHex('#4a90d9'),      // Blue
  walk: Color.fromHex('#5cb85c'),      // Green
  attack: Color.fromHex('#d9534f'),    // Red
  dash: Color.fromHex('#f0ad4e'),      // Orange
  hurt: Color.fromHex('#9b59b6'),      // Purple
  death: Color.fromHex('#333333'),     // Dark grey
  special: Color.fromHex('#00bcd4'),   // Cyan
};

// Direction indicator colors
const DIRECTION_COLORS: Record<Direction, Color> = {
  'up': Color.fromHex('#ffffff'),
  'down': Color.fromHex('#555555'),
  'left': Color.fromHex('#888888'),
  'right': Color.fromHex('#bbbbbb'),
  'up-left': Color.fromHex('#cccccc'),
  'up-right': Color.fromHex('#dddddd'),
  'down-left': Color.fromHex('#666666'),
  'down-right': Color.fromHex('#777777'),
};

/**
 * Create a simple character graphic styled like a pixel art character
 */
function createCharacterGraphic(baseColor: Color, direction: Direction): GraphicsGroup {
  // Body (main rectangle)
  const bodyWidth = CHAR_WIDTH - 4;
  const bodyHeight = CHAR_HEIGHT - 16;
  const body = new Rectangle({
    width: bodyWidth,
    height: bodyHeight,
    color: baseColor,
  });

  // Head (circle-ish on top)
  const headSize = 16;
  const head = new Rectangle({
    width: headSize,
    height: headSize,
    color: Color.fromHex('#ffdbac'), // Skin tone
  });

  // Hair (on top of head)
  const hairWidth = 18;
  const hairHeight = 8;
  const hair = new Rectangle({
    width: hairWidth,
    height: hairHeight,
    color: Color.fromHex('#ff6b00'), // Orange hair for Ichigo
  });

  // Direction indicator
  const indicatorSize = 6;
  const indicator = new Rectangle({
    width: indicatorSize,
    height: indicatorSize,
    color: DIRECTION_COLORS[direction],
  });

  // Position indicator based on direction
  let indicatorOffset = vec(0, 0);
  const edgeX = CHAR_WIDTH / 2 - 4;
  const edgeY = CHAR_HEIGHT / 2 - 4;
  switch (direction) {
    case 'up':        indicatorOffset = vec(0, -edgeY); break;
    case 'down':      indicatorOffset = vec(0, edgeY); break;
    case 'left':      indicatorOffset = vec(-edgeX, 0); break;
    case 'right':     indicatorOffset = vec(edgeX, 0); break;
    case 'up-left':   indicatorOffset = vec(-edgeX, -edgeY); break;
    case 'up-right':  indicatorOffset = vec(edgeX, -edgeY); break;
    case 'down-left': indicatorOffset = vec(-edgeX, edgeY); break;
    case 'down-right':indicatorOffset = vec(edgeX, edgeY); break;
  }

  return new GraphicsGroup({
    members: [
      { graphic: body, offset: vec(0, 6) },
      { graphic: head, offset: vec(0, -CHAR_HEIGHT / 2 + headSize / 2 + 4) },
      { graphic: hair, offset: vec(0, -CHAR_HEIGHT / 2 + 4) },
      { graphic: indicator, offset: indicatorOffset },
    ],
  });
}

/**
 * Create animation with slight visual variation per frame
 */
function createAnimation(
  baseColor: Color,
  direction: Direction,
  frameCount: number,
  loop: boolean,
  frameDuration: number
): Animation {
  const frames = [];

  for (let i = 0; i < frameCount; i++) {
    const variation = Math.sin((i / frameCount) * Math.PI) * 0.12;
    const r = Math.min(255, Math.max(0, baseColor.r + variation * 30));
    const g = Math.min(255, Math.max(0, baseColor.g + variation * 30));
    const b = Math.min(255, Math.max(0, baseColor.b + variation * 30));
    const frameColor = new Color(r, g, b);

    frames.push({
      graphic: createCharacterGraphic(frameColor, direction),
      duration: frameDuration,
    });
  }

  return new Animation({
    frames,
    strategy: loop ? AnimationStrategy.Loop : AnimationStrategy.Freeze,
  });
}

/**
 * Create directional animations for a state
 */
function createDirectionalAnimations(
  baseColor: Color,
  frameCount: number,
  loop: boolean,
  frameDuration: number
): DirectionalAnimations {
  return {
    'up': createAnimation(baseColor, 'up', frameCount, loop, frameDuration),
    'down': createAnimation(baseColor, 'down', frameCount, loop, frameDuration),
    'left': createAnimation(baseColor, 'left', frameCount, loop, frameDuration),
    'right': createAnimation(baseColor, 'right', frameCount, loop, frameDuration),
    'up-left': createAnimation(baseColor, 'up-left', frameCount, loop, frameDuration),
    'up-right': createAnimation(baseColor, 'up-right', frameCount, loop, frameDuration),
    'down-left': createAnimation(baseColor, 'down-left', frameCount, loop, frameDuration),
    'down-right': createAnimation(baseColor, 'down-right', frameCount, loop, frameDuration),
  };
}

/**
 * Create a complete set of placeholder animations
 */
export function createPlaceholderAnimations(): CharacterAnimations {
  return {
    idle: createDirectionalAnimations(COLORS.idle, 4, true, GAME_CONFIG.ANIMATION_SPEED.IDLE),
    walk: createDirectionalAnimations(COLORS.walk, 6, true, GAME_CONFIG.ANIMATION_SPEED.WALK),
    attack1: createAnimation(COLORS.attack, 'down', 4, false, GAME_CONFIG.ANIMATION_SPEED.ATTACK),
    attack2: createAnimation(Color.fromHex('#c9302c'), 'down', 4, false, GAME_CONFIG.ANIMATION_SPEED.ATTACK),
    attack3: createAnimation(Color.fromHex('#ac2925'), 'down', 5, false, GAME_CONFIG.ANIMATION_SPEED.ATTACK),
    dash: createAnimation(COLORS.dash, 'down', 4, false, GAME_CONFIG.ANIMATION_SPEED.DASH),
    hurt: createAnimation(COLORS.hurt, 'down', 3, false, GAME_CONFIG.ANIMATION_SPEED.HURT),
    death: createAnimation(COLORS.death, 'down', 8, false, GAME_CONFIG.ANIMATION_SPEED.DEATH),
    special: createAnimation(COLORS.special, 'down', 10, false, GAME_CONFIG.ANIMATION_SPEED.SPECIAL),
  };
}

/**
 * Configuration options for placeholder sprites
 */
export interface PlaceholderConfig {
  width?: number;
  height?: number;
  hairColor?: string;
  bodyColor?: string;
}

/**
 * Placeholder loader that mimics AsepriteCharacterLoader interface
 */
export class PlaceholderCharacterLoader {
  private loaded = false;

  constructor(_config?: PlaceholderConfig) {
    // Config can be used for custom colors/dimensions in future
  }

  getResource() {
    return null;
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  markLoaded(): void {
    this.loaded = true;
  }

  buildAnimations(): CharacterAnimations {
    return createPlaceholderAnimations();
  }
}
