import {
  Animation,
  AnimationStrategy,
  ImageSource,
  SpriteSheet,
  vec,
} from 'excalibur';
import { CharacterAnimations, DirectionalAnimations } from '../../types/animation-types';
import { GAME_CONFIG, Direction, ALL_DIRECTIONS } from '../../config/constants';

/**
 * Configuration for a single sprite sheet file
 */
export interface SpriteSheetConfig {
  /** Path to the PNG file */
  path: string;
  /** Number of columns in the grid */
  columns: number;
  /** Number of rows in the grid */
  rows: number;
  /** Width of each frame in pixels */
  frameWidth: number;
  /** Height of each frame in pixels */
  frameHeight: number;
}

/**
 * Configuration for an animation within a sprite sheet
 */
export interface AnimationConfig {
  /** Which sprite sheet to use (key from sheets map) */
  sheet: string;
  /** Starting frame index (0-based, left-to-right, top-to-bottom) */
  startFrame: number;
  /** Number of frames in this animation */
  frameCount: number;
  /** Frame duration in milliseconds */
  frameDuration: number;
  /** Whether the animation loops */
  loop: boolean;
  /** Optional uniform scale factor (e.g., 0.25 to shrink to 25% size) */
  scale?: number;
}

/**
 * 8-directional animation config (one entry per direction)
 */
export type DirectionalAnimationConfig = Record<Direction, AnimationConfig>;

/**
 * Complete character sprite configuration (8-directional)
 */
export interface CharacterSpriteConfig {
  /** Map of sprite sheet names to their configurations */
  sheets: Record<string, SpriteSheetConfig>;

  /** Animation definitions */
  animations: {
    // Directional animations (8 directions each)
    idle: DirectionalAnimationConfig;
    walk: DirectionalAnimationConfig;
    // Non-directional animations
    attack1: AnimationConfig;
    attack2: AnimationConfig;
    attack3: AnimationConfig;
    dash: AnimationConfig;
    hurt: AnimationConfig;
    death: AnimationConfig;
    special: AnimationConfig;
  };
}

/**
 * Loads character animations from PNG sprite sheets.
 * Compatible with the unified game studio and other sprite sheet tools.
 */
export class SpriteSheetCharacterLoader {
  private config: CharacterSpriteConfig;
  private imageSources: Map<string, ImageSource> = new Map();
  private spriteSheets: Map<string, SpriteSheet> = new Map();
  private loaded = false;

  constructor(config: CharacterSpriteConfig) {
    this.config = config;

    // Create ImageSource for each sheet
    for (const [name, sheetConfig] of Object.entries(config.sheets)) {
      this.imageSources.set(name, new ImageSource(sheetConfig.path));
    }
  }

  /**
   * Get all image sources for loading
   */
  getResources(): ImageSource[] {
    return Array.from(this.imageSources.values());
  }

  /**
   * Check if all resources are loaded
   */
  isLoaded(): boolean {
    return this.loaded;
  }

  /**
   * Mark as loaded (for compatibility with sync loaders like placeholders)
   */
  markLoaded(): void {
    this.loaded = true;
  }

  /**
   * Load all sprite sheets
   */
  async load(): Promise<void> {
    console.log('[SpriteSheetLoader] Starting to load sprite sheets...');

    // Load all images
    await Promise.all(
      Array.from(this.imageSources.values()).map(img => img.load())
    );

    console.log('[SpriteSheetLoader] All images loaded, creating sprite sheets...');

    // Create sprite sheets from loaded images
    for (const [name, sheetConfig] of Object.entries(this.config.sheets)) {
      const imageSource = this.imageSources.get(name)!;

      console.log(`[SpriteSheetLoader] Creating sheet "${name}":`, {
        path: sheetConfig.path,
        columns: sheetConfig.columns,
        rows: sheetConfig.rows,
        frameWidth: sheetConfig.frameWidth,
        frameHeight: sheetConfig.frameHeight,
        imageWidth: imageSource.width,
        imageHeight: imageSource.height,
      });

      const spriteSheet = SpriteSheet.fromImageSource({
        image: imageSource,
        grid: {
          columns: sheetConfig.columns,
          rows: sheetConfig.rows,
          spriteWidth: sheetConfig.frameWidth,
          spriteHeight: sheetConfig.frameHeight,
        },
      });

      this.spriteSheets.set(name, spriteSheet);
    }

    this.loaded = true;
    console.log('[SpriteSheetLoader] All sprite sheets created successfully');
  }

  /**
   * Build animations from the loaded sprite sheets
   */
  buildAnimations(): CharacterAnimations {
    if (!this.loaded) {
      throw new Error('SpriteSheetCharacterLoader: Must call load() before buildAnimations()');
    }

    const anims = this.config.animations;

    return {
      idle: this.buildDirectionalAnimations(anims.idle),
      walk: this.buildDirectionalAnimations(anims.walk),
      attack1: this.buildAnimation(anims.attack1),
      attack2: this.buildAnimation(anims.attack2),
      attack3: this.buildAnimation(anims.attack3),
      dash: this.buildAnimation(anims.dash),
      hurt: this.buildAnimation(anims.hurt),
      death: this.buildAnimation(anims.death),
      special: this.buildAnimation(anims.special),
    };
  }

  /**
   * Build 8-directional animation set
   */
  private buildDirectionalAnimations(config: DirectionalAnimationConfig): DirectionalAnimations {
    const partial = config as Partial<DirectionalAnimationConfig>;
    const fallback =
      partial.down ??
      partial.up ??
      partial.left ??
      partial.right ??
      (Object.values(partial)[0] as AnimationConfig | undefined);

    if (!fallback) {
      throw new Error('SpriteSheetCharacterLoader: Missing directional animation config');
    }

    const resolveConfig = (dir: Direction): AnimationConfig => {
      const fallbackDir = DIRECTION_FALLBACK[dir];
      return (partial[dir] ?? partial[fallbackDir] ?? fallback) as AnimationConfig;
    };

    return {
      up: this.buildAnimation(resolveConfig('up')),
      'up-right': this.buildAnimation(resolveConfig('up-right')),
      right: this.buildAnimation(resolveConfig('right')),
      'down-right': this.buildAnimation(resolveConfig('down-right')),
      down: this.buildAnimation(resolveConfig('down')),
      'down-left': this.buildAnimation(resolveConfig('down-left')),
      left: this.buildAnimation(resolveConfig('left')),
      'up-left': this.buildAnimation(resolveConfig('up-left')),
    };
  }

  /**
   * Build a single animation from config
   */
  private buildAnimation(config: AnimationConfig): Animation {
    const spriteSheet = this.spriteSheets.get(config.sheet);
    if (!spriteSheet) {
      throw new Error(`SpriteSheetCharacterLoader: Unknown sheet "${config.sheet}"`);
    }

    // Build array of frame indices (startFrame is already a linear index)
    // Linear index goes left-to-right, top-to-bottom: 0,1,2,3 = row 0; 4,5,6,7 = row 1; etc.
    const frameIndices: number[] = [];
    for (let i = 0; i < config.frameCount; i++) {
      frameIndices.push(config.startFrame + i);
    }

    // Use Excalibur's built-in Animation.fromSpriteSheet
    const animation = Animation.fromSpriteSheet(
      spriteSheet,
      frameIndices,
      config.frameDuration,
      config.loop ? AnimationStrategy.Loop : AnimationStrategy.Freeze
    );

    const sheetConfig = this.config.sheets[config.sheet];
    const defaultScale =
      config.scale ??
      (sheetConfig ? GAME_CONFIG.CHARACTER_HEIGHT / sheetConfig.frameHeight : 1);

    // Apply uniform scale if specified or derived from sheet size
    if (defaultScale && defaultScale !== 1) {
      animation.scale = vec(defaultScale, defaultScale);
    }

    return animation;
  }
}

/**
 * Direction row order for 8-direction sprite sheets.
 * Row 0: down, Row 1: down-left, Row 2: left, Row 3: up-left,
 * Row 4: up, Row 5: up-right, Row 6: right, Row 7: down-right
 */
const DIRECTION_ROW_ORDER: Direction[] = ALL_DIRECTIONS;

/**
 * Fallback mapping when only 4-direction sprites are available.
 * Diagonals fall back to the nearest horizontal direction.
 */
const DIRECTION_FALLBACK: Record<Direction, Direction> = {
  up: 'up',
  down: 'down',
  left: 'left',
  right: 'right',
  'up-left': 'left',
  'down-left': 'left',
  'up-right': 'right',
  'down-right': 'right',
};

/**
 * Helper to build a directional animation config from an 8-row sprite sheet.
 */
function buildDirectionalConfig(
  sheetName: string,
  framesPerDirection: number,
  frameDuration: number,
  columns: number,
): DirectionalAnimationConfig {
  const config = {} as DirectionalAnimationConfig;
  for (let i = 0; i < DIRECTION_ROW_ORDER.length; i++) {
    const dir = DIRECTION_ROW_ORDER[i];
    config[dir] = {
      sheet: sheetName,
      startFrame: i * columns,
      frameCount: framesPerDirection,
      frameDuration,
      loop: true,
    };
  }
  return config;
}

/**
 * Create a standard 8-direction config for game studio output.
 *
 * Expected folder structure:
 *   {basePath}/idle.png      (N cols × 8 rows)
 *   {basePath}/walk.png      (N cols × 8 rows)
 *   {basePath}/attack.png    (N cols × 3 rows)
 *   {basePath}/dash.png      (N cols × 1 row)
 *   {basePath}/hurt.png      (N cols × 1 row)
 *   {basePath}/death.png     (N cols × 1 row)
 *   {basePath}/special.png   (N cols × 1 row)
 */
export function createSimpleConfig(
  basePath: string,
  frameWidth: number = GAME_CONFIG.CHARACTER_WIDTH,
  frameHeight: number = GAME_CONFIG.CHARACTER_HEIGHT
): CharacterSpriteConfig {
  const speed = GAME_CONFIG.ANIMATION_SPEED;

  const idleCols = 4;
  const walkCols = 6;

  return {
    sheets: {
      idle: {
        path: `${basePath}/idle.png`,
        columns: idleCols,
        rows: 8,
        frameWidth,
        frameHeight,
      },
      walk: {
        path: `${basePath}/walk.png`,
        columns: walkCols,
        rows: 8,
        frameWidth,
        frameHeight,
      },
      attack: {
        path: `${basePath}/attack.png`,
        columns: 4,
        rows: 3,
        frameWidth,
        frameHeight,
      },
      dash: {
        path: `${basePath}/dash.png`,
        columns: 4,
        rows: 1,
        frameWidth,
        frameHeight,
      },
      hurt: {
        path: `${basePath}/hurt.png`,
        columns: 3,
        rows: 1,
        frameWidth,
        frameHeight,
      },
      death: {
        path: `${basePath}/death.png`,
        columns: 8,
        rows: 1,
        frameWidth,
        frameHeight,
      },
      special: {
        path: `${basePath}/special.png`,
        columns: 10,
        rows: 1,
        frameWidth,
        frameHeight,
      },
    },
    animations: {
      idle: buildDirectionalConfig('idle', idleCols, speed.IDLE, idleCols),
      walk: buildDirectionalConfig('walk', walkCols, speed.WALK, walkCols),
      attack1: { sheet: 'attack', startFrame: 0, frameCount: 4, frameDuration: speed.ATTACK, loop: false },
      attack2: { sheet: 'attack', startFrame: 4, frameCount: 4, frameDuration: speed.ATTACK, loop: false },
      attack3: { sheet: 'attack', startFrame: 8, frameCount: 4, frameDuration: speed.ATTACK, loop: false },
      dash:    { sheet: 'dash',   startFrame: 0, frameCount: 4, frameDuration: speed.DASH,   loop: false },
      hurt:    { sheet: 'hurt',   startFrame: 0, frameCount: 3, frameDuration: speed.HURT,   loop: false },
      death:   { sheet: 'death',  startFrame: 0, frameCount: 8, frameDuration: speed.DEATH,  loop: false },
      special: { sheet: 'special', startFrame: 0, frameCount: 10, frameDuration: speed.SPECIAL, loop: false },
    },
  };
}

/**
 * Load sprite configuration from a JSON file.
 * Returns null if the file doesn't exist or is invalid.
 */
export async function loadSpriteConfig(basePath: string): Promise<CharacterSpriteConfig | null> {
  try {
    const configUrl = `${basePath}/sprite-config.json`;
    const response = await fetch(configUrl);

    if (!response.ok) {
      console.warn(`[SpriteConfig] Could not load ${configUrl}: ${response.status}`);
      return null;
    }

    const json = await response.json();

    if (!json.sheets || !json.animations) {
      console.warn(`[SpriteConfig] Invalid config format at ${configUrl}`);
      return null;
    }

    return json as CharacterSpriteConfig;
  } catch (error) {
    console.warn(`[SpriteConfig] Error loading config from ${basePath}:`, error);
    return null;
  }
}

function resolveSheetPath(pathValue: string, basePath: string): string {
  const trimmedBase = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;

  if (/^(https?:)?\/\//.test(pathValue)) {
    return pathValue;
  }
  if (pathValue.startsWith('/')) {
    return pathValue;
  }
  if (pathValue.startsWith('./')) {
    return `${trimmedBase}/${pathValue.slice(2)}`;
  }
  return `${trimmedBase}/${pathValue}`;
}

function normalizeSpriteConfigPaths(
  config: CharacterSpriteConfig,
  basePath: string
): CharacterSpriteConfig {
  const sheets = Object.fromEntries(
    Object.entries(config.sheets).map(([key, sheet]) => [
      key,
      { ...sheet, path: resolveSheetPath(sheet.path, basePath) },
    ])
  );

  return {
    ...config,
    sheets,
  };
}

/**
 * Create a SpriteSheetCharacterLoader by loading sprite-config.json from the given path.
 * Falls back to createSimpleConfig() if the JSON file doesn't exist or is invalid.
 */
export async function createSpriteLoaderFromConfig(
  basePath: string,
  frameWidth: number = GAME_CONFIG.CHARACTER_WIDTH,
  frameHeight: number = GAME_CONFIG.CHARACTER_HEIGHT
): Promise<SpriteSheetCharacterLoader> {
  const jsonConfig = await loadSpriteConfig(basePath);

  if (jsonConfig) {
    console.log(`[SpriteLoader] Loaded config from ${basePath}/sprite-config.json`);
    return new SpriteSheetCharacterLoader(
      normalizeSpriteConfigPaths(jsonConfig, basePath)
    );
  }

  console.log(`[SpriteLoader] Using default config for ${basePath}`);
  return new SpriteSheetCharacterLoader(
    createSimpleConfig(basePath, frameWidth, frameHeight)
  );
}
