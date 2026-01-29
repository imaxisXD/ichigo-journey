import { Component, Entity } from 'excalibur';
import { eventBus } from '../../core/events/event-bus';

/**
 * Health component using Excalibur's ECS pattern.
 * Manages health, damage, healing, and invulnerability.
 *
 * @example
 * // Add to actor
 * actor.addComponent(new HealthComponent(100));
 *
 * // Access component
 * const health = actor.get(HealthComponent);
 * if (health) {
 *   health.takeDamage(10, 'enemy');
 * }
 */
export class HealthComponent extends Component {
  // Required unique type identifier for Excalibur's component system
  public readonly type = 'health';

  private maxHealth: number;
  private currentHealth: number;
  private invulnerableUntil = 0;
  private invulnerabilityDuration = 500; // ms of invulnerability after taking damage

  constructor(maxHealth: number) {
    super();
    this.maxHealth = maxHealth;
    this.currentHealth = maxHealth;
  }

  /**
   * Called when component is added to an entity.
   * Use this for initialization that requires the owner.
   */
  override onAdd(owner: Entity): void {
    // Could register for entity events here if needed
    // owner.on('postupdate', this.onPostUpdate.bind(this));
  }

  // === Health Getters ===

  /**
   * Get current health
   */
  get health(): number {
    return this.currentHealth;
  }

  /**
   * Get maximum health
   */
  get max(): number {
    return this.maxHealth;
  }

  /**
   * Get health as a percentage (0-1)
   */
  get percent(): number {
    return this.currentHealth / this.maxHealth;
  }

  /**
   * Check if at full health
   */
  get isFullHealth(): boolean {
    return this.currentHealth >= this.maxHealth;
  }

  /**
   * Check if dead
   */
  get isDead(): boolean {
    return this.currentHealth <= 0;
  }

  /**
   * Check if currently invulnerable
   */
  get isInvulnerable(): boolean {
    return performance.now() < this.invulnerableUntil;
  }

  // === Health Modifiers ===

  /**
   * Set invulnerability duration for damage flashing
   */
  setInvulnerabilityDuration(durationMs: number): void {
    this.invulnerabilityDuration = durationMs;
  }

  /**
   * Make invulnerable for a duration
   */
  makeInvulnerable(durationMs: number): void {
    this.invulnerableUntil = performance.now() + durationMs;
  }

  /**
   * Take damage from a source.
   * Returns actual damage dealt (after considering invulnerability).
   */
  takeDamage(amount: number, source: string): number {
    // Can't take damage while invulnerable
    if (this.isInvulnerable) {
      return 0;
    }

    // Can't take damage while dead
    if (this.isDead) {
      return 0;
    }

    // Calculate actual damage (cap at current health)
    const actualDamage = Math.min(this.currentHealth, Math.max(0, amount));

    // Apply damage
    this.currentHealth -= actualDamage;

    // Start invulnerability window
    this.invulnerableUntil = performance.now() + this.invulnerabilityDuration;

    // Emit damage event
    eventBus.emit('character:damaged', {
      target: this.owner?.name ?? 'unknown',
      damage: actualDamage,
      source,
      currentHealth: this.currentHealth,
      maxHealth: this.maxHealth,
    });

    // Check for death
    if (this.currentHealth <= 0) {
      eventBus.emit('character:died', {
        characterId: this.owner?.name ?? 'unknown',
        killedBy: source,
      });
    }

    return actualDamage;
  }

  /**
   * Heal the character.
   * Returns actual amount healed.
   */
  heal(amount: number): number {
    if (this.isDead) {
      return 0;
    }

    // Calculate actual healing (cap at max health)
    const actualHealing = Math.min(
      this.maxHealth - this.currentHealth,
      Math.max(0, amount)
    );

    // Apply healing
    this.currentHealth += actualHealing;

    // Emit heal event
    if (actualHealing > 0) {
      eventBus.emit('character:healed', {
        target: this.owner?.name ?? 'unknown',
        amount: actualHealing,
        currentHealth: this.currentHealth,
        maxHealth: this.maxHealth,
      });
    }

    return actualHealing;
  }

  /**
   * Set health to a specific value (for loading saves, etc.)
   */
  setHealth(value: number): void {
    this.currentHealth = Math.max(0, Math.min(this.maxHealth, value));
  }

  /**
   * Set maximum health (also adjusts current health proportionally)
   */
  setMaxHealth(value: number, adjustCurrent = true): void {
    const ratio = this.percent;
    this.maxHealth = Math.max(1, value);

    if (adjustCurrent) {
      this.currentHealth = Math.floor(this.maxHealth * ratio);
    } else {
      this.currentHealth = Math.min(this.currentHealth, this.maxHealth);
    }
  }

  /**
   * Fully heal the character
   */
  fullHeal(): void {
    this.currentHealth = this.maxHealth;
  }

  /**
   * Reset component state (for respawning, etc.)
   */
  reset(): void {
    this.currentHealth = this.maxHealth;
    this.invulnerableUntil = 0;
  }
}
