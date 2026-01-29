import {
  Scene,
  Engine,
  SceneActivationContext,
  Color,
  ScreenElement,
  Rectangle,
  Text,
  Font,
  FontUnit,
  vec,
} from 'excalibur';
import { GAME_CONFIG } from '../../config/constants';

/**
 * Loading scene data
 */
export interface LoadingSceneData {
  /** Scene to transition to after loading */
  targetScene: string;
  /** Data to pass to the target scene */
  targetSceneData?: Record<string, unknown>;
  /** Resources to load (for display purposes) */
  resourceNames?: string[];
}

/**
 * Loading scene with progress bar.
 * Use this for async resource loading between scenes.
 *
 * @example
 * // Transition to loading scene
 * engine.goToScene('loading', {
 *   sceneActivationData: {
 *     targetScene: 'battle',
 *     resourceNames: ['enemy-sprites', 'battle-music'],
 *   }
 * });
 */
export class LoadingScene extends Scene {
  private progressBar: ScreenElement | null = null;
  private progressFill: ScreenElement | null = null;
  private statusText: ScreenElement | null = null;
  private targetScene = '';
  private targetSceneData: Record<string, unknown> = {};
  private progress = 0;

  private barWidth = 800;
  private barHeight = 40;

  override onInitialize(engine: Engine): void {
    engine.backgroundColor = Color.Black;
    this.createUI();
  }

  private createUI(): void {
    const centerX = GAME_CONFIG.WIDTH / 2;
    const centerY = GAME_CONFIG.HEIGHT / 2;

    const font = new Font({
      size: 36,
      unit: FontUnit.Px,
      family: 'Arial, sans-serif',
      color: Color.White,
    });

    // Title
    const title = new ScreenElement({
      x: centerX,
      y: centerY - 120,
      z: 1000,
    });
    title.graphics.use(new Text({ text: 'LOADING', font }));
    title.graphics.anchor = vec(0.5, 0.5);
    this.add(title);

    // Progress bar background
    this.progressBar = new ScreenElement({
      x: centerX - this.barWidth / 2,
      y: centerY - this.barHeight / 2,
      z: 999,
    });
    this.progressBar.graphics.use(
      new Rectangle({
        width: this.barWidth,
        height: this.barHeight,
        color: Color.fromRGBString('rgba(255,255,255,0.2)'),
      })
    );
    this.progressBar.graphics.anchor = vec(0, 0);
    this.add(this.progressBar);

    // Progress bar fill
    this.progressFill = new ScreenElement({
      x: centerX - this.barWidth / 2,
      y: centerY - this.barHeight / 2,
      z: 1000,
    });
    this.progressFill.graphics.use(
      new Rectangle({
        width: 1, // Will be updated
        height: this.barHeight,
        color: Color.fromHex('#00bcd4'),
      })
    );
    this.progressFill.graphics.anchor = vec(0, 0);
    this.add(this.progressFill);

    // Status text
    this.statusText = new ScreenElement({
      x: centerX,
      y: centerY + 60,
      z: 1000,
    });
    this.statusText.graphics.use(new Text({ text: 'Preparing...', font }));
    this.statusText.graphics.anchor = vec(0.5, 0.5);
    this.add(this.statusText);
  }

  override onActivate(context: SceneActivationContext<LoadingSceneData>): void {
    const data = context.data;
    if (!data?.targetScene) {
      console.error('[LoadingScene] No target scene specified');
      return;
    }

    this.targetScene = data.targetScene;
    this.targetSceneData = data.targetSceneData ?? {};
    this.progress = 0;

    // Start loading process
    this.startLoading(context.engine);
  }

  /**
   * Start the loading process.
   * Override this method to add custom loading logic.
   */
  protected async startLoading(engine: Engine): Promise<void> {
    // Simulate loading with progress updates
    // In real implementation, this would load actual resources
    const steps = 5;

    for (let i = 1; i <= steps; i++) {
      await this.simulateLoadStep(i, steps);
    }

    // Complete
    this.onLoadComplete(engine);
  }

  /**
   * Simulate a loading step (for demo purposes)
   */
  private async simulateLoadStep(step: number, total: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        this.setProgress(step / total);
        resolve();
      }, 100);
    });
  }

  /**
   * Update the progress display
   */
  protected setProgress(percent: number): void {
    this.progress = Math.max(0, Math.min(1, percent));

    // Update fill bar
    if (this.progressFill) {
      this.progressFill.graphics.use(
        new Rectangle({
          width: Math.floor(this.barWidth * this.progress),
          height: this.barHeight,
          color: Color.fromHex('#00bcd4'),
        })
      );
    }
  }

  /**
   * Update the status text
   */
  protected setStatus(text: string): void {
    const font = new Font({
      size: 36,
      unit: FontUnit.Px,
      family: 'Arial, sans-serif',
      color: Color.White,
    });

    if (this.statusText) {
      this.statusText.graphics.use(new Text({ text, font }));
    }
  }

  /**
   * Called when loading completes
   */
  protected onLoadComplete(engine: Engine): void {
    this.setStatus('Complete!');
    this.setProgress(1);

    // Transition to target scene
    setTimeout(() => {
      engine.goToScene(this.targetScene, {
        sceneActivationData: this.targetSceneData,
      });
    }, 300);
  }

  override onDeactivate(): void {
    // Reset state
    this.progress = 0;
    this.targetScene = '';
    this.targetSceneData = {};
  }
}
