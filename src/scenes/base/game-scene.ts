import {
  Scene,
  Engine,
  SceneActivationContext,
  FadeInOut,
  Color,
  Timer,
} from 'excalibur';
import { eventBus } from '../../core/events/event-bus';
import { gameState } from '../../core/state/game-state';

/**
 * Data that can be passed during scene transitions
 */
export interface SceneTransitionData {
  /** Player spawn position */
  spawnX?: number;
  spawnY?: number;
  /** Selected character for player scenes */
  characterId?: string;
  characterName?: string;
  characterPath?: string;
  /** Previous scene ID */
  fromScene?: string;
  /** Custom data */
  [key: string]: unknown;
}

/**
 * Base scene class with common functionality.
 * Extend this for all game scenes.
 *
 * @example
 * class BattleScene extends GameScene {
 *   onInitialize(engine: Engine): void {
 *     super.onInitialize(engine);
 *     // Custom initialization
 *   }
 * }
 */
export abstract class GameScene extends Scene {
  protected sceneId: string;
  private unsubscribers: Array<() => void> = [];

  constructor(sceneId: string) {
    super();
    this.sceneId = sceneId;
  }

  /**
   * Called once when scene is first loaded
   */
  override onInitialize(engine: Engine): void {
    // Subscribe to common events
    this.subscribeToEvents();

    // Emit loaded event
    eventBus.emit('scene:loaded', { sceneId: this.sceneId });
  }

  /**
   * Set up event subscriptions.
   * Override to add custom subscriptions.
   */
  protected subscribeToEvents(): void {
    // Pause handling
    const pauseUnsub = eventBus.on('game:paused', () => {
      this.onPause();
    });
    this.unsubscribers.push(pauseUnsub);

    const resumeUnsub = eventBus.on('game:resumed', () => {
      this.onResume();
    });
    this.unsubscribers.push(resumeUnsub);
  }

  /**
   * Called each time the scene is entered
   */
  override onActivate(context: SceneActivationContext<SceneTransitionData>): void {
    const previousScene = (context.previousScene as { sceneId?: string })?.sceneId ?? null;

    // Update game state
    gameState.updateSession({
      currentScene: this.sceneId,
      previousScene,
    });

    // Handle transition data
    if (context.data) {
      this.handleActivationData(context.data);
    }

    // Set up camera defaults
    this.setupCamera(context.engine);
  }

  /**
   * Override to handle custom activation data
   */
  protected handleActivationData(data: SceneTransitionData): void {
    // Default: no-op
  }

  /**
   * Set up default camera behavior
   */
  protected setupCamera(engine: Engine): void {
    // Default camera setup - subclasses can override
    this.camera.zoom = 1;
  }

  /**
   * Called each time the scene is exited
   */
  override onDeactivate(context: SceneActivationContext): void {
    // Clean up scene-specific resources
    this.onSceneCleanup();
  }

  /**
   * Override for scene cleanup logic
   */
  protected onSceneCleanup(): void {
    // Default: no-op
  }

  /**
   * Called when game is paused
   */
  protected onPause(): void {
    // Default: no-op - override in subclasses
  }

  /**
   * Called when game is resumed
   */
  protected onResume(): void {
    // Default: no-op - override in subclasses
  }

  /**
   * Transition to another scene with fade effect
   */
  protected transitionTo(
    engine: Engine,
    sceneName: string,
    data?: SceneTransitionData,
    fadeColor: Color = Color.Black,
    fadeDuration = 300
  ): void {
    eventBus.emit('scene:transition-start', {
      from: this.sceneId,
      to: sceneName,
    });

    engine.goToScene(sceneName, {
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

    // Emit complete after transition
    const timer = new Timer({
      fcn: () => {
        eventBus.emit('scene:transition-complete', {
          from: this.sceneId,
          to: sceneName,
        });
      },
      interval: fadeDuration * 2,
      repeats: false,
    });
    this.add(timer);
    timer.start();
  }

  /**
   * Go back to previous scene
   */
  protected goBack(engine: Engine, data?: SceneTransitionData): void {
    const previousScene = gameState.getSession().previousScene;
    if (previousScene) {
      this.transitionTo(engine, previousScene, data);
    }
  }

  /**
   * Clean up all event subscriptions
   */
  protected cleanupSubscriptions(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
  }
}
