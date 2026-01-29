import { CombatActor } from '../base/combat-actor';
import { CharacterConfig, SpawnConfig } from '../../types/character-types';
import { getCharacterConfig } from '../../config/characters';
import { PlaceholderCharacterLoader } from '../../resources/placeholder-sprites';
import { CharacterSpriteLoader } from '../player/ichigo';
import {
  SpriteSheetCharacterLoader,
  createSimpleConfig,
  createSpriteLoaderFromConfig,
} from '../../systems/animation/spritesheet-loader';
import { GAME_CONFIG } from '../../config/constants';

/**
 * Factory for creating character actors from configuration.
 * This is the recommended way to create characters in the game.
 *
 * @example
 * // Create player
 * const player = CharacterFactory.createCharacter('ichigo', { x: 0, y: 0 });
 * scene.add(player);
 *
 * // Create enemy
 * const hollow = CharacterFactory.createCharacter('hollow', { x: 100, y: 100 });
 * scene.add(hollow);
 */
export class CharacterFactory {
  private static spriteLoaders: Map<string, CharacterSpriteLoader> = new Map();

  /**
   * Create a character from a registered config ID
   * @param characterId The character config ID (e.g., 'ichigo', 'hollow')
   * @param spawn Spawn position and options
   * @returns The created CombatActor, or null if config not found
   */
  static createCharacter(
    characterId: string,
    spawn?: SpawnConfig
  ): CombatActor | null {
    const config = getCharacterConfig(characterId);
    if (!config) {
      console.error(`[CharacterFactory] Unknown character ID: ${characterId}`);
      return null;
    }

    return this.createFromConfig(config, spawn);
  }

  /**
   * Create a character from a config object directly
   * @param config The character configuration
   * @param spawn Spawn position and options
   * @returns The created CombatActor
   */
  static createFromConfig(
    config: CharacterConfig,
    spawn?: SpawnConfig
  ): CombatActor {
    // Create actor with merged stats if spawn has overrides
    const effectiveConfig: CharacterConfig = spawn?.statOverrides
      ? {
          ...config,
          stats: { ...config.stats, ...spawn.statOverrides },
        }
      : config;

    const actor = new CombatActor(effectiveConfig, spawn);

    // Get or create sprite loader for this character
    const spriteLoader = this.getSpriteLoader(config);
    if (spriteLoader.isLoaded()) {
      const animations = spriteLoader.buildAnimations();
      actor['initializeAnimations'](animations);
    }

    return actor;
  }

  /**
   * Get or create a sprite loader for a character config
   */
  private static getSpriteLoader(config: CharacterConfig): CharacterSpriteLoader {
    const key = `${config.id}_${config.spriteConfig.type}`;

    if (this.spriteLoaders.has(key)) {
      return this.spriteLoaders.get(key)!;
    }

    let loader: CharacterSpriteLoader;

    switch (config.spriteConfig.type) {
      case 'placeholder':
        loader = new PlaceholderCharacterLoader({
          width: config.spriteConfig.width,
          height: config.spriteConfig.height,
        });
        (loader as PlaceholderCharacterLoader).markLoaded();
        break;

      case 'spritesheet':
        if (config.spriteConfig.path) {
          const spriteConfig = createSimpleConfig(
            config.spriteConfig.path,
            config.spriteConfig.width ?? GAME_CONFIG.CHARACTER_WIDTH,
            config.spriteConfig.height ?? GAME_CONFIG.CHARACTER_HEIGHT
          );
          loader = new SpriteSheetCharacterLoader(spriteConfig);
          // Note: Caller must call loader.load() before using animations
        } else {
          console.warn(`[CharacterFactory] No path specified for spritesheet: ${config.id}`);
          loader = new PlaceholderCharacterLoader();
          (loader as PlaceholderCharacterLoader).markLoaded();
        }
        break;

      case 'aseprite':
        // TODO: Implement AsepriteCharacterLoader integration
        console.warn(`[CharacterFactory] Aseprite loading not yet implemented for ${config.id}`);
        loader = new PlaceholderCharacterLoader();
        (loader as PlaceholderCharacterLoader).markLoaded();
        break;

      default:
        loader = new PlaceholderCharacterLoader();
        (loader as PlaceholderCharacterLoader).markLoaded();
    }

    this.spriteLoaders.set(key, loader);
    return loader;
  }

  /**
   * Get or create a sprite loader for a character config (async version).
   * This version loads sprite-config.json for spritesheet characters.
   */
  private static async getSpriteLoaderAsync(config: CharacterConfig): Promise<CharacterSpriteLoader> {
    const key = `${config.id}_${config.spriteConfig.type}`;

    if (this.spriteLoaders.has(key)) {
      return this.spriteLoaders.get(key)!;
    }

    let loader: CharacterSpriteLoader;

    switch (config.spriteConfig.type) {
      case 'placeholder':
        loader = new PlaceholderCharacterLoader({
          width: config.spriteConfig.width,
          height: config.spriteConfig.height,
        });
        (loader as PlaceholderCharacterLoader).markLoaded();
        break;

      case 'spritesheet':
        if (config.spriteConfig.path) {
          // Use async loader that reads sprite-config.json with fallback
          loader = await createSpriteLoaderFromConfig(
            config.spriteConfig.path,
            config.spriteConfig.width ?? GAME_CONFIG.CHARACTER_WIDTH,
            config.spriteConfig.height ?? GAME_CONFIG.CHARACTER_HEIGHT
          );
        } else {
          console.warn(`[CharacterFactory] No path specified for spritesheet: ${config.id}`);
          loader = new PlaceholderCharacterLoader();
          (loader as PlaceholderCharacterLoader).markLoaded();
        }
        break;

      case 'aseprite':
        // TODO: Implement AsepriteCharacterLoader integration
        console.warn(`[CharacterFactory] Aseprite loading not yet implemented for ${config.id}`);
        loader = new PlaceholderCharacterLoader();
        (loader as PlaceholderCharacterLoader).markLoaded();
        break;

      default:
        loader = new PlaceholderCharacterLoader();
        (loader as PlaceholderCharacterLoader).markLoaded();
    }

    this.spriteLoaders.set(key, loader);
    return loader;
  }

  /**
   * Preload sprites for a character (for loading screens)
   */
  static async preloadCharacter(characterId: string): Promise<void> {
    const config = getCharacterConfig(characterId);
    if (!config) {
      throw new Error(`Unknown character ID: ${characterId}`);
    }

    // Use async loader for spritesheet characters to load sprite-config.json
    const loader = config.spriteConfig.type === 'spritesheet'
      ? await this.getSpriteLoaderAsync(config)
      : this.getSpriteLoader(config);

    // Load spritesheet resources if needed
    if (loader instanceof SpriteSheetCharacterLoader && !loader.isLoaded()) {
      console.log(`[CharacterFactory] Loading sprites for ${characterId}...`);
      await loader.load();
      console.log(`[CharacterFactory] Sprites loaded for ${characterId}`);
    }
  }

  /**
   * Preload all registered characters
   */
  static preloadAll(): Promise<void[]> {
    const { getAllCharacterIds } = require('../../config/characters');
    const ids: string[] = getAllCharacterIds();
    return Promise.all(ids.map((id) => this.preloadCharacter(id)));
  }

  /**
   * Clear cached sprite loaders
   */
  static clearCache(): void {
    this.spriteLoaders.clear();
  }
}
