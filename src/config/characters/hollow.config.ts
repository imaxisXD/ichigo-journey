import { CharacterConfig } from '../../types/character-types';

/**
 * Basic Hollow enemy.
 *
 * Common enemy type that patrols and attacks on sight.
 * Slow but deals decent damage.
 */
export const HOLLOW_CONFIG: CharacterConfig = {
  id: 'hollow',
  name: 'Hollow',
  type: 'enemy',
  faction: 'hollow',

  stats: {
    maxHealth: 50,
    attack: 10,
    defense: 5,
    speed: 400,
    spiritualPressure: 0,
    maxSpiritualPressure: 0,
  },

  abilities: [
    'hollow-claw', // Basic melee attack
  ],

  spriteConfig: {
    type: 'placeholder',
    width: 160,
    height: 192,
  },

  // Enemy-specific properties
  aiBehavior: 'aggressive',
  xpReward: 25,
};

/**
 * Menos Grande - Large hollow mini-boss.
 *
 * Slow-moving but powerful. Fires Cero beams at range.
 */
export const MENOS_CONFIG: CharacterConfig = {
  id: 'menos-grande',
  name: 'Menos Grande',
  type: 'boss',
  faction: 'hollow',

  stats: {
    maxHealth: 300,
    attack: 30,
    defense: 20,
    speed: 200,
    spiritualPressure: 100,
    maxSpiritualPressure: 100,
  },

  abilities: [
    'cero',         // Powerful beam attack
    'stomp',        // Area damage
  ],

  spriteConfig: {
    type: 'placeholder',
    width: 256,
    height: 384,
  },

  aiBehavior: 'aggressive',
  xpReward: 150,
};
