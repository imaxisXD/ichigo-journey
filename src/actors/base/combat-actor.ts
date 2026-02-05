import { CollisionType, Engine, Shape, vec, Vector } from 'excalibur';
import { CharacterActor } from './character-actor';
import { HealthComponent } from '../components/health-component';
import { StatsComponent } from '../components/stats-component';
import { AbilityComponent } from '../components/ability-component';
import { CharacterConfig, SpawnConfig } from '../../types/character-types';
import { eventBus } from '../../core/events/event-bus';
import { Direction, GAME_CONFIG } from '../../config/constants';

/**
 * Combat-enabled actor that extends CharacterActor with ECS components.
 * This is the base class for any character that can participate in combat.
 *
 * @example
 * // Create via factory (recommended)
 * const player = CharacterFactory.createCharacter('ichigo', { x: 0, y: 0 });
 *
 * // Or directly (for custom characters)
 * const actor = new CombatActor(config, spawnConfig, spriteLoader);
 */
export class CombatActor extends CharacterActor {
  protected config: CharacterConfig;
  protected isDashing = false;
  protected dashCooldownTimer = 0;
  protected dashDirection: Vector = vec(0, 0);

  constructor(
    config: CharacterConfig,
    spawn?: SpawnConfig
  ) {
    super({
      name: config.name,
      x: spawn?.x ?? 0,
      y: spawn?.y ?? 0,
      width: config.spriteConfig.width ?? GAME_CONFIG.CHARACTER_WIDTH,
      height: config.spriteConfig.height ?? GAME_CONFIG.CHARACTER_HEIGHT,
    });

    this.config = config;
  }

  /**
   * Initialize components and set up the actor
   */
  override onInitialize(engine: Engine): void {
    // Merge spawn overrides with base stats
    const stats = this.config.stats;

    // Add ECS components
    this.addComponent(new HealthComponent(stats.maxHealth));
    this.addComponent(new StatsComponent(stats));
    this.addComponent(new AbilityComponent(this.config.abilities));

    // Use active collisions with a smaller feet collider for smoother navigation.
    const feetWidth = Math.max(24, this.width * 0.42);
    const feetHeight = Math.max(20, this.height * 0.24);
    const feetOffsetY = this.height * 0.24;
    this.body.collisionType = CollisionType.Active;
    this.collider.set(
      Shape.Box(feetWidth, feetHeight, vec(0.5, 0.5), vec(0, feetOffsetY))
    );

    // Emit spawn event
    eventBus.emit('character:spawned', {
      characterId: this.config.id,
      x: this.pos.x,
      y: this.pos.y,
    });
  }

  /**
   * Per-frame update
   */
  override onPreUpdate(engine: Engine, elapsedMs: number): void {
    // Update dash cooldown
    if (this.dashCooldownTimer > 0) {
      this.dashCooldownTimer -= elapsedMs;
    }

    // Update ability cooldowns
    const abilities = this.get(AbilityComponent);
    if (abilities) {
      abilities.update(elapsedMs);
    }

    // Clean up expired stat modifiers periodically
    const stats = this.get(StatsComponent);
    if (stats) {
      stats.cleanupExpiredModifiers();
    }
  }

  // === Component Accessors ===

  /**
   * Get health component
   */
  getHealth(): HealthComponent | null {
    return this.get(HealthComponent);
  }

  /**
   * Get stats component
   */
  getStats(): StatsComponent | null {
    return this.get(StatsComponent);
  }

  /**
   * Get ability component
   */
  getAbilities(): AbilityComponent | null {
    return this.get(AbilityComponent);
  }

  // === Health Shortcuts ===

  /**
   * Take damage from a source
   */
  takeDamage(amount: number, source: string): number {
    const health = this.get(HealthComponent);
    const stats = this.get(StatsComponent);

    if (!health) return 0;

    // Apply defense reduction
    const defense = stats?.getEffective('defense') ?? 0;
    const reducedDamage = Math.max(1, amount - defense);

    const actualDamage = health.takeDamage(reducedDamage, source);

    // Play hurt animation if damaged
    if (actualDamage > 0 && this.animationController) {
      this.animationController.hurt();
    }

    return actualDamage;
  }

  /**
   * Heal the character
   */
  heal(amount: number): number {
    const health = this.get(HealthComponent);
    return health?.heal(amount) ?? 0;
  }

  /**
   * Check if the character is dead
   */
  isDead(): boolean {
    const health = this.get(HealthComponent);
    return health?.isDead ?? false;
  }

  /**
   * Die - play death animation and handle cleanup
   */
  die(): void {
    this.animationController?.death();
    // Subclasses can override for additional death behavior
  }

  // === Stats Shortcuts ===

  /**
   * Get effective movement speed
   */
  getSpeed(): number {
    const stats = this.get(StatsComponent);
    return stats?.getEffective('speed') ?? this.config.stats.speed;
  }

  /**
   * Get effective attack stat
   */
  getAttack(): number {
    const stats = this.get(StatsComponent);
    return stats?.getEffective('attack') ?? this.config.stats.attack;
  }

  // === Movement ===

  /**
   * Apply movement in a direction
   */
  move(direction: Vector): void {
    if (this.animationController?.isAnimationLocked()) {
      this.vel = vec(0, 0);
      return;
    }

    if (direction.distance() > 0) {
      const normalized = direction.normalize();
      this.vel = normalized.scale(this.getSpeed());
    } else {
      this.vel = vec(0, 0);
    }
  }

  /**
   * Perform a dash in the facing direction
   */
  performDash(): boolean {
    if (this.dashCooldownTimer > 0 || this.isDashing) {
      return false;
    }

    if (!this.animationController?.dash()) {
      return false;
    }

    this.isDashing = true;

    // Get dash direction from current facing
    const direction = this.animationController.getDirection();
    this.dashDirection = this.getDirectionVector(direction);

    // Apply dash velocity
    this.vel = this.dashDirection.scale(GAME_CONFIG.DASH_SPEED);

    // Set up dash end timer
    setTimeout(() => {
      this.endDash();
    }, GAME_CONFIG.DASH_DURATION);

    return true;
  }

  /**
   * End the dash state
   */
  protected endDash(): void {
    this.isDashing = false;
    this.vel = vec(0, 0);
    this.dashCooldownTimer = GAME_CONFIG.DASH_COOLDOWN;
  }

  /**
   * Convert direction enum to unit vector (8-directional)
   */
  protected getDirectionVector(direction: Direction): Vector {
    switch (direction) {
      case 'up':         return vec(0, -1);
      case 'down':       return vec(0, 1);
      case 'left':       return vec(-1, 0);
      case 'right':      return vec(1, 0);
      case 'up-left':    return vec(-1, -1).normalize();
      case 'up-right':   return vec(1, -1).normalize();
      case 'down-left':  return vec(-1, 1).normalize();
      case 'down-right': return vec(1, 1).normalize();
    }
  }

  // === Combat ===

  /**
   * Check if this character can attack the target (faction-based)
   */
  canAttack(target: CombatActor): boolean {
    // Same faction can't attack each other (except neutral)
    if (this.config.faction === 'neutral' || target.config.faction === 'neutral') {
      return true;
    }
    return this.config.faction !== target.config.faction;
  }

  /**
   * Get the character config
   */
  getConfig(): Readonly<CharacterConfig> {
    return this.config;
  }

  /**
   * Check if currently dashing
   */
  getIsDashing(): boolean {
    return this.isDashing;
  }
}
