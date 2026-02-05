import { Engine, Keys, vec } from 'excalibur';
import { CombatActor } from '../base/combat-actor';
import { CharacterAnimations } from '../../types/animation-types';
import { GAME_CONFIG, INPUT_KEYS, Direction } from '../../config/constants';
import { ICHIGO_CONFIG } from '../../config/characters/ichigo.config';
import { SpawnConfig } from '../../types/character-types';
import { createAbility, getAbilityConfig } from '../../config/abilities';
import { eventBus } from '../../core/events/event-bus';

/**
 * Interface for character sprite loaders (both Aseprite and placeholder)
 */
export interface CharacterSpriteLoader {
  isLoaded(): boolean;
  buildAnimations(): CharacterAnimations;
}

/**
 * Ichigo Kurosaki - the player character.
 * Features 8-directional movement, attack combos, dash, and special abilities.
 *
 * Now uses the component-based system for health, stats, and abilities.
 */
export class Ichigo extends CombatActor {
  private spriteLoader: CharacterSpriteLoader;
  private inputLocked = false;

  constructor(spriteLoader: CharacterSpriteLoader, spawn?: SpawnConfig) {
    super(ICHIGO_CONFIG, spawn);
    this.spriteLoader = spriteLoader;
  }

  override onInitialize(engine: Engine): void {
    // Call parent to set up components
    super.onInitialize(engine);

    // Build animations from the loaded sprite resource
    const animations = this.spriteLoader.buildAnimations();
    this.initializeAnimations(animations);

    // Set up camera to follow player
    engine.currentScene.camera.strategy.lockToActor(this);
    engine.currentScene.camera.zoom = 0.5;
  }

  override onPreUpdate(engine: Engine, elapsedMs: number): void {
    // Call parent for cooldown updates
    super.onPreUpdate(engine, elapsedMs);

    if (this.inputLocked) {
      this.vel = vec(0, 0);
      return;
    }

    // Handle dash movement (skip normal input during dash)
    if (this.isDashing) {
      return;
    }

    // Handle input
    this.handleMovementInput(engine);
    this.handleCombatInput(engine);
  }

  /**
   * Handle WASD/Arrow movement input
   */
  private handleMovementInput(engine: Engine): void {
    // Don't allow movement during locked animations
    if (this.animationController?.isAnimationLocked()) {
      this.vel = vec(0, 0);
      return;
    }

    const keyboard = engine.input.keyboard;
    let vx = 0;
    let vy = 0;

    // Check movement keys
    if (this.isKeyHeld(keyboard, INPUT_KEYS.MOVE_UP)) {
      vy = -1;
    }
    if (this.isKeyHeld(keyboard, INPUT_KEYS.MOVE_DOWN)) {
      vy = 1;
    }
    if (this.isKeyHeld(keyboard, INPUT_KEYS.MOVE_LEFT)) {
      vx = -1;
    }
    if (this.isKeyHeld(keyboard, INPUT_KEYS.MOVE_RIGHT)) {
      vx = 1;
    }

    // Normalize diagonal movement and apply speed from stats
    const velocity = vec(vx, vy);
    if (velocity.distance() > 0) {
      const normalized = velocity.normalize();
      this.vel = normalized.scale(this.getSpeed());
    } else {
      this.vel = vec(0, 0);
    }
  }

  /**
   * Handle combat input (attack, dash, special)
   */
  private handleCombatInput(engine: Engine): void {
    const keyboard = engine.input.keyboard;

    // Attack (J or Z)
    if (this.wasKeyPressed(keyboard, INPUT_KEYS.ATTACK)) {
      this.performAttack(engine);
    }

    // Dash (K or X)
    if (this.wasKeyPressed(keyboard, INPUT_KEYS.DASH)) {
      this.performFlashStep(engine);
    }

    // Special (L or C)
    if (this.wasKeyPressed(keyboard, INPUT_KEYS.SPECIAL)) {
      this.performSpecial(engine);
    }
  }

  /**
   * Perform attack using the ability system
   */
  private performAttack(engine: Engine): void {
    // Use the existing animation controller combo system
    const attacked = this.animationController?.attack();
    if (attacked) {
      // Create ability context
      const direction = this.animationController?.getDirection() ?? 'down';

      // Get damage from ability config
      const slashConfig = getAbilityConfig('basic-slash');
      const damageEffect = slashConfig?.effects.find((e) => e.type === 'damage');
      const baseDamage = damageEffect?.value ?? 10;
      const attackScaling = damageEffect?.attackScaling ?? 0.5;
      const damage = Math.floor(baseDamage + this.getAttack() * attackScaling);

      // Check for hits on enemies
      this.checkMeleeHits(engine, damage, direction);

      // Emit combo event
      const comboStep = this.animationController?.['comboStep'] ?? 1;
      eventBus.emit('combat:combo-started', {
        characterId: this.name,
        comboStep,
      });
    }
  }

  /**
   * Check for melee hit collisions
   */
  private checkMeleeHits(engine: Engine, damage: number, direction: Direction): void {
    const hitRange = 192;
    const hitWidth = 192;
    const hitHeight = 128;

    // Calculate hitbox position
    const offset = this.getHitboxOffset(direction, hitRange);
    const hitX = this.pos.x + offset.x;
    const hitY = this.pos.y + offset.y;

    // Check all combat actors in scene
    for (const actor of engine.currentScene.actors) {
      if (actor === this) continue;
      if (!(actor instanceof CombatActor)) continue;
      if (!this.canAttack(actor)) continue;

      // Simple bounding box check
      const dx = Math.abs(actor.pos.x - hitX);
      const dy = Math.abs(actor.pos.y - hitY);
      const inRange =
        dx < (hitWidth + actor.width) / 2 &&
        dy < (hitHeight + actor.height) / 2;

      if (inRange) {
        const actualDamage = actor.takeDamage(damage, this.name);
        if (actualDamage > 0) {
          eventBus.emit('combat:attack-hit', {
            attackerId: this.name,
            targetId: actor.name,
            damage: actualDamage,
            abilityId: 'basic-slash',
          });
        }
      }
    }
  }

  /**
   * Get hitbox offset based on 8-way direction
   */
  private getHitboxOffset(direction: Direction, range: number): { x: number; y: number } {
    const offset = range / 2 + 64;
    const diagOffset = offset * 0.707;
    switch (direction) {
      case 'up':         return { x: 0, y: -offset };
      case 'down':       return { x: 0, y: offset };
      case 'left':       return { x: -offset, y: 0 };
      case 'right':      return { x: offset, y: 0 };
      case 'up-left':    return { x: -diagOffset, y: -diagOffset };
      case 'up-right':   return { x: diagOffset, y: -diagOffset };
      case 'down-left':  return { x: -diagOffset, y: diagOffset };
      case 'down-right': return { x: diagOffset, y: diagOffset };
    }
  }

  /**
   * Perform flash step (enhanced dash with invulnerability)
   */
  private performFlashStep(engine: Engine): void {
    if (this.performDash()) {
      // Grant invulnerability during flash step
      const health = this.getHealth();
      if (health) {
        health.makeInvulnerable(GAME_CONFIG.DASH_DURATION);
      }

      eventBus.emit('ability:used', {
        abilityId: 'flash-step',
        userId: this.name,
        direction: this.animationController?.getDirection() ?? 'down',
      });
    }
  }

  /**
   * Perform special ability (Getsuga Tensho)
   */
  private performSpecial(engine: Engine): void {
    // Check if animation can play
    if (!this.animationController?.special()) {
      return;
    }

    // Get ability configuration
    const getsugaConfig = getAbilityConfig('getsuga-tensho');
    if (!getsugaConfig) return;

    // Check spiritual pressure cost
    const stats = this.getStats();
    const currentSP = stats?.getEffective('spiritualPressure') ?? 0;
    if (currentSP < getsugaConfig.spiritualPressureCost) {
      return;
    }

    // Spawn projectile
    const direction = this.animationController.getDirection();
    const ability = createAbility('getsuga-tensho');

    if (ability) {
      ability.execute(this, engine, {
        userId: this.name,
        userX: this.pos.x,
        userY: this.pos.y,
        direction,
        attackStat: this.getAttack(),
      });
    }
  }

  /**
   * Override takeDamage to add player-specific behavior
   */
  override takeDamage(amount: number, source: string): number {
    const damage = super.takeDamage(amount, source);

    // Check for death
    if (this.isDead()) {
      this.onPlayerDeath();
    }

    return damage;
  }

  /**
   * Handle player death
   */
  private onPlayerDeath(): void {
    this.animationController?.death();
    eventBus.emit('game:over', { reason: 'player-died' });
  }

  /**
   * Check if any of the given keys are held
   */
  private isKeyHeld(keyboard: Engine['input']['keyboard'], keys: readonly string[]): boolean {
    return keys.some(key => keyboard.isHeld(key as Keys));
  }

  /**
   * Check if any of the given keys were just pressed
   */
  private wasKeyPressed(keyboard: Engine['input']['keyboard'], keys: readonly string[]): boolean {
    return keys.some(key => keyboard.wasPressed(key as Keys));
  }

  setInputLocked(locked: boolean): void {
    this.inputLocked = locked;
    if (locked) {
      this.vel = vec(0, 0);
    }
  }

  isInputLocked(): boolean {
    return this.inputLocked;
  }
}
