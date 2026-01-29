import { GameEventName, GameEventPayload } from './game-events';

/**
 * Event handler function type
 */
type EventHandler<K extends GameEventName> = (payload: GameEventPayload<K>) => void;

/**
 * Subscription entry for internal tracking
 */
interface Subscription {
  id: number;
  event: GameEventName;
  handler: EventHandler<GameEventName>;
}

/**
 * Global event bus for decoupled cross-system communication.
 * Uses type-safe events defined in game-events.ts.
 *
 * @example
 * // Subscribe to an event
 * const unsubscribe = eventBus.on('character:damaged', (payload) => {
 *   console.log(`${payload.target} took ${payload.damage} damage`);
 * });
 *
 * // Emit an event
 * eventBus.emit('character:damaged', {
 *   target: 'player',
 *   damage: 10,
 *   source: 'hollow',
 *   currentHealth: 90,
 *   maxHealth: 100,
 * });
 *
 * // Unsubscribe when done
 * unsubscribe();
 */
class GameEventBus {
  private subscriptions: Map<GameEventName, Subscription[]> = new Map();
  private nextId = 0;
  private debugMode = false;

  /**
   * Enable or disable debug logging for events
   */
  setDebugMode(enabled: boolean): void {
    this.debugMode = enabled;
  }

  /**
   * Subscribe to an event
   * @param event The event name to subscribe to
   * @param handler The handler function to call when the event is emitted
   * @returns Unsubscribe function - call to remove the subscription
   */
  on<K extends GameEventName>(
    event: K,
    handler: EventHandler<K>
  ): () => void {
    const id = this.nextId++;
    const subscription: Subscription = {
      id,
      event,
      handler: handler as EventHandler<GameEventName>,
    };

    const subscribers = this.subscriptions.get(event) ?? [];
    subscribers.push(subscription);
    this.subscriptions.set(event, subscribers);

    if (this.debugMode) {
      console.log(`[EventBus] Subscribed to "${event}" (id: ${id})`);
    }

    // Return unsubscribe function
    return () => {
      this.off(event, id);
    };
  }

  /**
   * Subscribe to an event for one-time only
   * @param event The event name to subscribe to
   * @param handler The handler function to call when the event is emitted
   * @returns Unsubscribe function - call to remove the subscription early
   */
  once<K extends GameEventName>(
    event: K,
    handler: EventHandler<K>
  ): () => void {
    const unsubscribe = this.on(event, (payload) => {
      unsubscribe();
      handler(payload);
    });
    return unsubscribe;
  }

  /**
   * Emit an event to all subscribers
   * @param event The event name to emit
   * @param payload The event payload data
   */
  emit<K extends GameEventName>(event: K, payload: GameEventPayload<K>): void {
    const subscribers = this.subscriptions.get(event);

    if (this.debugMode) {
      console.log(`[EventBus] Emitting "${event}"`, payload);
    }

    if (!subscribers || subscribers.length === 0) {
      return;
    }

    // Call all handlers (use slice to avoid mutation issues if handlers unsubscribe)
    for (const subscription of subscribers.slice()) {
      try {
        subscription.handler(payload);
      } catch (error) {
        console.error(`[EventBus] Error in handler for "${event}":`, error);
      }
    }
  }

  /**
   * Remove a subscription by ID
   */
  private off(event: GameEventName, id: number): void {
    const subscribers = this.subscriptions.get(event);
    if (!subscribers) return;

    const index = subscribers.findIndex((sub) => sub.id === id);
    if (index !== -1) {
      subscribers.splice(index, 1);
      if (this.debugMode) {
        console.log(`[EventBus] Unsubscribed from "${event}" (id: ${id})`);
      }
    }
  }

  /**
   * Remove all subscribers for an event (or all events if no event specified)
   */
  clear(event?: GameEventName): void {
    if (event) {
      this.subscriptions.delete(event);
    } else {
      this.subscriptions.clear();
    }
    if (this.debugMode) {
      console.log(`[EventBus] Cleared ${event ?? 'all'} subscriptions`);
    }
  }

  /**
   * Get the number of subscribers for an event
   */
  subscriberCount(event: GameEventName): number {
    return this.subscriptions.get(event)?.length ?? 0;
  }
}

/**
 * Singleton instance of the event bus.
 * Import this to subscribe/emit events from anywhere in the codebase.
 */
export const eventBus = new GameEventBus();

/**
 * Re-export the class for testing/mocking purposes
 */
export { GameEventBus };
