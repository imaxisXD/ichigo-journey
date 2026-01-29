/**
 * Character configuration registry.
 * All character configs are registered here for the factory system.
 */

import { CharacterConfig } from '../../types/character-types';
import { ICHIGO_CONFIG } from './ichigo.config';
import { HOLLOW_CONFIG, MENOS_CONFIG } from './hollow.config';

/**
 * Registry of all character configurations.
 * Add new characters here to make them available to the factory.
 */
export const CHARACTER_CONFIGS: Record<string, CharacterConfig> = {
  // Player characters
  ichigo: ICHIGO_CONFIG,

  // Enemies
  hollow: HOLLOW_CONFIG,
  'menos-grande': MENOS_CONFIG,
};

/**
 * Get a character config by ID
 */
export function getCharacterConfig(id: string): CharacterConfig | undefined {
  return CHARACTER_CONFIGS[id];
}

/**
 * Get all character IDs
 */
export function getAllCharacterIds(): string[] {
  return Object.keys(CHARACTER_CONFIGS);
}

/**
 * Get character IDs by type
 */
export function getCharacterIdsByType(type: CharacterConfig['type']): string[] {
  return Object.entries(CHARACTER_CONFIGS)
    .filter(([, config]) => config.type === type)
    .map(([id]) => id);
}

/**
 * Get character IDs by faction
 */
export function getCharacterIdsByFaction(faction: CharacterConfig['faction']): string[] {
  return Object.entries(CHARACTER_CONFIGS)
    .filter(([, config]) => config.faction === faction)
    .map(([id]) => id);
}

// Re-export individual configs for direct imports
export { ICHIGO_CONFIG } from './ichigo.config';
export { HOLLOW_CONFIG, MENOS_CONFIG } from './hollow.config';
