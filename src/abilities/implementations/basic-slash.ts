import { AbilityConfig } from '../../types/ability-types';
import { MeleeAbility } from '../base/melee-ability';
import { createDamageEffect } from '../effects/damage-effect';

/**
 * Basic Slash configuration
 * A simple 3-hit melee combo attack.
 */
export const BASIC_SLASH_CONFIG: AbilityConfig = {
  id: 'basic-slash',
  name: 'Slash',
  description: 'A quick sword slash. Chain up to 3 hits for a combo.',
  type: 'melee',
  targeting: 'direction',

  // No cooldown for basic attacks (combo window handles timing)
  cooldown: 0,
  spiritualPressureCost: 0,

  // Combat properties
  effects: [createDamageEffect(10, 0.5)], // 10 base + 50% attack scaling
  range: 160,
  hitWidth: 192,
  hitHeight: 128,

  // Combo properties
  isComboAbility: true,
  nextComboAbility: 'basic-slash', // Loops to self for combo chain
  comboWindow: 500,

  visuals: {
    userAnimation: 'attack1', // Animation controller handles combo steps
    color: '#d9534f',
  },
};

/**
 * Basic Slash ability instance
 */
export class BasicSlash extends MeleeAbility {
  constructor() {
    super(BASIC_SLASH_CONFIG);
  }
}

/**
 * Create a BasicSlash ability instance
 */
export function createBasicSlash(): BasicSlash {
  return new BasicSlash();
}
