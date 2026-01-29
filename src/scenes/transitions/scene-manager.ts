import { Engine, Scene, FadeInOut, Color } from 'excalibur';
import { eventBus } from '../../core/events/event-bus';
import { SceneTransitionData } from '../base/game-scene';

/**
 * Scene registration info
 */
interface SceneRegistration {
  name: string;
  scene: typeof Scene;
  preload?: () => Promise<void>;
}

/**
 * Centralized scene management.
 * Use this to dynamically register and manage scenes.
 *
 * @example
 * // Register scenes
 * SceneManager.register('battle', BattleScene);
 * SceneManager.register('shop', ShopScene);
 *
 * // Initialize with engine
 * SceneManager.initialize(engine);
 *
 * // Transition
 * SceneManager.goTo(engine, 'battle', { enemyId: 'hollow' });
 */
export class SceneManager {
  private static registrations: Map<string, SceneRegistration> = new Map();
  private static currentScene: string = '';
  private static sceneHistory: string[] = [];
  private static maxHistoryLength = 10;

  /**
   * Register a scene
   */
  static register(
    name: string,
    sceneClass: typeof Scene,
    preload?: () => Promise<void>
  ): void {
    this.registrations.set(name, {
      name,
      scene: sceneClass,
      preload,
    });
  }

  /**
   * Initialize scene manager with engine.
   * Adds all registered scenes to the engine.
   */
  static initialize(engine: Engine): void {
    for (const [name, registration] of this.registrations) {
      engine.addScene(name, registration.scene);
    }
  }

  /**
   * Add scenes directly from a map (for use with Engine constructor)
   */
  static getScenesMap(): Record<string, typeof Scene> {
    const scenes: Record<string, typeof Scene> = {};
    for (const [name, registration] of this.registrations) {
      scenes[name] = registration.scene;
    }
    return scenes;
  }

  /**
   * Go to a scene with optional transition data
   */
  static async goTo(
    engine: Engine,
    sceneName: string,
    data?: SceneTransitionData,
    options?: {
      fadeColor?: Color;
      fadeDuration?: number;
      skipPreload?: boolean;
    }
  ): Promise<void> {
    const registration = this.registrations.get(sceneName);
    if (!registration) {
      console.error(`[SceneManager] Unknown scene: ${sceneName}`);
      return;
    }

    const fromScene = this.currentScene;
    const fadeColor = options?.fadeColor ?? Color.Black;
    const fadeDuration = options?.fadeDuration ?? 300;

    // Emit transition start event
    eventBus.emit('scene:transition-start', {
      from: fromScene,
      to: sceneName,
    });

    // Run preload if available
    if (!options?.skipPreload && registration.preload) {
      try {
        await registration.preload();
      } catch (error) {
        console.error(`[SceneManager] Preload failed for ${sceneName}:`, error);
      }
    }

    // Update history
    if (this.currentScene) {
      this.sceneHistory.push(this.currentScene);
      if (this.sceneHistory.length > this.maxHistoryLength) {
        this.sceneHistory.shift();
      }
    }

    // Update current scene
    this.currentScene = sceneName;

    // Perform transition
    await engine.goToScene(sceneName, {
      sceneActivationData: data,
      destinationIn: new FadeInOut({
        duration: fadeDuration,
        direction: 'in',
        color: fadeColor,
      }),
      sourceOut: new FadeInOut({
        duration: fadeDuration,
        direction: 'out',
        color: fadeColor,
      }),
    });

    // Emit transition complete event
    eventBus.emit('scene:transition-complete', {
      from: fromScene,
      to: sceneName,
    });
  }

  /**
   * Go back to the previous scene
   */
  static goBack(engine: Engine, data?: SceneTransitionData): void {
    const previousScene = this.sceneHistory.pop();
    if (previousScene) {
      this.goTo(engine, previousScene, {
        ...data,
        fromScene: this.currentScene,
      });
    } else {
      console.warn('[SceneManager] No previous scene in history');
    }
  }

  /**
   * Get the current scene name
   */
  static getCurrentScene(): string {
    return this.currentScene;
  }

  /**
   * Get the scene history
   */
  static getHistory(): readonly string[] {
    return this.sceneHistory;
  }

  /**
   * Check if a scene is registered
   */
  static hasScene(name: string): boolean {
    return this.registrations.has(name);
  }

  /**
   * Get all registered scene names
   */
  static getSceneNames(): string[] {
    return Array.from(this.registrations.keys());
  }

  /**
   * Clear all registrations (for testing)
   */
  static clear(): void {
    this.registrations.clear();
    this.sceneHistory = [];
    this.currentScene = '';
  }
}
