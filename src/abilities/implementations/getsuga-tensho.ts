import { AbilityConfig } from '../../types/ability-types';
import { ProjectileAbility } from '../base/projectile-ability';
import { createDamageEffect } from '../effects/damage-effect';

/**
 * Getsuga Tensho configuration
 * Ichigo's signature ranged attack - a crescent-shaped energy wave.
 */
export const GETSUGA_TENSHO_CONFIG: AbilityConfig = {
  id: 'getsuga-tensho',
  name: 'Getsuga Tensho',
  description: 'Fires a powerful crescent-shaped energy wave that cuts through enemies.',
  type: 'projectile',
  targeting: 'direction',

  // Resource costs
  cooldown: 2000, // 2 second cooldown
  spiritualPressureCost: 25,

  // Combat properties
  effects: [createDamageEffect(35, 0.8)], // 35 base + 80% attack scaling
  range: 1600, // Travel distance
  hitWidth: 192,
  hitHeight: 96,

  // Projectile specific
  projectileSpeed: 1800,
  piercing: false, // Stops on first hit

  visuals: {
    userAnimation: 'special',
    projectileSprite: 'getsuga', // Future: actual sprite
    impactEffect: 'getsuga-impact',
    color: '#00bcd4', // Cyan energy color
  },
};

/**
 * Getsuga Tensho ability instance
 */
export class GetsugaTensho extends ProjectileAbility {
  constructor() {
    super(GETSUGA_TENSHO_CONFIG);
  }
}

/**
 * Create a GetsugaTensho ability instance
 */
export function createGetsugaTensho(): GetsugaTensho {
  return new GetsugaTensho();
}
