import { Component, Entity } from 'excalibur';
import { eventBus } from '../../core/events/event-bus';
import { AbilityState } from '../../types/ability-types';

/**
 * Ability component using Excalibur's ECS pattern.
 * Manages ability slots, cooldowns, and execution tracking.
 *
 * @example
 * // Add to actor with initial abilities
 * actor.addComponent(new AbilityComponent(['basic-slash', 'flash-step', 'getsuga-tensho']));
 *
 * // Check if ability is ready
 * const abilities = actor.get(AbilityComponent);
 * if (abilities?.isReady('getsuga-tensho')) {
 *   abilities.use('getsuga-tensho');
 * }
 */
export class AbilityComponent extends Component {
  public readonly type = 'ability';

  private abilities: Map<string, AbilityState> = new Map();
  private ownerId = '';

  constructor(abilityIds: string[] = []) {
    super();

    // Initialize ability states
    for (const id of abilityIds) {
      this.abilities.set(id, this.createAbilityState(id));
    }
  }

  /**
   * Called when component is added to an entity
   */
  override onAdd(owner: Entity): void {
    this.ownerId = owner.name ?? 'unknown';
  }

  /**
   * Create initial state for an ability
   */
  private createAbilityState(id: string): AbilityState {
    return {
      id,
      cooldownRemaining: 0,
      isActive: false,
      comboStep: 0,
      lastUsedAt: 0,
    };
  }

  // === Ability Queries ===

  /**
   * Check if an ability is equipped
   */
  hasAbility(abilityId: string): boolean {
    return this.abilities.has(abilityId);
  }

  /**
   * Check if an ability is off cooldown and ready to use
   */
  isReady(abilityId: string): boolean {
    const state = this.abilities.get(abilityId);
    if (!state) return false;
    return state.cooldownRemaining <= 0 && !state.isActive;
  }

  /**
   * Get cooldown remaining for an ability (in ms)
   */
  getCooldown(abilityId: string): number {
    return this.abilities.get(abilityId)?.cooldownRemaining ?? 0;
  }

  /**
   * Get all equipped ability IDs
   */
  getAbilityIds(): string[] {
    return Array.from(this.abilities.keys());
  }

  /**
   * Get state for an ability
   */
  getState(abilityId: string): Readonly<AbilityState> | undefined {
    return this.abilities.get(abilityId);
  }

  /**
   * Get combo step for an ability (for combo chains)
   */
  getComboStep(abilityId: string): number {
    return this.abilities.get(abilityId)?.comboStep ?? 0;
  }

  // === Ability Management ===

  /**
   * Add a new ability
   */
  addAbility(abilityId: string): void {
    if (!this.abilities.has(abilityId)) {
      this.abilities.set(abilityId, this.createAbilityState(abilityId));
    }
  }

  /**
   * Remove an ability
   */
  removeAbility(abilityId: string): boolean {
    return this.abilities.delete(abilityId);
  }

  /**
   * Replace all abilities
   */
  setAbilities(abilityIds: string[]): void {
    this.abilities.clear();
    for (const id of abilityIds) {
      this.abilities.set(id, this.createAbilityState(id));
    }
  }

  // === Ability Usage ===

  /**
   * Mark an ability as used (starts cooldown)
   * @param abilityId The ability ID
   * @param cooldownMs Cooldown duration in milliseconds
   * @param direction Direction the ability was used in
   * @returns true if ability was successfully marked as used
   */
  use(abilityId: string, cooldownMs: number, direction: string): boolean {
    const state = this.abilities.get(abilityId);
    if (!state) return false;
    if (state.cooldownRemaining > 0) return false;

    // Update state
    state.cooldownRemaining = cooldownMs;
    state.lastUsedAt = performance.now();
    state.isActive = true;

    // Emit event
    eventBus.emit('ability:used', {
      abilityId,
      userId: this.ownerId,
      direction,
    });

    if (cooldownMs > 0) {
      eventBus.emit('ability:cooldown-started', {
        abilityId,
        userId: this.ownerId,
        cooldownMs,
      });
    }

    return true;
  }

  /**
   * Mark an ability as no longer active (animation/effect completed)
   */
  completeUse(abilityId: string): void {
    const state = this.abilities.get(abilityId);
    if (state) {
      state.isActive = false;
    }
  }

  /**
   * Advance combo step for chain attacks
   */
  advanceCombo(abilityId: string, maxSteps: number): number {
    const state = this.abilities.get(abilityId);
    if (!state) return 0;

    state.comboStep = Math.min(state.comboStep + 1, maxSteps);
    return state.comboStep;
  }

  /**
   * Reset combo step
   */
  resetCombo(abilityId: string): void {
    const state = this.abilities.get(abilityId);
    if (state) {
      state.comboStep = 0;
    }
  }

  /**
   * Reset cooldown for an ability
   */
  resetCooldown(abilityId: string): void {
    const state = this.abilities.get(abilityId);
    if (state) {
      state.cooldownRemaining = 0;
      eventBus.emit('ability:cooldown-ended', {
        abilityId,
        userId: this.ownerId,
      });
    }
  }

  /**
   * Reset all cooldowns
   */
  resetAllCooldowns(): void {
    for (const [id, state] of this.abilities) {
      if (state.cooldownRemaining > 0) {
        state.cooldownRemaining = 0;
        eventBus.emit('ability:cooldown-ended', {
          abilityId: id,
          userId: this.ownerId,
        });
      }
    }
  }

  // === Update ===

  /**
   * Update cooldowns (call each frame)
   * @param deltaMs Time since last frame in milliseconds
   */
  update(deltaMs: number): void {
    for (const [id, state] of this.abilities) {
      if (state.cooldownRemaining > 0) {
        state.cooldownRemaining -= deltaMs;

        if (state.cooldownRemaining <= 0) {
          state.cooldownRemaining = 0;
          eventBus.emit('ability:cooldown-ended', {
            abilityId: id,
            userId: this.ownerId,
          });
        }
      }
    }
  }
}
