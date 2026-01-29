import { Actor, Engine } from 'excalibur';
import { AbilityConfig, AbilityContext, AbilityResult } from '../../types/ability-types';
import { eventBus } from '../../core/events/event-bus';

/**
 * Abstract base class for all abilities.
 * Extend this to create specific ability implementations.
 *
 * @example
 * class GetsugaTensho extends Ability {
 *   execute(owner: Actor, engine: Engine, context: AbilityContext): AbilityResult {
 *     // Spawn projectile, deal damage, etc.
 *     return { success: true };
 *   }
 * }
 */
export abstract class Ability {
  protected config: AbilityConfig;

  constructor(config: AbilityConfig) {
    this.config = config;
  }

  /**
   * Get the ability configuration
   */
  getConfig(): Readonly<AbilityConfig> {
    return this.config;
  }

  /**
   * Get the ability ID
   */
  get id(): string {
    return this.config.id;
  }

  /**
   * Get the ability name
   */
  get name(): string {
    return this.config.name;
  }

  /**
   * Get the cooldown duration
   */
  get cooldown(): number {
    return this.config.cooldown;
  }

  /**
   * Get the spiritual pressure cost
   */
  get spCost(): number {
    return this.config.spiritualPressureCost;
  }

  /**
   * Check if the ability can be used with the given context
   * Override in subclasses for custom validation
   */
  canUse(context: AbilityContext): { canUse: boolean; reason?: string } {
    // Base validation is handled by the ability component
    // Subclasses can add additional checks
    return { canUse: true };
  }

  /**
   * Execute the ability.
   * This is the main method to implement in subclasses.
   *
   * @param owner The actor using the ability
   * @param engine The game engine
   * @param context Execution context (position, direction, target, etc.)
   * @returns Result of the ability execution
   */
  abstract execute(
    owner: Actor,
    engine: Engine,
    context: AbilityContext
  ): AbilityResult;

  /**
   * Called when the ability animation/effect completes.
   * Override for cleanup logic.
   */
  onComplete(owner: Actor): void {
    // Default: no-op
  }

  /**
   * Calculate damage with attack scaling
   */
  protected calculateDamage(baseValue: number, attackScaling: number, attackStat: number): number {
    return Math.floor(baseValue + attackStat * attackScaling);
  }

  /**
   * Emit ability used event
   */
  protected emitUsedEvent(context: AbilityContext): void {
    eventBus.emit('ability:used', {
      abilityId: this.id,
      userId: context.userId,
      direction: context.direction,
    });
  }

  /**
   * Emit combat hit event
   */
  protected emitHitEvent(
    context: AbilityContext,
    targetId: string,
    damage: number
  ): void {
    eventBus.emit('combat:attack-hit', {
      attackerId: context.userId,
      targetId,
      damage,
      abilityId: this.id,
    });
  }
}
