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
import { getAbilityConfig } from '../../config/abilities';
import { CombatActor } from '../../actors/base/combat-actor';

// Pre-create fonts once (expensive to create)
const KEY_FONT = new Font({
  size: 20,
  unit: FontUnit.Px,
  family: 'Arial, sans-serif',
  color: Color.White,
  shadow: {
    offset: vec(2, 2),
    color: Color.Black,
  },
});

const COOLDOWN_FONT = new Font({
  size: 28,
  unit: FontUnit.Px,
  family: 'Arial, sans-serif',
  color: Color.White,
  shadow: {
    offset: vec(2, 2),
    color: Color.Black,
  },
});

/**
 * Ability slot display configuration
 */
export interface AbilitySlotConfig {
  abilityId: string;
  keyLabel: string;
  slotIndex: number;
}

/**
 * Ability bar configuration
 */
export interface AbilityBarConfig {
  x: number;
  y: number;
  slotSize?: number;
  slotSpacing?: number;
  slots: AbilitySlotConfig[];
}

/**
 * OPTIMIZED Individual ability slot UI element.
 * Uses onPostDraw instead of recreating Rectangle objects every frame.
 */
class AbilitySlot extends ScreenElement {
  private slotConfig: AbilitySlotConfig;
  private slotSize: number;
  private slotColor: Color;
  private cooldownText: ScreenElement | null = null;

  private maxCooldown = 0;
  private currentCooldown = 0;
  private lastDisplayedSeconds = -1; // Track to avoid unnecessary text updates

  constructor(config: AbilitySlotConfig, slotSize: number, x: number) {
    super({
      x,
      y: 0,
      z: 900,
    });

    this.slotConfig = config;
    this.slotSize = slotSize;

    // Get ability color
    const abilityConfig = getAbilityConfig(config.abilityId);
    this.slotColor = Color.fromHex(abilityConfig?.visuals.color ?? '#444444');
    this.maxCooldown = abilityConfig?.cooldown ?? 0;
  }

  override onInitialize(_engine: Engine): void {
    this.setupGraphics();
    this.subscribeToEvents();
  }

  /**
   * OPTIMIZED: Use onPostDraw for all rectangles.
   * This avoids creating thousands of objects per second during cooldown.
   */
  private setupGraphics(): void {
    // Draw slot background and cooldown overlay using onPostDraw
    this.graphics.onPostDraw = (gfx: ExcaliburGraphicsContext) => {
      // Background
      gfx.drawRectangle(vec(0, 0), this.slotSize, this.slotSize, this.slotColor);

      // Cooldown overlay (if on cooldown)
      if (this.currentCooldown > 0 && this.maxCooldown > 0) {
        const percent = this.currentCooldown / this.maxCooldown;
        const overlayHeight = this.slotSize * percent;
        gfx.drawRectangle(
          vec(0, 0),
          this.slotSize,
          overlayHeight,
          Color.fromRGBString('rgba(0,0,0,0.7)')
        );
      }
    };

    // Key label (bottom of slot) - static, create once
    const keyLabel = new ScreenElement({
      x: this.slotSize / 2,
      y: this.slotSize - 8,
      z: 903,
    });
    keyLabel.graphics.use(new Text({ text: this.slotConfig.keyLabel, font: KEY_FONT }));
    keyLabel.graphics.anchor = vec(0.5, 1);
    this.addChild(keyLabel);

    // Cooldown text (center of slot)
    this.cooldownText = new ScreenElement({
      x: this.slotSize / 2,
      y: this.slotSize / 2,
      z: 904,
    });
    this.cooldownText.graphics.use(new Text({ text: '', font: COOLDOWN_FONT }));
    this.cooldownText.graphics.anchor = vec(0.5, 0.5);
    this.addChild(this.cooldownText);
  }

  private subscribeToEvents(): void {
    eventBus.on('ability:cooldown-started', (payload) => {
      if (payload.abilityId === this.slotConfig.abilityId) {
        this.currentCooldown = payload.cooldownMs;
        this.maxCooldown = payload.cooldownMs;
        this.lastDisplayedSeconds = -1; // Force text update
        this.updateCooldownText();
      }
    });

    eventBus.on('ability:cooldown-ended', (payload) => {
      if (payload.abilityId === this.slotConfig.abilityId) {
        this.currentCooldown = 0;
        this.lastDisplayedSeconds = -1; // Force text update
        this.updateCooldownText();
      }
    });
  }

  /**
   * Update cooldown each frame.
   * OPTIMIZED: Only update text when the displayed seconds value changes.
   */
  updateCooldown(deltaMs: number): void {
    if (this.currentCooldown > 0) {
      this.currentCooldown = Math.max(0, this.currentCooldown - deltaMs);
      this.updateCooldownText();
    }
  }

  /**
   * OPTIMIZED: Only update text when seconds value changes.
   * This avoids creating new Text objects 60 times per second.
   */
  private updateCooldownText(): void {
    if (!this.cooldownText) return;

    const seconds = this.currentCooldown > 0 ? Math.ceil(this.currentCooldown / 1000) : 0;

    // Only update if the displayed value changed
    if (seconds !== this.lastDisplayedSeconds) {
      this.lastDisplayedSeconds = seconds;

      if (seconds > 0) {
        this.cooldownText.graphics.use(
          new Text({ text: seconds.toString(), font: COOLDOWN_FONT })
        );
      } else {
        this.cooldownText.graphics.use(new Text({ text: '', font: COOLDOWN_FONT }));
      }
    }
  }
}

/**
 * OPTIMIZED UI Ability bar component.
 * Displays ability slots with cooldown indicators.
 *
 * Performance improvements:
 * - Uses onPostDraw instead of Rectangle rasters
 * - Caches Font objects
 * - Only updates text when displayed value changes
 */
export class AbilityBar extends ScreenElement {
  private targetActor: CombatActor | null;
  private barConfig: AbilityBarConfig;
  private slotSize: number;
  private slotSpacing: number;
  private slots: AbilitySlot[] = [];

  constructor(target: CombatActor | null, config: AbilityBarConfig) {
    super({
      x: config.x,
      y: config.y,
      z: 900,
    });

    this.targetActor = target;
    this.barConfig = config;
    this.slotSize = config.slotSize ?? 80;
    this.slotSpacing = config.slotSpacing ?? 16;
  }

  override onInitialize(_engine: Engine): void {
    this.createSlots();
  }

  private createSlots(): void {
    for (let i = 0; i < this.barConfig.slots.length; i++) {
      const slotConfig = this.barConfig.slots[i];
      const x = i * (this.slotSize + this.slotSpacing);

      const slot = new AbilitySlot(slotConfig, this.slotSize, x);
      this.slots.push(slot);
      this.addChild(slot);
    }
  }

  override onPreUpdate(_engine: Engine, delta: number): void {
    // Update cooldowns each frame
    for (const slot of this.slots) {
      slot.updateCooldown(delta);
    }
  }

  /**
   * Get the target being tracked
   */
  getTarget(): CombatActor | null {
    return this.targetActor;
  }

  /**
   * Set a new target to track
   */
  setTarget(target: CombatActor): void {
    this.targetActor = target;
  }
}
