import { Actor, Engine, Component } from 'excalibur';
import { AnimationController } from '../../systems/animation/animation-controller';
import { CharacterAnimations } from '../../types/animation-types';
import { Direction, GAME_CONFIG } from '../../config/constants';
import { HealthComponent } from '../components/health-component';
import { StatsComponent } from '../components/stats-component';
import { AbilityComponent } from '../components/ability-component';

// Simplified actor args type for character actors
interface CharacterActorArgs {
  name?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

/**
 * Base class for all character actors in the game.
 * Provides animation controller integration and common character functionality.
 */
export abstract class CharacterActor extends Actor {
  protected animationController: AnimationController | null = null;
  protected animations: CharacterAnimations | null = null;

  constructor(args?: CharacterActorArgs) {
    super({
      name: args?.name,
      x: args?.x,
      y: args?.y,
      width: args?.width ?? GAME_CONFIG.CHARACTER_WIDTH,
      height: args?.height ?? GAME_CONFIG.CHARACTER_HEIGHT,
    });
  }

  /**
   * Initialize the animation controller with loaded animations.
   * Must be called after animations are loaded.
   */
  protected initializeAnimations(animations: CharacterAnimations): void {
    this.animations = animations;
    this.animationController = new AnimationController(this, animations);
  }

  /**
   * Get the animation controller
   */
  getAnimationController(): AnimationController | null {
    return this.animationController;
  }

  // === Component Accessors (for subclasses and external access) ===

  /**
   * Get the health component if attached
   */
  getHealth(): HealthComponent | null {
    return this.get(HealthComponent);
  }

  /**
   * Get the stats component if attached
   */
  getStats(): StatsComponent | null {
    return this.get(StatsComponent);
  }

  /**
   * Get the ability component if attached
   */
  getAbilities(): AbilityComponent | null {
    return this.get(AbilityComponent);
  }

  /**
   * Check if a component is attached
   */
  hasComponent<T extends Component>(componentType: new (...args: unknown[]) => T): boolean {
    return this.has(componentType);
  }

  /**
   * Update the facing direction based on current velocity
   */
  protected updateFacingDirection(): void {
    if (!this.animationController) return;

    const vel = this.vel;
    if (vel.x !== 0 || vel.y !== 0) {
      this.animationController.updateFacingDirection(vel.x, vel.y);
    }
  }

  /**
   * Determine 8-way direction from a velocity vector
   */
  protected getDirectionFromVelocity(vx: number, vy: number): Direction {
    const absX = Math.abs(vx);
    const absY = Math.abs(vy);

    // Both axes significant and within 2:1 ratio → diagonal
    const isDiagonal = absX > 0.01 && absY > 0.01 && (absX > absY ? absX / absY : absY / absX) < 2.0;

    if (isDiagonal) {
      const h = vx > 0 ? 'right' : 'left';
      const v = vy > 0 ? 'down' : 'up';
      return `${v}-${h}` as Direction;
    }
    if (absX > absY) {
      return vx > 0 ? 'right' : 'left';
    }
    return vy > 0 ? 'down' : 'up';
  }

  /**
   * Check if the character is currently moving
   */
  protected isMoving(): boolean {
    return this.vel.x !== 0 || this.vel.y !== 0;
  }

  /**
   * Override in subclass to handle animation updates
   */
  override onPostUpdate(engine: Engine, elapsedMs: number): void {
    super.onPostUpdate(engine, elapsedMs);

    // Update animation state
    if (this.animationController) {
      this.updateFacingDirection();
      this.animationController.update(this.isMoving());
    }
  }
}
