/**
 * Type-safe game event definitions for the event bus system.
 * All cross-system communication should use these event types.
 */

/**
 * Map of all game events with their payload types.
 * Add new events here as the game grows.
 */
export type GameEventMap = {
  // Character events
  'character:damaged': {
    target: string;
    damage: number;
    source: string;
    currentHealth: number;
    maxHealth: number;
  };
  'character:healed': {
    target: string;
    amount: number;
    currentHealth: number;
    maxHealth: number;
  };
  'character:died': {
    characterId: string;
    killedBy: string;
  };
  'character:spawned': {
    characterId: string;
    x: number;
    y: number;
  };

  // Combat events
  'combat:attack-started': {
    attackerId: string;
    abilityId: string;
  };
  'combat:attack-hit': {
    attackerId: string;
    targetId: string;
    damage: number;
    abilityId: string;
  };
  'combat:combo-started': {
    characterId: string;
    comboStep: number;
  };
  'combat:combo-ended': {
    characterId: string;
    totalHits: number;
  };

  // Ability events
  'ability:used': {
    abilityId: string;
    userId: string;
    direction: string;
  };
  'ability:cooldown-started': {
    abilityId: string;
    userId: string;
    cooldownMs: number;
  };
  'ability:cooldown-ended': {
    abilityId: string;
    userId: string;
  };
  'ability:projectile-spawned': {
    abilityId: string;
    userId: string;
    x: number;
    y: number;
  };

  // Scene events
  'scene:transition-start': {
    from: string;
    to: string;
  };
  'scene:transition-complete': {
    from: string;
    to: string;
  };
  'scene:loaded': {
    sceneId: string;
  };

  // Game state events
  'game:paused': Record<string, never>;
  'game:resumed': Record<string, never>;
  'game:started': Record<string, never>;
  'game:over': {
    reason: 'player-died' | 'victory' | 'quit';
  };

  // Player progression events
  'player:level-up': {
    playerId: string;
    newLevel: number;
  };
  'player:xp-gained': {
    playerId: string;
    amount: number;
    total: number;
  };
};

/**
 * Event names as string literals for type safety
 */
export type GameEventName = keyof GameEventMap;

/**
 * Extract payload type for a specific event
 */
export type GameEventPayload<K extends GameEventName> = GameEventMap[K];
