import { Actor, Engine, vec, CollisionType, Color, Rectangle, Vector } from 'excalibur';
import { Ability } from './ability';
import { AbilityConfig, AbilityContext, AbilityResult } from '../../types/ability-types';
import { CombatActor } from '../../actors/base/combat-actor';
import { eventBus } from '../../core/events/event-bus';

/**
 * Projectile actor that travels and deals damage on collision.
 */
class ProjectileActor extends Actor {
  private ownerId: string;
  private damage: number;
  private abilityId: string;
  private piercing: boolean;
  private hitTargets: Set<string> = new Set();
  private maxDistance: number;
  private startPos: Vector;

  constructor(options: {
    x: number;
    y: number;
    width: number;
    height: number;
    velocity: Vector;
    ownerId: string;
    damage: number;
    abilityId: string;
    color: string;
    piercing: boolean;
    maxDistance: number;
  }) {
    super({
      x: options.x,
      y: options.y,
      width: options.width,
      height: options.height,
      vel: options.velocity,
      collisionType: CollisionType.Passive,
    });

    this.ownerId = options.ownerId;
    this.damage = options.damage;
    this.abilityId = options.abilityId;
    this.piercing = options.piercing;
    this.maxDistance = options.maxDistance;
    this.startPos = vec(options.x, options.y);

    // Visual
    this.graphics.use(
      new Rectangle({
        width: options.width,
        height: options.height,
        color: Color.fromHex(options.color),
      })
    );
  }

  override onPreUpdate(engine: Engine, delta: number): void {
    // Check if traveled max distance
    const distanceTraveled = this.pos.distance(this.startPos);
    if (distanceTraveled >= this.maxDistance) {
      this.kill();
      return;
    }

    // Check for collisions with combat actors
    for (const actor of engine.currentScene.actors) {
      if (actor === this) continue;
      if (!(actor instanceof CombatActor)) continue;
      if (actor.name === this.ownerId) continue;
      if (this.hitTargets.has(actor.name)) continue;

      // Simple bounding box collision
      const dx = Math.abs(actor.pos.x - this.pos.x);
      const dy = Math.abs(actor.pos.y - this.pos.y);
      const colliding =
        dx < (this.width + actor.width) / 2 &&
        dy < (this.height + actor.height) / 2;

      if (colliding) {
        // Get owner to check faction
        const owner = engine.currentScene.actors.find(
          (a) => a.name === this.ownerId
        ) as CombatActor | undefined;

        if (owner?.canAttack(actor) ?? true) {
          const actualDamage = actor.takeDamage(this.damage, this.ownerId);

          eventBus.emit('combat:attack-hit', {
            attackerId: this.ownerId,
            targetId: actor.name,
            damage: actualDamage,
            abilityId: this.abilityId,
          });

          this.hitTargets.add(actor.name);

          if (!this.piercing) {
            this.kill();
            return;
          }
        }
      }
    }
  }
}

/**
 * Base class for projectile abilities.
 * Spawns a projectile that travels and damages on collision.
 *
 * @example
 * const getsuga = new ProjectileAbility({
 *   id: 'getsuga-tensho',
 *   name: 'Getsuga Tensho',
 *   projectileSpeed: 400,
 *   range: 500,
 *   ...
 * });
 */
export class ProjectileAbility extends Ability {
  constructor(config: AbilityConfig) {
    super({
      ...config,
      type: 'projectile',
      targeting: 'direction',
    });
  }

  execute(owner: Actor, engine: Engine, context: AbilityContext): AbilityResult {
    // Calculate projectile velocity based on direction
    const velocity = this.getVelocityFromDirection(context.direction);

    // Calculate damage
    const baseDamage = this.config.effects.find((e) => e.type === 'damage')?.value ?? 0;
    const scaling = this.config.effects.find((e) => e.type === 'damage')?.attackScaling ?? 0;
    const damage = this.calculateDamage(baseDamage, scaling, context.attackStat);

    // Spawn projectile
    const projectile = new ProjectileActor({
      x: context.userX,
      y: context.userY,
      width: this.config.hitWidth,
      height: this.config.hitHeight,
      velocity,
      ownerId: context.userId,
      damage,
      abilityId: this.id,
      color: this.config.visuals.color ?? '#00bcd4',
      piercing: this.config.piercing ?? false,
      maxDistance: this.config.range,
    });

    engine.currentScene.add(projectile);

    // Emit events
    this.emitUsedEvent(context);
    eventBus.emit('ability:projectile-spawned', {
      abilityId: this.id,
      userId: context.userId,
      x: context.userX,
      y: context.userY,
    });

    return {
      success: true,
    };
  }

  /**
   * Get velocity vector from direction
   */
  private getVelocityFromDirection(direction: string): Vector {
    const speed = this.config.projectileSpeed ?? 300;

    switch (direction) {
      case 'up':
        return vec(0, -speed);
      case 'down':
        return vec(0, speed);
      case 'left':
        return vec(-speed, 0);
      case 'right':
        return vec(speed, 0);
      default:
        return vec(0, speed);
    }
  }
}
