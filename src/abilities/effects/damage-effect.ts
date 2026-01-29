import { Actor } from 'excalibur';
import { AbilityEffect } from '../../types/ability-types';
import { CombatActor } from '../../actors/base/combat-actor';

/**
 * Apply a damage effect to a target
 */
export function applyDamageEffect(
  effect: AbilityEffect,
  target: Actor,
  attackerName: string,
  attackStat: number
): number {
  if (!(target instanceof CombatActor)) {
    return 0;
  }

  // Calculate final damage
  const damage = Math.floor(effect.value + attackStat * effect.attackScaling);

  // Apply to target
  const actualDamage = target.takeDamage(damage, attackerName);

  return actualDamage;
}

/**
 * Apply a knockback effect to a target
 */
export function applyKnockbackEffect(
  target: Actor,
  sourceX: number,
  sourceY: number,
  force: number,
  duration: number
): void {
  // Calculate direction away from source
  const dx = target.pos.x - sourceX;
  const dy = target.pos.y - sourceY;
  const distance = Math.sqrt(dx * dx + dy * dy);

  if (distance === 0) return;

  // Normalize and apply force
  const normalX = dx / distance;
  const normalY = dy / distance;

  target.vel.x = normalX * force;
  target.vel.y = normalY * force;

  // Stop after duration
  setTimeout(() => {
    target.vel.x = 0;
    target.vel.y = 0;
  }, duration);
}

/**
 * Apply a stun effect to a target
 */
export function applyStunEffect(
  target: Actor,
  duration: number,
  source: string
): void {
  if (!(target instanceof CombatActor)) {
    return;
  }

  // Lock animations for stun duration
  const animController = target.getAnimationController();
  if (animController) {
    animController.hurt();
  }

  // Make invulnerable during stun to prevent stun-lock
  const health = target.getHealth();
  health?.makeInvulnerable(duration);
}

/**
 * Create a damage effect configuration
 */
export function createDamageEffect(
  value: number,
  attackScaling = 0.5
): AbilityEffect {
  return {
    type: 'damage',
    value,
    attackScaling,
    duration: 0,
  };
}

/**
 * Create a knockback effect configuration
 */
export function createKnockbackEffect(
  force: number,
  duration = 200
): AbilityEffect {
  return {
    type: 'knockback',
    value: force,
    attackScaling: 0,
    duration,
  };
}

/**
 * Create a stun effect configuration
 */
export function createStunEffect(duration: number): AbilityEffect {
  return {
    type: 'stun',
    value: 0,
    attackScaling: 0,
    duration,
  };
}
