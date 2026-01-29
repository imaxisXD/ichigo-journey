import { Actor, Engine } from 'excalibur';
import { Ability } from '../base/ability';
import { AbilityConfig, AbilityContext, AbilityResult } from '../../types/ability-types';
import { CombatActor } from '../../actors/base/combat-actor';
import { GAME_CONFIG } from '../../config/constants';

/**
 * Flash Step configuration
 * Shunpo - high-speed movement technique used by Shinigami.
 */
export const FLASH_STEP_CONFIG: AbilityConfig = {
  id: 'flash-step',
  name: 'Flash Step',
  description: 'Instantly dash in the facing direction with brief invulnerability.',
  type: 'utility',
  targeting: 'direction',

  // Resource costs
  cooldown: GAME_CONFIG.DASH_COOLDOWN,
  spiritualPressureCost: 5,

  // No damage effects
  effects: [],
  range: GAME_CONFIG.DASH_SPEED * (GAME_CONFIG.DASH_DURATION / 1000), // Distance covered
  hitWidth: 0,
  hitHeight: 0,

  visuals: {
    userAnimation: 'dash',
    color: '#f0ad4e',
  },
};

/**
 * Flash Step ability
 * Enhanced dash with invulnerability frames.
 */
export class FlashStep extends Ability {
  constructor() {
    super(FLASH_STEP_CONFIG);
  }

  execute(owner: Actor, engine: Engine, context: AbilityContext): AbilityResult {
    if (!(owner instanceof CombatActor)) {
      return { success: false, failureReason: 'invalid-target' };
    }

    // Attempt to perform dash
    const dashSuccess = owner.performDash();

    if (!dashSuccess) {
      return { success: false, failureReason: 'blocked' };
    }

    // Grant invulnerability during dash
    const health = owner.getHealth();
    if (health) {
      health.makeInvulnerable(GAME_CONFIG.DASH_DURATION);
    }

    // Emit used event
    this.emitUsedEvent(context);

    return { success: true };
  }
}

/**
 * Create a FlashStep ability instance
 */
export function createFlashStep(): FlashStep {
  return new FlashStep();
}
