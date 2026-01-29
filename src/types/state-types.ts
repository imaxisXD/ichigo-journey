/**
 * State type definitions for the game state management system.
 */

/**
 * Player progression and stats
 */
export interface PlayerState {
  /** Unique player identifier */
  id: string;
  /** Display name */
  name: string;
  /** Current level */
  level: number;
  /** Current experience points */
  xp: number;
  /** XP needed for next level */
  xpToNextLevel: number;
  /** Unlocked ability IDs */
  unlockedAbilities: string[];
  /** Inventory items (IDs) */
  inventory: string[];
}

/**
 * Game session state
 */
export interface GameSessionState {
  /** Current scene ID */
  currentScene: string;
  /** Previous scene ID (for back navigation) */
  previousScene: string | null;
  /** Is the game paused */
  isPaused: boolean;
  /** Is debug mode enabled */
  debugMode: boolean;
  /** Game session start time */
  sessionStartTime: number;
  /** Total play time in milliseconds */
  totalPlayTime: number;
}

/**
 * Combat state for tracking active combat
 */
export interface CombatState {
  /** Is player in combat */
  inCombat: boolean;
  /** Current combo count */
  comboCount: number;
  /** Time of last hit for combo tracking */
  lastHitTime: number;
  /** IDs of enemies in current encounter */
  activeEnemies: string[];
}

/**
 * Complete game state
 */
export interface GameState {
  player: PlayerState;
  session: GameSessionState;
  combat: CombatState;
}

/**
 * Save data structure (subset of game state that persists)
 */
export interface SaveData {
  version: number;
  timestamp: number;
  player: PlayerState;
  lastScene: string;
  totalPlayTime: number;
}

/**
 * Default player state for new games
 */
export const DEFAULT_PLAYER_STATE: PlayerState = {
  id: 'ichigo',
  name: 'Ichigo Kurosaki',
  level: 1,
  xp: 0,
  xpToNextLevel: 100,
  unlockedAbilities: ['basic-slash', 'flash-step'],
  inventory: [],
};

/**
 * Default session state
 */
export const DEFAULT_SESSION_STATE: GameSessionState = {
  currentScene: 'test',
  previousScene: null,
  isPaused: false,
  debugMode: false,
  sessionStartTime: Date.now(),
  totalPlayTime: 0,
};

/**
 * Default combat state
 */
export const DEFAULT_COMBAT_STATE: CombatState = {
  inCombat: false,
  comboCount: 0,
  lastHitTime: 0,
  activeEnemies: [],
};
