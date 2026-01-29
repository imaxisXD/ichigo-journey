import {
  ScreenElement,
  Color,
  Text,
  Font,
  FontUnit,
  vec,
  Engine,
  ExcaliburGraphicsContext,
} from 'excalibur';
import { eventBus } from '../../core/events/event-bus';
import { CombatActor } from '../../actors/base/combat-actor';

// Pre-create font once (expensive to create)
const HEALTH_FONT = new Font({
  size: 24,
  unit: FontUnit.Px,
  family: 'Arial, sans-serif',
  color: Color.White,
  shadow: {
    offset: vec(2, 2),
    color: Color.Black,
  },
});

/**
 * Health bar configuration
 */
export interface HealthBarConfig {
  x: number;
  y: number;
  width?: number;
  height?: number;
  showText?: boolean;
  backgroundColor?: string;
  fillColor?: string;
  lowHealthColor?: string;
  textColor?: string;
}

/**
 * OPTIMIZED UI Health bar component.
 * Uses onPostDraw for dynamic rectangles instead of recreating Rectangle objects.
 *
 * Performance improvements:
 * - Uses onPostDraw instead of Rectangle rasters (no GPU texture re-uploads)
 * - Caches Font object instead of recreating each update
 * - Only updates text when health actually changes
 */
export class HealthBar extends ScreenElement {
  private target: CombatActor | null;
  private barWidth: number;
  private barHeight: number;
  private showText: boolean;
  private backgroundColor: Color;
  private fillColor: Color;
  private lowHealthColor: Color;
  private lowHealthThreshold = 0.25;

  private textElement: ScreenElement | null = null;
  private unsubscribers: Array<() => void> = [];

  private currentHealth = 0;
  private maxHealth = 0;
  private lastDisplayedHealth = -1; // Track to avoid unnecessary text updates
  private flashOpacity = 1;

  constructor(target: CombatActor | null, config: HealthBarConfig) {
    super({
      x: config.x,
      y: config.y,
      z: 900,
    });

    this.target = target;
    this.barWidth = config.width ?? 400;
    this.barHeight = config.height ?? 32;
    this.showText = config.showText ?? true;
    this.backgroundColor = Color.fromHex(config.backgroundColor ?? '#333333');
    this.fillColor = Color.fromHex(config.fillColor ?? '#5cb85c');
    this.lowHealthColor = Color.fromHex(config.lowHealthColor ?? '#d9534f');
  }

  override onInitialize(engine: Engine): void {
    this.setupGraphics();
    this.subscribeToEvents();

    // Initial update
    if (this.target) {
      const health = this.target.getHealth();
      if (health) {
        this.currentHealth = health.health;
        this.maxHealth = health.max;
        this.updateText();
      }
    }
  }

  /**
   * OPTIMIZED: Use onPostDraw for rectangles instead of Rectangle rasters.
   * This avoids GPU texture re-uploads when health changes.
   */
  private setupGraphics(): void {
    // Draw background and fill bar using onPostDraw (no texture uploads)
    this.graphics.onPostDraw = (gfx: ExcaliburGraphicsContext) => {
      // Background
      gfx.drawRectangle(vec(0, 0), this.barWidth, this.barHeight, this.backgroundColor);

      // Calculate fill
      const percent = this.maxHealth > 0 ? this.currentHealth / this.maxHealth : 0;
      const fillWidth = Math.max(0, (this.barWidth - 4) * percent);
      const isLowHealth = percent <= this.lowHealthThreshold;
      const fillColorWithOpacity = (isLowHealth ? this.lowHealthColor : this.fillColor).clone();
      fillColorWithOpacity.a = this.flashOpacity;

      // Fill bar
      gfx.drawRectangle(vec(2, 2), fillWidth, this.barHeight - 4, fillColorWithOpacity);
    };

    // Text element (only if showing text)
    if (this.showText) {
      this.textElement = new ScreenElement({
        x: this.barWidth / 2,
        y: this.barHeight / 2,
        z: 903,
      });
      this.textElement.graphics.use(new Text({ text: '100 / 100', font: HEALTH_FONT }));
      this.textElement.graphics.anchor = vec(0.5, 0.5);
      this.addChild(this.textElement);
    }
  }

  private subscribeToEvents(): void {
    // Listen for damage events
    const damageUnsub = eventBus.on('character:damaged', (payload) => {
      if (this.target && payload.target === this.target.name) {
        this.currentHealth = payload.currentHealth;
        this.maxHealth = payload.maxHealth;
        this.updateText();
        this.flashOnDamage();
      }
    });
    this.unsubscribers.push(damageUnsub);

    // Listen for heal events
    const healUnsub = eventBus.on('character:healed', (payload) => {
      if (this.target && payload.target === this.target.name) {
        this.currentHealth = payload.currentHealth;
        this.maxHealth = payload.maxHealth;
        this.updateText();
      }
    });
    this.unsubscribers.push(healUnsub);
  }

  /**
   * OPTIMIZED: Only update text when health value actually changes.
   */
  private updateText(): void {
    const displayHealth = Math.ceil(this.currentHealth);

    // Only update text if value changed (avoid unnecessary text rendering)
    if (this.textElement && this.showText && displayHealth !== this.lastDisplayedHealth) {
      this.lastDisplayedHealth = displayHealth;
      this.textElement.graphics.use(
        new Text({
          text: `${displayHealth} / ${this.maxHealth}`,
          font: HEALTH_FONT,
        })
      );
    }
  }

  private flashOnDamage(): void {
    // Flash the bar by changing opacity
    this.flashOpacity = 0.5;

    setTimeout(() => {
      this.flashOpacity = 1;
    }, 100);
  }

  /**
   * Set a new target to track
   */
  setTarget(target: CombatActor): void {
    this.target = target;
    const health = target.getHealth();
    if (health) {
      this.currentHealth = health.health;
      this.maxHealth = health.max;
      this.lastDisplayedHealth = -1; // Force text update
      this.updateText();
    }
  }

  /**
   * Manually set health values (for non-event-driven updates)
   */
  setHealthValues(current: number, max: number): void {
    this.currentHealth = current;
    this.maxHealth = max;
    this.lastDisplayedHealth = -1; // Force text update
    this.updateText();
  }

  override onPreKill(): void {
    // Clean up subscriptions
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
  }
}
