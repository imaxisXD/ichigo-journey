/**
 * Ability configuration registry.
 * All ability configs are registered here for lookup.
 */

import { AbilityConfig } from '../../types/ability-types';
import { Ability } from '../../abilities/base/ability';
import { BASIC_SLASH_CONFIG, createBasicSlash } from '../../abilities/implementations/basic-slash';
import { GETSUGA_TENSHO_CONFIG, createGetsugaTensho } from '../../abilities/implementations/getsuga-tensho';
import { FLASH_STEP_CONFIG, createFlashStep } from '../../abilities/implementations/flash-step';

/**
 * Registry of all ability configurations
 */
export const ABILITY_CONFIGS: Record<string, AbilityConfig> = {
  'basic-slash': BASIC_SLASH_CONFIG,
  'getsuga-tensho': GETSUGA_TENSHO_CONFIG,
  'flash-step': FLASH_STEP_CONFIG,
};

/**
 * Factory functions for creating ability instances
 */
const ABILITY_FACTORIES: Record<string, () => Ability> = {
  'basic-slash': createBasicSlash,
  'getsuga-tensho': createGetsugaTensho,
  'flash-step': createFlashStep,
};

/**
 * Get an ability config by ID
 */
export function getAbilityConfig(id: string): AbilityConfig | undefined {
  return ABILITY_CONFIGS[id];
}

/**
 * Create an ability instance by ID
 */
export function createAbility(id: string): Ability | null {
  const factory = ABILITY_FACTORIES[id];
  if (!factory) {
    console.warn(`[AbilityRegistry] Unknown ability ID: ${id}`);
    return null;
  }
  return factory();
}

/**
 * Get all ability IDs
 */
export function getAllAbilityIds(): string[] {
  return Object.keys(ABILITY_CONFIGS);
}

/**
 * Get ability IDs by type
 */
export function getAbilityIdsByType(type: AbilityConfig['type']): string[] {
  return Object.entries(ABILITY_CONFIGS)
    .filter(([, config]) => config.type === type)
    .map(([id]) => id);
}

/**
 * Register a new ability (for dynamic/mod support)
 */
export function registerAbility(config: AbilityConfig, factory: () => Ability): void {
  ABILITY_CONFIGS[config.id] = config;
  ABILITY_FACTORIES[config.id] = factory;
}

// Re-export configs
export { BASIC_SLASH_CONFIG } from '../../abilities/implementations/basic-slash';
export { GETSUGA_TENSHO_CONFIG } from '../../abilities/implementations/getsuga-tensho';
export { FLASH_STEP_CONFIG } from '../../abilities/implementations/flash-step';
