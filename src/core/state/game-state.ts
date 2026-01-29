import { eventBus } from '../events/event-bus';
import {
  GameState,
  PlayerState,
  GameSessionState,
  CombatState,
  SaveData,
  DEFAULT_PLAYER_STATE,
  DEFAULT_SESSION_STATE,
  DEFAULT_COMBAT_STATE,
} from '../../types/state-types';

const SAVE_KEY = 'bleach-rpg-save';
const SAVE_VERSION = 1;

/**
 * Global game state manager.
 * Provides centralized state management with save/load functionality.
 *
 * @example
 * // Get current state
 * const player = gameState.getPlayer();
 *
 * // Update state
 * gameState.updatePlayer({ xp: player.xp + 50 });
 *
 * // Subscribe to state changes
 * gameState.onStateChange((state) => console.log('State updated', state));
 */
class GameStateManager {
  private state: GameState;
  private stateChangeListeners: Array<(state: GameState) => void> = [];
  private autoSaveInterval: number | null = null;

  constructor() {
    this.state = this.getDefaultState();
  }

  /**
   * Get the default game state
   */
  private getDefaultState(): GameState {
    return {
      player: { ...DEFAULT_PLAYER_STATE },
      session: { ...DEFAULT_SESSION_STATE },
      combat: { ...DEFAULT_COMBAT_STATE },
    };
  }

  /**
   * Initialize the state manager (call once at game start)
   */
  initialize(options?: { debugMode?: boolean; autoSave?: boolean }): void {
    if (options?.debugMode) {
      this.state.session.debugMode = true;
      eventBus.setDebugMode(true);
    }

    if (options?.autoSave) {
      this.startAutoSave();
    }

    // Set up event bus listeners
    this.setupEventListeners();

    console.log('[GameState] Initialized');
  }

  /**
   * Set up event bus listeners for automatic state updates
   */
  private setupEventListeners(): void {
    // Track combat state
    eventBus.on('character:died', (payload) => {
      if (payload.characterId === this.state.player.id) {
        eventBus.emit('game:over', { reason: 'player-died' });
      }
    });

    eventBus.on('player:xp-gained', (payload) => {
      this.updatePlayer({ xp: payload.total });
      this.checkLevelUp();
    });

    eventBus.on('scene:transition-complete', (payload) => {
      this.updateSession({
        currentScene: payload.to,
        previousScene: payload.from,
      });
    });

    eventBus.on('game:paused', () => {
      this.updateSession({ isPaused: true });
    });

    eventBus.on('game:resumed', () => {
      this.updateSession({ isPaused: false });
    });
  }

  /**
   * Check if player should level up
   */
  private checkLevelUp(): void {
    const player = this.state.player;
    if (player.xp >= player.xpToNextLevel) {
      const newLevel = player.level + 1;
      const remainingXp = player.xp - player.xpToNextLevel;
      const newXpToNext = Math.floor(player.xpToNextLevel * 1.5);

      this.updatePlayer({
        level: newLevel,
        xp: remainingXp,
        xpToNextLevel: newXpToNext,
      });

      eventBus.emit('player:level-up', {
        playerId: player.id,
        newLevel,
      });
    }
  }

  // === State Getters ===

  /**
   * Get the complete game state (read-only copy)
   */
  getState(): Readonly<GameState> {
    return this.state;
  }

  /**
   * Get player state
   */
  getPlayer(): Readonly<PlayerState> {
    return this.state.player;
  }

  /**
   * Get session state
   */
  getSession(): Readonly<GameSessionState> {
    return this.state.session;
  }

  /**
   * Get combat state
   */
  getCombat(): Readonly<CombatState> {
    return this.state.combat;
  }

  // === State Setters ===

  /**
   * Update player state (partial update)
   */
  updatePlayer(updates: Partial<PlayerState>): void {
    this.state.player = { ...this.state.player, ...updates };
    this.notifyStateChange();
  }

  /**
   * Update session state (partial update)
   */
  updateSession(updates: Partial<GameSessionState>): void {
    this.state.session = { ...this.state.session, ...updates };
    this.notifyStateChange();
  }

  /**
   * Update combat state (partial update)
   */
  updateCombat(updates: Partial<CombatState>): void {
    this.state.combat = { ...this.state.combat, ...updates };
    this.notifyStateChange();
  }

  /**
   * Unlock a new ability for the player
   */
  unlockAbility(abilityId: string): boolean {
    if (this.state.player.unlockedAbilities.includes(abilityId)) {
      return false; // Already unlocked
    }

    this.updatePlayer({
      unlockedAbilities: [...this.state.player.unlockedAbilities, abilityId],
    });
    return true;
  }

  /**
   * Add item to inventory
   */
  addToInventory(itemId: string): void {
    this.updatePlayer({
      inventory: [...this.state.player.inventory, itemId],
    });
  }

  // === State Change Subscription ===

  /**
   * Subscribe to state changes
   * @returns Unsubscribe function
   */
  onStateChange(listener: (state: GameState) => void): () => void {
    this.stateChangeListeners.push(listener);
    return () => {
      const index = this.stateChangeListeners.indexOf(listener);
      if (index !== -1) {
        this.stateChangeListeners.splice(index, 1);
      }
    };
  }

  /**
   * Notify all listeners of state change
   */
  private notifyStateChange(): void {
    for (const listener of this.stateChangeListeners) {
      try {
        listener(this.state);
      } catch (error) {
        console.error('[GameState] Error in state change listener:', error);
      }
    }
  }

  // === Save/Load ===

  /**
   * Save game to local storage
   */
  save(): boolean {
    try {
      const saveData: SaveData = {
        version: SAVE_VERSION,
        timestamp: Date.now(),
        player: this.state.player,
        lastScene: this.state.session.currentScene,
        totalPlayTime:
          this.state.session.totalPlayTime +
          (Date.now() - this.state.session.sessionStartTime),
      };

      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
      console.log('[GameState] Game saved');
      return true;
    } catch (error) {
      console.error('[GameState] Failed to save:', error);
      return false;
    }
  }

  /**
   * Load game from local storage
   */
  load(): boolean {
    try {
      const savedJson = localStorage.getItem(SAVE_KEY);
      if (!savedJson) {
        console.log('[GameState] No save data found');
        return false;
      }

      const saveData: SaveData = JSON.parse(savedJson);

      // Version migration could go here
      if (saveData.version !== SAVE_VERSION) {
        console.warn(
          `[GameState] Save version mismatch: ${saveData.version} vs ${SAVE_VERSION}`
        );
      }

      this.state.player = saveData.player;
      this.state.session.totalPlayTime = saveData.totalPlayTime;
      this.state.session.sessionStartTime = Date.now();

      this.notifyStateChange();
      console.log('[GameState] Game loaded');
      return true;
    } catch (error) {
      console.error('[GameState] Failed to load:', error);
      return false;
    }
  }

  /**
   * Check if save data exists
   */
  hasSaveData(): boolean {
    return localStorage.getItem(SAVE_KEY) !== null;
  }

  /**
   * Delete save data
   */
  deleteSave(): void {
    localStorage.removeItem(SAVE_KEY);
    console.log('[GameState] Save data deleted');
  }

  /**
   * Reset to default state
   */
  reset(): void {
    this.state = this.getDefaultState();
    this.notifyStateChange();
    console.log('[GameState] State reset to defaults');
  }

  // === Auto Save ===

  /**
   * Start auto-save interval (every 30 seconds)
   */
  startAutoSave(intervalMs = 30000): void {
    if (this.autoSaveInterval !== null) {
      return;
    }

    this.autoSaveInterval = window.setInterval(() => {
      if (!this.state.session.isPaused) {
        this.save();
      }
    }, intervalMs);
  }

  /**
   * Stop auto-save interval
   */
  stopAutoSave(): void {
    if (this.autoSaveInterval !== null) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
    }
  }
}

/**
 * Singleton instance of the game state manager.
 * Import this to access/update game state from anywhere.
 */
export const gameState = new GameStateManager();

/**
 * Re-export the class for testing/mocking purposes
 */
export { GameStateManager };
