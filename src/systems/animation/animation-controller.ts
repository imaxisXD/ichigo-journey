import { Actor, Animation } from 'excalibur';
import { CharacterAnimations } from '../../types/animation-types';
import { Direction, AnimationState, GAME_CONFIG } from '../../config/constants';

/**
 * Controls animation state for a character actor.
 * Manages transitions between animations, combo attacks, and animation locking.
 */
export class AnimationController {
  private actor: Actor;
  private animations: CharacterAnimations;
  private currentState: AnimationState = 'idle';
  private currentDirection: Direction = 'down';
  private isLocked = false;
  private comboStep = 0;
  private lastAttackTime = 0;

  constructor(actor: Actor, animations: CharacterAnimations) {
    this.actor = actor;
    this.animations = animations;

    // Set up animation end callbacks for non-looping animations
    this.setupAnimationCallbacks();

    // Start with idle animation
    this.playAnimation('idle', 'down');
  }

  /**
   * Get the current animation state
   */
  getState(): AnimationState {
    return this.currentState;
  }

  /**
   * Get the current facing direction
   */
  getDirection(): Direction {
    return this.currentDirection;
  }

  /**
   * Check if animations are currently locked (during attack, hurt, etc.)
   */
  isAnimationLocked(): boolean {
    return this.isLocked;
  }

  /**
   * Play an animation with the given state and direction.
   * Will not change if animations are locked (unless forced).
   */
  playAnimation(state: AnimationState, direction?: Direction, force = false): void {
    // Don't change animation if locked (unless forced)
    if (this.isLocked && !force) {
      return;
    }

    // Update direction if provided
    if (direction) {
      this.currentDirection = direction;
    }

    // Get the appropriate animation
    const animation = this.getAnimationForState(state, this.currentDirection);

    if (animation) {
      // Reset the animation to start from beginning
      animation.reset();

      // Set as the actor's current graphic
      this.actor.graphics.use(animation);

      // Update current state
      this.currentState = state;

      // Lock for non-looping animations
      if (this.isNonLoopingState(state)) {
        this.isLocked = true;
      }
    }
  }

  /**
   * Handle attack input - manages 3-hit combo system
   */
  attack(): boolean {
    const now = performance.now();

    // Check if we can attack (not locked, or within combo window)
    if (this.isLocked && !this.isAttackState(this.currentState)) {
      return false;
    }

    // Check combo timing
    const timeSinceLastAttack = now - this.lastAttackTime;
    const withinComboWindow = timeSinceLastAttack < GAME_CONFIG.ATTACK_COMBO_WINDOW;

    // Determine which attack to play
    let attackState: AnimationState;

    if (!this.isAttackState(this.currentState) || !withinComboWindow) {
      // Start new combo
      this.comboStep = 1;
      attackState = 'attack1';
    } else {
      // Continue combo
      this.comboStep = Math.min(this.comboStep + 1, 3);
      attackState = `attack${this.comboStep}` as AnimationState;
    }

    this.lastAttackTime = now;
    this.playAnimation(attackState, undefined, true);

    return true;
  }

  /**
   * Play dash animation
   */
  dash(): boolean {
    if (this.isLocked) {
      return false;
    }

    this.playAnimation('dash', undefined, true);
    return true;
  }

  /**
   * Play hurt animation
   */
  hurt(): void {
    this.playAnimation('hurt', undefined, true);
  }

  /**
   * Play death animation
   */
  death(): void {
    this.playAnimation('death', undefined, true);
  }

  /**
   * Play special ability animation
   */
  special(): boolean {
    if (this.isLocked) {
      return false;
    }

    this.playAnimation('special', undefined, true);
    return true;
  }

  /**
   * Update facing direction based on velocity.
   * Resolves to 8-way direction: diagonal when both axes are significant.
   */
  updateFacingDirection(velocityX: number, velocityY: number): void {
    const absX = Math.abs(velocityX);
    const absY = Math.abs(velocityY);

    if (absX < 0.01 && absY < 0.01) return;

    let newDirection: Direction;

    // Both axes significant and within 2:1 ratio → diagonal
    const isDiagonal = absX > 0.01 && absY > 0.01 && (absX > absY ? absX / absY : absY / absX) < 2.0;

    if (isDiagonal) {
      const h = velocityX > 0 ? 'right' : 'left';
      const v = velocityY > 0 ? 'down' : 'up';
      newDirection = `${v}-${h}` as Direction;
    } else if (absX > absY) {
      newDirection = velocityX > 0 ? 'right' : 'left';
    } else {
      newDirection = velocityY > 0 ? 'down' : 'up';
    }

    if (newDirection !== this.currentDirection) {
      this.currentDirection = newDirection;

      if (this.currentState === 'idle' || this.currentState === 'walk') {
        this.playAnimation(this.currentState, newDirection);
      }
    }
  }

  /**
   * Called each frame to update animation state
   */
  update(isMoving: boolean): void {
    // Don't update if locked
    if (this.isLocked) {
      return;
    }

    // Switch between idle and walk based on movement
    if (isMoving && this.currentState !== 'walk') {
      this.playAnimation('walk');
    } else if (!isMoving && this.currentState !== 'idle') {
      this.playAnimation('idle');
    }
  }

  /**
   * Set up callbacks for when non-looping animations complete
   */
  private setupAnimationCallbacks(): void {
    const nonLoopingAnims = [
      this.animations.attack1,
      this.animations.attack2,
      this.animations.attack3,
      this.animations.dash,
      this.animations.hurt,
      this.animations.special,
    ];

    for (const anim of nonLoopingAnims) {
      anim.events.on('end', () => this.onAnimationEnd());
    }

    // Death animation doesn't return to idle
    this.animations.death.events.on('end', () => {
      // Stay locked in death state
    });
  }

  /**
   * Called when a non-looping animation completes
   */
  private onAnimationEnd(): void {
    // Don't unlock if dead
    if (this.currentState === 'death') {
      return;
    }

    this.isLocked = false;
    this.playAnimation('idle');
  }

  /**
   * Get the animation for a given state and direction
   */
  private getAnimationForState(state: AnimationState, direction: Direction): Animation | null {
    switch (state) {
      case 'idle':
        return this.animations.idle[direction];
      case 'walk':
        return this.animations.walk[direction];
      case 'attack1':
        return this.animations.attack1;
      case 'attack2':
        return this.animations.attack2;
      case 'attack3':
        return this.animations.attack3;
      case 'dash':
        return this.animations.dash;
      case 'hurt':
        return this.animations.hurt;
      case 'death':
        return this.animations.death;
      case 'special':
        return this.animations.special;
      default:
        return null;
    }
  }

  /**
   * Check if a state is non-looping
   */
  private isNonLoopingState(state: AnimationState): boolean {
    return [
      'attack1',
      'attack2',
      'attack3',
      'dash',
      'hurt',
      'death',
      'special',
    ].includes(state);
  }

  /**
   * Check if a state is an attack state
   */
  private isAttackState(state: AnimationState): boolean {
    return ['attack1', 'attack2', 'attack3'].includes(state);
  }
}
