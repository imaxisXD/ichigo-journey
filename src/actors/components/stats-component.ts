import { Component, Entity } from 'excalibur';
import {
  CharacterStats,
  StatModifier,
  calculateEffectiveStat,
} from '../../types/character-types';

/**
 * Stats component using Excalibur's ECS pattern.
 * Manages base stats and temporary modifiers.
 *
 * @example
 * // Add to actor
 * actor.addComponent(new StatsComponent({
 *   maxHealth: 100,
 *   attack: 15,
 *   defense: 10,
 *   speed: 200,
 *   spiritualPressure: 100,
 *   maxSpiritualPressure: 100,
 * }));
 *
 * // Get effective stat (with modifiers)
 * const stats = actor.get(StatsComponent);
 * const damage = stats?.getEffective('attack') ?? 0;
 */
export class StatsComponent extends Component {
  public readonly type = 'stats';

  private baseStats: CharacterStats;
  private modifiers: StatModifier[] = [];
  private nextModifierId = 0;

  constructor(stats: CharacterStats) {
    super();
    this.baseStats = { ...stats };
  }

  /**
   * Called when component is added to an entity
   */
  override onAdd(_owner: Entity): void {
    // Could set up modifier expiration checks here
  }

  // === Stat Getters ===

  /**
   * Get base stats (without modifiers)
   */
  get stats(): Readonly<CharacterStats> {
    return this.baseStats;
  }

  /**
   * Get a specific base stat
   */
  getBase(stat: keyof CharacterStats): number {
    return this.baseStats[stat];
  }

  /**
   * Get effective stat value (base + modifiers)
   */
  getEffective(stat: keyof CharacterStats): number {
    return calculateEffectiveStat(this.baseStats[stat], this.modifiers, stat);
  }

  /**
   * Get all effective stats
   */
  getAllEffective(): CharacterStats {
    return {
      maxHealth: this.getEffective('maxHealth'),
      attack: this.getEffective('attack'),
      defense: this.getEffective('defense'),
      speed: this.getEffective('speed'),
      spiritualPressure: this.getEffective('spiritualPressure'),
      maxSpiritualPressure: this.getEffective('maxSpiritualPressure'),
    };
  }

  // === Stat Setters ===

  /**
   * Set a base stat value
   */
  setBase(stat: keyof CharacterStats, value: number): void {
    this.baseStats[stat] = value;
  }

  /**
   * Update multiple base stats at once
   */
  updateBase(updates: Partial<CharacterStats>): void {
    Object.assign(this.baseStats, updates);
  }

  // === Modifiers ===

  /**
   * Add a temporary or permanent modifier
   * @returns Modifier ID for later removal
   */
  addModifier(
    stat: keyof CharacterStats,
    options: {
      flatBonus?: number;
      multiplier?: number;
      duration?: number;
      source?: string;
    }
  ): string {
    const id = `mod_${this.nextModifierId++}`;

    const modifier: StatModifier = {
      id,
      stat,
      flatBonus: options.flatBonus ?? 0,
      multiplier: options.multiplier ?? 1,
      duration: options.duration ?? 0,
      source: options.source ?? 'unknown',
      appliedAt: performance.now(),
    };

    this.modifiers.push(modifier);
    return id;
  }

  /**
   * Add a buff (positive modifier)
   */
  addBuff(
    stat: keyof CharacterStats,
    amount: number,
    durationMs: number,
    source: string
  ): string {
    return this.addModifier(stat, {
      flatBonus: amount,
      duration: durationMs,
      source,
    });
  }

  /**
   * Add a multiplier buff
   */
  addMultiplierBuff(
    stat: keyof CharacterStats,
    multiplier: number,
    durationMs: number,
    source: string
  ): string {
    return this.addModifier(stat, {
      multiplier,
      duration: durationMs,
      source,
    });
  }

  /**
   * Remove a modifier by ID
   */
  removeModifier(modifierId: string): boolean {
    const index = this.modifiers.findIndex((m) => m.id === modifierId);
    if (index !== -1) {
      this.modifiers.splice(index, 1);
      return true;
    }
    return false;
  }

  /**
   * Remove all modifiers from a specific source
   */
  removeModifiersFromSource(source: string): number {
    const before = this.modifiers.length;
    this.modifiers = this.modifiers.filter((m) => m.source !== source);
    return before - this.modifiers.length;
  }

  /**
   * Clear all modifiers
   */
  clearModifiers(): void {
    this.modifiers = [];
  }

  /**
   * Clean up expired modifiers (call periodically)
   */
  cleanupExpiredModifiers(): number {
    const now = performance.now();
    const before = this.modifiers.length;

    this.modifiers = this.modifiers.filter((m) => {
      if (m.duration === 0) return true; // Permanent
      return now - m.appliedAt < m.duration;
    });

    return before - this.modifiers.length;
  }

  /**
   * Get all active modifiers
   */
  getModifiers(): readonly StatModifier[] {
    return this.modifiers;
  }

  /**
   * Get modifiers for a specific stat
   */
  getModifiersFor(stat: keyof CharacterStats): StatModifier[] {
    return this.modifiers.filter((m) => m.stat === stat);
  }

  /**
   * Check if any modifiers are active from a source
   */
  hasModifierFromSource(source: string): boolean {
    return this.modifiers.some((m) => m.source === source);
  }
}
