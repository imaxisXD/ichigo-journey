import {
  Actor,
  Color,
  Engine,
  ScreenElement,
  Text,
  Font,
  FontUnit,
  vec,
  Canvas,
  ExcaliburGraphicsContext,
} from 'excalibur';
import { GameScene, SceneTransitionData } from './base/game-scene';
import { Ichigo } from '../actors/player/ichigo';
import { GAME_CONFIG } from '../config/constants';
import { HealthBar } from '../ui/components/health-bar';
import { AbilityBar } from '../ui/components/ability-bar';
import { eventBus } from '../core/events/event-bus';
import { createCharacterSpriteLoaderAsync, ichigoSpriteSheetLoader } from '../resources/sprites';
import type { SpriteSheetCharacterLoader } from '../resources/sprites';

// Chess board colors
const LIGHT_TILE = Color.fromHex('#d8d8d8');
const DARK_TILE = Color.fromHex('#c0c0c0');
const TILE_SIZE = GAME_CONFIG.TILE_SIZE;

// Pre-create fonts once (expensive to create)
const TITLE_FONT = new Font({
  size: 36,
  unit: FontUnit.Px,
  family: 'Arial, sans-serif',
  color: Color.White,
  shadow: {
    offset: vec(4, 4),
    color: Color.Black,
  },
});

const LABEL_FONT = new Font({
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
 * Test scene for development.
 * OPTIMIZED: Uses Canvas for background instead of thousands of actors.
 */
export class TestScene extends GameScene {
  private player: Ichigo | null = null;
  private healthBar: HealthBar | null = null;
  private abilityBar: AbilityBar | null = null;
  private fpsText: ScreenElement | null = null;
  private fpsUpdateTimer = 0;
  private selectedCharacterPath: string | null = null;

  constructor() {
    super('test');
  }

  protected override handleActivationData(data: SceneTransitionData): void {
    this.selectedCharacterPath = typeof data.characterPath === 'string' ? data.characterPath : null;

    // Handle spawn position from transition data
    if (this.player && data.spawnX !== undefined && data.spawnY !== undefined) {
      this.player.pos = vec(data.spawnX, data.spawnY);
    }
  }

  override onInitialize(engine: Engine): void {
    super.onInitialize(engine);

    engine.backgroundColor = LIGHT_TILE;

    // Create optimized chess background (single actor with Canvas)
    this.createOptimizedBackground();

    // Create HUD first (doesn't need player)
    this.createHUD();

    // Create FPS counter
    this.createFPSCounter();

    // Subscribe to game events
    this.setupGameEventListeners();

    // Load sprites and create player asynchronously
    this.initializePlayer(engine);

    console.log('=== Bleach RPG Test Scene ===');
    console.log('Resolution: ' + GAME_CONFIG.WIDTH + 'x' + GAME_CONFIG.HEIGHT);
    console.log('Using AI-generated sprite sheets from ichigo-sprite-creator');
  }

  /**
   * Load sprites and create the player asynchronously
   */
  private async initializePlayer(engine: Engine): Promise<void> {
    try {
      const spriteLoader: SpriteSheetCharacterLoader = this.selectedCharacterPath
        ? await createCharacterSpriteLoaderAsync(this.selectedCharacterPath)
        : ichigoSpriteSheetLoader;

      // Load sprite sheets
      if (!spriteLoader.isLoaded()) {
        console.log('[TestScene] Loading sprite sheets...');
        await spriteLoader.load();
        console.log('[TestScene] Sprite sheets loaded!');
      }

      // Create player with loaded sprites
      this.player = new Ichigo(spriteLoader, { x: 0, y: 0 });
      this.add(this.player);

      // Create game UI (needs player reference)
      this.createGameUI();

      console.log('[TestScene] Player initialized with sprite sheets');
    } catch (error) {
      console.error('[TestScene] Failed to load sprites:', error);
      // Fallback to placeholder if loading fails
      const { PlaceholderCharacterLoader } = await import('../resources/placeholder-sprites');
      const placeholderLoader = new PlaceholderCharacterLoader();
      placeholderLoader.markLoaded();
      this.player = new Ichigo(placeholderLoader, { x: 0, y: 0 });
      this.add(this.player);
      this.createGameUI();
      console.log('[TestScene] Using placeholder sprites (fallback)');
    }
  }

  /**
   * Create FPS counter display (top right corner)
   */
  private createFPSCounter(): void {
    // Stats background
    const statsBg = new ScreenElement({
      x: GAME_CONFIG.WIDTH - 220,
      y: 80,
      z: 1100,
    });
    statsBg.graphics.onPostDraw = (gfx: ExcaliburGraphicsContext) => {
      gfx.drawRectangle(vec(0, 0), 200, 110, Color.fromRGBString('rgba(0,0,0,0.8)'));
    };
    this.add(statsBg);

    // FPS text
    this.fpsText = new ScreenElement({
      x: GAME_CONFIG.WIDTH - 210,
      y: 88,
      z: 1101,
    });
    this.fpsText.graphics.use(new Text({ text: 'FPS: --\nActors: --', font: LABEL_FONT }));
    this.add(this.fpsText);
  }

  /**
   * Update FPS counter every 200ms
   */
  override onPreUpdate(engine: Engine, delta: number): void {
    this.fpsUpdateTimer += delta;

    // Update FPS display every 200ms (5 times per second)
    if (this.fpsUpdateTimer >= 200) {
      this.fpsUpdateTimer = 0;

      if (this.fpsText) {
        const fps = Math.round(engine.clock.fpsSampler.fps);
        const actorCount = this.actors.length;
        // Check if using WebGL
        const ctx = engine.graphicsContext;
        const isWebGL = ctx && 'gl' in ctx;
        this.fpsText.graphics.use(
          new Text({
            text: `FPS: ${fps}\nActors: ${actorCount}\n${isWebGL ? 'WebGL' : 'Canvas2D'}`,
            font: LABEL_FONT
          })
        );
      }
    }
  }

  /**
   * OPTIMIZED: Create background as a single Canvas graphic instead of 4800 actors.
   * Uses a smaller canvas (1024x1024) which is more GPU-friendly.
   * This reduces actor count from 4800 to 1, massive performance improvement.
   */
  private createOptimizedBackground(): void {
    // Use a smaller, power-of-2 texture size for better GPU performance
    // 1024x1024 is optimal for most GPUs and covers sufficient play area
    const worldWidth = 4096;
    const worldHeight = 4096;

    // Create a single actor with a Canvas graphic
    const background = new Actor({
      x: 0,
      y: 0,
      width: worldWidth,
      height: worldHeight,
      z: -100,
      anchor: vec(0.5, 0.5),
    });

    // Use Canvas to draw the chess pattern once
    const canvas = new Canvas({
      width: worldWidth,
      height: worldHeight,
      cache: true, // Cache the result - don't redraw every frame
      draw: (ctx: CanvasRenderingContext2D) => {
        const tilesX = Math.ceil(worldWidth / TILE_SIZE);
        const tilesY = Math.ceil(worldHeight / TILE_SIZE);

        for (let y = 0; y < tilesY; y++) {
          for (let x = 0; x < tilesX; x++) {
            const isLight = (x + y) % 2 === 0;
            ctx.fillStyle = isLight ? LIGHT_TILE.toHex() : DARK_TILE.toHex();
            ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          }
        }
      },
    });

    background.graphics.use(canvas);
    this.add(background);
  }

  private createHUD(): void {
    // Use pre-created fonts instead of creating new ones

    // === TOP LEFT CONTROLS PANEL ===
    const panelX = 20;
    const panelY = 20;
    const panelWidth = 440;
    const panelHeight = 220;

    // Use onPostDraw for static rectangles (more efficient than Rectangle raster)
    const panelBg = new ScreenElement({ x: panelX, y: panelY, z: 998 });
    panelBg.graphics.onPostDraw = (gfx: ExcaliburGraphicsContext) => {
      gfx.drawRectangle(vec(0, 0), panelWidth, panelHeight, Color.fromRGBString('rgba(0,0,0,0.75)'));
    };
    this.add(panelBg);

    const title = new ScreenElement({ x: panelX + 20, y: panelY + 16, z: 1000 });
    title.graphics.use(new Text({ text: 'CONTROLS', font: TITLE_FONT }));
    this.add(title);

    const controls = [
      'WASD / Arrows  -  Move',
      'J / Z  -  Attack (combo)',
      'K / X  -  Flash Step',
      'L / C  -  Getsuga Tensho',
    ];

    controls.forEach((text, i) => {
      const label = new ScreenElement({
        x: panelX + 20,
        y: panelY + 70 + i * 36,
        z: 1000
      });
      label.graphics.use(new Text({ text, font: LABEL_FONT }));
      this.add(label);
    });

    // === BOTTOM LEGEND BAR ===
    const legendY = GAME_CONFIG.HEIGHT - 90;
    const legendX = 20;
    const legendWidth = GAME_CONFIG.WIDTH - 40;
    const legendHeight = 70;

    const legendBg = new ScreenElement({ x: legendX, y: legendY, z: 998 });
    legendBg.graphics.onPostDraw = (gfx: ExcaliburGraphicsContext) => {
      gfx.drawRectangle(vec(0, 0), legendWidth, legendHeight, Color.fromRGBString('rgba(0,0,0,0.75)'));
    };
    this.add(legendBg);

    const legendItems = [
      { color: '#4a90d9', label: 'Idle' },
      { color: '#5cb85c', label: 'Walk' },
      { color: '#d9534f', label: 'Attack' },
      { color: '#f0ad4e', label: 'Dash' },
      { color: '#00bcd4', label: 'Special' },
    ];

    const itemSpacing = legendWidth / legendItems.length;
    legendItems.forEach((item, index) => {
      const x = legendX + 30 + index * itemSpacing;
      const itemColor = Color.fromHex(item.color);

      // Use onPostDraw for the color swatch
      const swatch = new ScreenElement({ x: x, y: legendY + 20, z: 1001 });
      swatch.graphics.onPostDraw = (gfx: ExcaliburGraphicsContext) => {
        gfx.drawRectangle(vec(0, 0), 32, 32, itemColor);
      };
      this.add(swatch);

      const label = new ScreenElement({ x: x + 44, y: legendY + 24, z: 1001 });
      label.graphics.use(new Text({ text: item.label, font: LABEL_FONT }));
      this.add(label);
    });
  }

  /**
   * Create game UI (health bar, ability bar)
   */
  private createGameUI(): void {
    if (!this.player) return;

    // Health bar (top right)
    this.healthBar = new HealthBar(this.player, {
      x: GAME_CONFIG.WIDTH - 440,
      y: 20,
      width: 400,
      height: 40,
      showText: true,
    });
    this.add(this.healthBar);

    // Ability bar (bottom center)
    this.abilityBar = new AbilityBar(this.player, {
      x: GAME_CONFIG.WIDTH / 2 - 140,
      y: GAME_CONFIG.HEIGHT - 180,
      slotSize: 80,
      slotSpacing: 16,
      slots: [
        { abilityId: 'basic-slash', keyLabel: 'J', slotIndex: 0 },
        { abilityId: 'flash-step', keyLabel: 'K', slotIndex: 1 },
        { abilityId: 'getsuga-tensho', keyLabel: 'L', slotIndex: 2 },
      ],
    });
    this.add(this.abilityBar);
  }

  /**
   * Set up event listeners for game state
   */
  private setupGameEventListeners(): void {
    // Log combat events in debug mode
    eventBus.on('combat:attack-hit', (payload) => {
      console.log(`[Combat] ${payload.attackerId} hit ${payload.targetId} for ${payload.damage} damage`);
    });

    eventBus.on('character:died', (payload) => {
      console.log(`[Combat] ${payload.characterId} was killed by ${payload.killedBy}`);
    });

    eventBus.on('ability:used', (payload) => {
      console.log(`[Ability] ${payload.userId} used ${payload.abilityId}`);
    });

    eventBus.on('ability:projectile-spawned', (payload) => {
      console.log(`[Ability] Projectile spawned for ${payload.abilityId} at (${payload.x}, ${payload.y})`);
    });
  }

  override onPause(): void {
    console.log('[TestScene] Paused');
  }

  override onResume(): void {
    console.log('[TestScene] Resumed');
  }
}
