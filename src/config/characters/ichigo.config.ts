import { CharacterConfig } from '../../types/character-types';

/**
 * Ichigo Kurosaki - The main player character.
 *
 * Substitute Shinigami with incredible spiritual pressure.
 * Features fast attacks, Flash Step mobility, and the signature
 * Getsuga Tensho ranged attack.
 */
export const ICHIGO_CONFIG: CharacterConfig = {
  id: 'ichigo',
  name: 'Ichigo Kurosaki',
  type: 'player',
  faction: 'shinigami',

  stats: {
    maxHealth: 100,
    attack: 15,
    defense: 10,
    speed: 800,
    spiritualPressure: 100,
    maxSpiritualPressure: 100,
  },

  abilities: [
    'basic-slash',    // Basic 3-hit combo
    'flash-step',     // Enhanced dash ability
    'getsuga-tensho', // Signature ranged attack
  ],

  spriteConfig: {
    type: 'spritesheet',
    path: '/assets/sprites/characters/ichigo',
    width: 192,
    height: 192,
  },
};
