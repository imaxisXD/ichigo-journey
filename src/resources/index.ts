import { Loader } from 'excalibur';
import { SpriteResources, SpriteLoaders } from './sprites';
import { LevelResources } from './tilesets';

/**
 * Main resource loader for the game.
 * Combines all sprite, tileset, and audio resources.
 */

// Re-export for convenience
export { SpriteLoaders } from './sprites';
export { LevelResources, processLdtkEntities } from './tilesets';

// All resources combined
export const Resources = {
  ...SpriteResources,
  ...LevelResources,
} as const;

// Build the loader with all resources
export const loader = new Loader();

for (const resource of Object.values(Resources)) {
  loader.addResource(resource);
}

// Mark sprite loaders as loaded after loader completes
loader.on('afterload', () => {
  for (const spriteLoader of Object.values(SpriteLoaders)) {
    spriteLoader.markLoaded();
  }
});
