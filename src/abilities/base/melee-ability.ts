import { Actor, Engine, vec, CollisionType, Shape, Color, Rectangle } from 'excalibur';
import { Ability } from './ability';
import { AbilityConfig, AbilityContext, AbilityResult } from '../../types/ability-types';
import { CombatActor } from '../../actors/base/combat-actor';

/**
 * Base class for melee abilities.
 * Creates a hitbox in front of the user and checks for collisions.
 *
 * @example
 * const slash = new MeleeAbility({
 *   id: 'basic-slash',
 *   name: 'Slash',
 *   ...
 * });
 */
export class MeleeAbility extends Ability {
  constructor(config: AbilityConfig) {
    super({
      ...config,
      type: 'melee',
      targeting: 'direction',
    });
  }

  execute(owner: Actor, engine: Engine, context: AbilityContext): AbilityResult {
    const targetsHit: string[] = [];
    let totalDamage = 0;

    // Calculate hitbox position based on direction
    const hitboxOffset = this.getHitboxOffset(context.direction);
    const hitboxPos = vec(context.userX + hitboxOffset.x, context.userY + hitboxOffset.y);

    // Create temporary hitbox actor
    const hitbox = new Actor({
      pos: hitboxPos,
      width: this.config.hitWidth,
      height: this.config.hitHeight,
      collisionType: CollisionType.Passive,
    });

    // Add visual for debugging (optional)
    if (this.config.visuals.color) {
      hitbox.graphics.use(
        new Rectangle({
          width: this.config.hitWidth,
          height: this.config.hitHeight,
          color: Color.fromHex(this.config.visuals.color).clone(),
        })
      );
      hitbox.graphics.opacity = 0.5;
    }

    // Add collider
    hitbox.collider.set(
      Shape.Box(this.config.hitWidth, this.config.hitHeight)
    );

    // Check for overlapping actors
    const scene = engine.currentScene;
    const actors = scene.actors;

    for (const actor of actors) {
      if (actor === owner) continue;
      if (!(actor instanceof CombatActor)) continue;

      // Check if actor is within hitbox bounds
      const dx = Math.abs(actor.pos.x - hitboxPos.x);
      const dy = Math.abs(actor.pos.y - hitboxPos.y);
      const inRange =
        dx < (this.config.hitWidth + actor.width) / 2 &&
        dy < (this.config.hitHeight + actor.height) / 2;

      if (inRange && (owner as CombatActor).canAttack?.(actor)) {
        // Calculate damage
        const baseDamage = this.config.effects.find((e) => e.type === 'damage')?.value ?? 0;
        const scaling = this.config.effects.find((e) => e.type === 'damage')?.attackScaling ?? 0;
        const damage = this.calculateDamage(baseDamage, scaling, context.attackStat);

        // Apply damage
        const actualDamage = actor.takeDamage(damage, context.userId);
        totalDamage += actualDamage;
        targetsHit.push(actor.name);

        // Emit hit event
        this.emitHitEvent(context, actor.name, actualDamage);
      }
    }

    // Emit used event
    this.emitUsedEvent(context);

    return {
      success: true,
      damageDealt: totalDamage,
      targetsHit,
    };
  }

  /**
   * Get hitbox offset based on facing direction
   */
  private getHitboxOffset(
    direction: string
  ): { x: number; y: number } {
    const offset = this.config.range / 2 + 64; // Half range + half character width

    switch (direction) {
      case 'up':
        return { x: 0, y: -offset };
      case 'down':
        return { x: 0, y: offset };
      case 'left':
        return { x: -offset, y: 0 };
      case 'right':
        return { x: offset, y: 0 };
      default:
        return { x: 0, y: offset };
    }
  }
}
