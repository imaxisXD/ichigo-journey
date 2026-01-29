import { AsepriteResource } from '@excaliburjs/plugin-aseprite';
import {
  SpriteSheetCharacterLoader,
  createSimpleConfig,
  createSpriteLoaderFromConfig,
} from '../systems/animation/spritesheet-loader';
import type { CharacterSpriteConfig, DirectionalAnimationConfig } from '../systems/animation/spritesheet-loader';
import { GAME_CONFIG, ALL_DIRECTIONS } from '../config/constants';

/**
 * Character sprite resources - Multiple loading options available
 *
 * Option 1: Aseprite files (.aseprite)
 * Option 2: PNG Sprite Sheets (8-directional, from unified game studio)
 *
 * Required animations:
 * - idle (8 directions: down, down-left, left, up-left, up, up-right, right, down-right)
 * - walk (8 directions)
 * - attack1, attack2, attack3
 * - dash, hurt, death, special
 */

// =============================================================================
// OPTION 1: Aseprite Loader
// =============================================================================

export const ichigoAsepriteResource = new AsepriteResource(
  './assets/sprites/characters/ichigo/ichigo.aseprite'
);

export class AsepriteCharacterLoader {
  private resource: AsepriteResource;
  private loaded = false;

  constructor(resource: AsepriteResource) {
    this.resource = resource;
  }

  getResource(): AsepriteResource {
    return this.resource;
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  markLoaded(): void {
    this.loaded = true;
  }

  buildAnimations() {
    const { Animation, AnimationStrategy } = require('excalibur');

    if (!this.loaded) {
      throw new Error('Resource must be loaded before building animations');
    }

    const buildAnim = (tag: string, loop: boolean, speed: number) => {
      const anim = this.resource.getAnimation(tag);
      if (anim) {
        const cloned = anim.clone();
        cloned.strategy = loop ? AnimationStrategy.Loop : AnimationStrategy.Freeze;
        for (const frame of cloned.frames) {
          frame.duration = speed;
        }
        return cloned;
      }
      const sprite = this.resource.getSpriteSheet()?.getSprite(0, 0);
      if (sprite) {
        return new Animation({
          frames: [{ graphic: sprite, duration: speed }],
          strategy: loop ? AnimationStrategy.Loop : AnimationStrategy.Freeze,
        });
      }
      throw new Error(`Animation tag "${tag}" not found`);
    };

    const buildDirectional = (base: string, loop: boolean, speed: number) => {
      const result: Record<string, ReturnType<typeof buildAnim>> = {};
      for (const dir of ALL_DIRECTIONS) {
        result[dir] = buildAnim(`${base}_${dir}`, loop, speed);
      }
      return result;
    };

    return {
      idle: buildDirectional('idle', true, GAME_CONFIG.ANIMATION_SPEED.IDLE),
      walk: buildDirectional('walk', true, GAME_CONFIG.ANIMATION_SPEED.WALK),
      attack1: buildAnim('attack1', false, GAME_CONFIG.ANIMATION_SPEED.ATTACK),
      attack2: buildAnim('attack2', false, GAME_CONFIG.ANIMATION_SPEED.ATTACK),
      attack3: buildAnim('attack3', false, GAME_CONFIG.ANIMATION_SPEED.ATTACK),
      dash: buildAnim('dash', false, GAME_CONFIG.ANIMATION_SPEED.DASH),
      hurt: buildAnim('hurt', false, GAME_CONFIG.ANIMATION_SPEED.HURT),
      death: buildAnim('death', false, GAME_CONFIG.ANIMATION_SPEED.DEATH),
      special: buildAnim('special', false, GAME_CONFIG.ANIMATION_SPEED.SPECIAL),
    };
  }
}

// =============================================================================
// OPTION 2: PNG Sprite Sheet Loader (8-directional)
// =============================================================================

/**
 * Ichigo sprite sheet configuration — 8-directional format.
 *
 * Directional sheets (idle, walk) have 8 rows:
 *   Row 0: down, Row 1: down-left, Row 2: left, Row 3: up-left,
 *   Row 4: up, Row 5: up-right, Row 6: right, Row 7: down-right
 *
 * Frame size: 32×48 pixels, scale: 4x (192/48)
 */
const speed = GAME_CONFIG.ANIMATION_SPEED;
const scale = 192 / 48;

function buildIchigoDirectionalConfig(
  sheetName: string,
  framesPerDirection: number,
  frameDuration: number,
  columns: number,
): DirectionalAnimationConfig {
  const config = {} as DirectionalAnimationConfig;
  for (let i = 0; i < ALL_DIRECTIONS.length; i++) {
    const dir = ALL_DIRECTIONS[i];
    config[dir] = {
      sheet: sheetName,
      startFrame: i * columns,
      frameCount: framesPerDirection,
      frameDuration,
      loop: true,
      scale,
    };
  }
  return config;
}

export const ichigoMultiSheetConfig: CharacterSpriteConfig = {
  sheets: {
    idle: {
      path: '/assets/sprites/characters/ichigo/idle.png',
      columns: 4,
      rows: 8,
      frameWidth: 32,
      frameHeight: 48,
    },
    walk: {
      path: '/assets/sprites/characters/ichigo/walk.png',
      columns: 6,
      rows: 8,
      frameWidth: 32,
      frameHeight: 48,
    },
    attack: {
      path: '/assets/sprites/characters/ichigo/attack.png',
      columns: 4,
      rows: 3,
      frameWidth: 32,
      frameHeight: 48,
    },
    dash: {
      path: '/assets/sprites/characters/ichigo/dash.png',
      columns: 4,
      rows: 1,
      frameWidth: 32,
      frameHeight: 48,
    },
    hurt: {
      path: '/assets/sprites/characters/ichigo/hurt.png',
      columns: 3,
      rows: 1,
      frameWidth: 32,
      frameHeight: 48,
    },
    death: {
      path: '/assets/sprites/characters/ichigo/death.png',
      columns: 8,
      rows: 1,
      frameWidth: 32,
      frameHeight: 48,
    },
    special: {
      path: '/assets/sprites/characters/ichigo/special.png',
      columns: 10,
      rows: 1,
      frameWidth: 32,
      frameHeight: 48,
    },
    walkLeft: {
      path: '/assets/sprites/characters/ichigo/walk-left.png',
      columns: 3,
      rows: 3,
      frameWidth: 192,
      frameHeight: 192,
    },
  },
  animations: {
    idle: buildIchigoDirectionalConfig('idle', 4, speed.IDLE, 4),
    walk: {
      ...buildIchigoDirectionalConfig('walk', 6, speed.WALK, 6),
      left: { sheet: 'walkLeft', startFrame: 0, frameCount: 8, frameDuration: speed.WALK, loop: true },
    },
    attack1: { sheet: 'attack', startFrame: 0, frameCount: 4, frameDuration: speed.ATTACK, loop: false, scale },
    attack2: { sheet: 'attack', startFrame: 4, frameCount: 4, frameDuration: speed.ATTACK, loop: false, scale },
    attack3: { sheet: 'attack', startFrame: 8, frameCount: 4, frameDuration: speed.ATTACK, loop: false, scale },
    dash:    { sheet: 'dash',   startFrame: 0, frameCount: 4, frameDuration: speed.DASH,   loop: false, scale },
    hurt:    { sheet: 'hurt',   startFrame: 0, frameCount: 3, frameDuration: speed.HURT,   loop: false, scale },
    death:   { sheet: 'death',  startFrame: 0, frameCount: 8, frameDuration: speed.DEATH,  loop: false, scale },
    special: { sheet: 'special', startFrame: 0, frameCount: 10, frameDuration: speed.SPECIAL, loop: false, scale },
  },
};

// =============================================================================
// Pre-configured Loaders
// =============================================================================

// Aseprite loader (for .aseprite files)
export const ichigoAsepriteLoader = new AsepriteCharacterLoader(ichigoAsepriteResource);

// PNG Sprite Sheet loader (for unified game studio output)
export const ichigoSpriteSheetLoader = new SpriteSheetCharacterLoader(ichigoMultiSheetConfig);

/**
 * Create a sprite sheet loader for a character at a given base path.
 * Expects 8-directional sprite sheets.
 */
export function createCharacterSpriteLoader(basePath: string): SpriteSheetCharacterLoader {
  return new SpriteSheetCharacterLoader(
    createSimpleConfig(basePath, GAME_CONFIG.CHARACTER_WIDTH, GAME_CONFIG.CHARACTER_HEIGHT)
  );
}

/**
 * Create a sprite sheet loader by loading sprite-config.json from the given path.
 * Falls back to hardcoded defaults if the JSON file doesn't exist.
 */
export async function createCharacterSpriteLoaderAsync(
  basePath: string
): Promise<SpriteSheetCharacterLoader> {
  return createSpriteLoaderFromConfig(
    basePath,
    GAME_CONFIG.CHARACTER_WIDTH,
    GAME_CONFIG.CHARACTER_HEIGHT
  );
}

// =============================================================================
// Exports
// =============================================================================

export const SpriteResources = {
  IchigoAseprite: ichigoAsepriteResource,
} as const;

export const SpriteLoaders = {
  IchigoAseprite: ichigoAsepriteLoader,
  IchigoSpriteSheet: ichigoSpriteSheetLoader,
} as const;

// Re-export for convenience
export { SpriteSheetCharacterLoader, CharacterSpriteConfig };
