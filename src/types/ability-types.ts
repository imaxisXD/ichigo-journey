import { Direction } from '../config/constants';

/**
 * Ability type classifications
 */
export type AbilityType = 'melee' | 'projectile' | 'buff' | 'area' | 'utility';

/**
 * Targeting modes for abilities
 */
export type TargetingMode =
  | 'self'
  | 'direction'
  | 'target'
  | 'area'
  | 'all-enemies';

/**
 * Effect types that can be applied by abilities
 */
export type EffectType =
  | 'damage'
  | 'heal'
  | 'stun'
  | 'knockback'
  | 'slow'
  | 'buff-attack'
  | 'buff-defense'
  | 'buff-speed';

/**
 * Definition of an effect applied by an ability
 */
export interface AbilityEffect {
  /** Type of effect */
  type: EffectType;
  /** Base value (damage amount, heal amount, etc.) */
  value: number;
  /** Scaling with attack stat (0-1) */
  attackScaling: number;
  /** Duration in milliseconds (for buffs/debuffs, 0 = instant) */
  duration: number;
}

/**
 * Visual/audio configuration for an ability
 */
export interface AbilityVisuals {
  /** Animation state to play on the user */
  userAnimation?: string;
  /** Sprite/animation for projectile (if applicable) */
  projectileSprite?: string;
  /** Impact effect sprite */
  impactEffect?: string;
  /** Sound effect on use */
  useSound?: string;
  /** Sound effect on hit */
  hitSound?: string;
  /** Color tint for placeholder visuals */
  color?: string;
}

/**
 * Complete ability configuration.
 * Data-driven approach for easy ability creation.
 */
export interface AbilityConfig {
  /** Unique ability identifier */
  id: string;
  /** Display name */
  name: string;
  /** Description for UI */
  description: string;
  /** Ability classification */
  type: AbilityType;
  /** How this ability targets */
  targeting: TargetingMode;

  // Resource costs
  /** Spiritual pressure cost */
  spiritualPressureCost: number;
  /** Cooldown in milliseconds */
  cooldown: number;

  // Combat properties
  /** Effects applied on hit */
  effects: AbilityEffect[];
  /** Range in pixels (for projectiles/area) */
  range: number;
  /** Hit area width (for melee/area) */
  hitWidth: number;
  /** Hit area height */
  hitHeight: number;

  // Projectile specific
  /** Projectile speed in pixels per second */
  projectileSpeed?: number;
  /** Can projectile pierce through enemies */
  piercing?: boolean;

  // Combo specific
  /** Is this part of a combo chain */
  isComboAbility?: boolean;
  /** Next ability in combo chain */
  nextComboAbility?: string;
  /** Window to continue combo (ms) */
  comboWindow?: number;

  // Visuals
  visuals: AbilityVisuals;
}

/**
 * Runtime state for an ability instance
 */
export interface AbilityState {
  /** Ability ID */
  id: string;
  /** Cooldown remaining in milliseconds */
  cooldownRemaining: number;
  /** Is the ability currently active/executing */
  isActive: boolean;
  /** Current combo step (for combo abilities) */
  comboStep: number;
  /** Time of last use */
  lastUsedAt: number;
}

/**
 * Context passed to ability execution
 */
export interface AbilityContext {
  /** ID of the user */
  userId: string;
  /** User's current position */
  userX: number;
  userY: number;
  /** Direction the user is facing */
  direction: Direction;
  /** User's attack stat (for damage scaling) */
  attackStat: number;
  /** Target ID (if targeted ability) */
  targetId?: string;
  /** Target position (if targeted ability) */
  targetX?: number;
  targetY?: number;
}

/**
 * Result of ability execution
 */
export interface AbilityResult {
  /** Was the ability successfully used */
  success: boolean;
  /** Reason for failure (if any) */
  failureReason?: 'on-cooldown' | 'insufficient-sp' | 'invalid-target' | 'blocked';
  /** Damage dealt (if applicable) */
  damageDealt?: number;
  /** Entities hit */
  targetsHit?: string[];
}

/**
 * Input key binding for an ability
 */
export interface AbilityBinding {
  /** Ability ID */
  abilityId: string;
  /** Key codes that trigger this ability */
  keys: string[];
  /** Slot number for UI display */
  slot: number;
}

/**
 * Default cooldowns for different ability types
 */
export const DEFAULT_COOLDOWNS: Record<AbilityType, number> = {
  melee: 0, // No cooldown for basic melee
  projectile: 2000,
  buff: 10000,
  area: 5000,
  utility: 500,
};
