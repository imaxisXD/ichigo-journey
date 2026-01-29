import { Direction } from '../config/constants';

/**
 * Base stats for all characters (players, enemies, NPCs).
 */
export interface CharacterStats {
  /** Maximum health points */
  maxHealth: number;
  /** Base attack power */
  attack: number;
  /** Damage reduction */
  defense: number;
  /** Movement speed (pixels per second) */
  speed: number;
  /** Resource for special abilities */
  spiritualPressure: number;
  /** Maximum spiritual pressure */
  maxSpiritualPressure: number;
}

/**
 * Stat modifiers that can be applied temporarily or permanently
 */
export interface StatModifier {
  /** Unique ID for this modifier */
  id: string;
  /** Stat being modified */
  stat: keyof CharacterStats;
  /** Flat value to add (applied before multiplier) */
  flatBonus: number;
  /** Multiplier (1.0 = no change, 1.5 = 50% increase) */
  multiplier: number;
  /** Duration in milliseconds (0 = permanent) */
  duration: number;
  /** Source of the modifier (for tracking/stacking) */
  source: string;
  /** When this modifier was applied */
  appliedAt: number;
}

/**
 * Character type classifications
 */
export type CharacterType = 'player' | 'enemy' | 'npc' | 'boss';

/**
 * Faction for determining hostility
 */
export type CharacterFaction = 'shinigami' | 'hollow' | 'quincy' | 'neutral';

/**
 * Sprite configuration options
 */
export interface SpriteConfig {
  /** Type of sprite to use */
  type: 'placeholder' | 'spritesheet' | 'aseprite';
  /** Path to the sprite asset (if not placeholder) */
  path?: string;
  /** Width of the character sprite */
  width?: number;
  /** Height of the character sprite */
  height?: number;
}

/**
 * Complete character configuration for the factory system.
 * This data-driven approach allows easy addition of new characters.
 */
export interface CharacterConfig {
  /** Unique character identifier */
  id: string;
  /** Display name */
  name: string;
  /** Character classification */
  type: CharacterType;
  /** Faction for hostility checks */
  faction: CharacterFaction;
  /** Base stats */
  stats: CharacterStats;
  /** List of ability IDs this character can use */
  abilities: string[];
  /** Sprite configuration */
  spriteConfig: SpriteConfig;
  /** Optional AI behavior type (for enemies) */
  aiBehavior?: 'aggressive' | 'defensive' | 'patrol' | 'stationary';
  /** Optional loot table ID (for enemies) */
  lootTableId?: string;
  /** XP reward for defeating (for enemies) */
  xpReward?: number;
}

/**
 * Spawn configuration for placing characters
 */
export interface SpawnConfig {
  /** X position */
  x: number;
  /** Y position */
  y: number;
  /** Initial facing direction */
  direction?: Direction;
  /** Stat overrides for this specific instance */
  statOverrides?: Partial<CharacterStats>;
}

/**
 * Character state for active characters
 */
export interface CharacterState {
  /** Current health */
  currentHealth: number;
  /** Current spiritual pressure */
  currentSpiritualPressure: number;
  /** Is the character alive */
  isAlive: boolean;
  /** Is the character invulnerable */
  isInvulnerable: boolean;
  /** Current facing direction */
  direction: Direction;
  /** Active stat modifiers */
  modifiers: StatModifier[];
}

/**
 * Default stats for different character types
 */
export const DEFAULT_STATS: Record<CharacterType, CharacterStats> = {
  player: {
    maxHealth: 100,
    attack: 15,
    defense: 10,
    speed: 800,
    spiritualPressure: 100,
    maxSpiritualPressure: 100,
  },
  enemy: {
    maxHealth: 50,
    attack: 8,
    defense: 3,
    speed: 480,
    spiritualPressure: 0,
    maxSpiritualPressure: 0,
  },
  npc: {
    maxHealth: 50,
    attack: 0,
    defense: 5,
    speed: 400,
    spiritualPressure: 0,
    maxSpiritualPressure: 0,
  },
  boss: {
    maxHealth: 500,
    attack: 25,
    defense: 15,
    speed: 600,
    spiritualPressure: 200,
    maxSpiritualPressure: 200,
  },
};

/**
 * Calculate effective stat value with modifiers
 */
export function calculateEffectiveStat(
  baseStat: number,
  modifiers: StatModifier[],
  statKey: keyof CharacterStats
): number {
  const now = performance.now();
  let totalFlat = 0;
  let totalMultiplier = 1;

  for (const mod of modifiers) {
    if (mod.stat !== statKey) continue;

    // Skip expired modifiers
    if (mod.duration > 0 && now - mod.appliedAt > mod.duration) continue;

    totalFlat += mod.flatBonus;
    totalMultiplier *= mod.multiplier;
  }

  return Math.floor((baseStat + totalFlat) * totalMultiplier);
}
