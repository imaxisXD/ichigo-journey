import {
  Actor,
  CollisionType,
  Color,
  Engine,
  Font,
  FontUnit,
  ImageSource,
  Keys,
  ScreenElement,
  SpriteSheet,
  Text,
  TileMap,
  vec,
} from 'excalibur';
import { GameScene, SceneTransitionData } from './base/game-scene';
import { Ichigo } from '../actors/player/ichigo';
import { GAME_CONFIG, INPUT_KEYS } from '../config/constants';
import { HealthBar } from '../ui/components/health-bar';
import { AbilityBar } from '../ui/components/ability-bar';
import {
  createCharacterSpriteLoaderAsync,
  ichigoSpriteSheetLoader,
} from '../resources/sprites';
import type { SpriteSheetCharacterLoader } from '../resources/sprites';
import {
  KARAKURA_COLLISION_BOXES,
} from '../maps/karakura-town/collision';
import { KARAKURA_LAYOUT } from '../maps/karakura-town/layout';
import {
  KARAKURA_ANCHORS,
  KARAKURA_MAP_DIMENSIONS,
  tileToWorldCenter,
} from '../maps/karakura-town/landmarks';
import {
  KARAKURA_TILE_SIZE,
  KARAKURA_TILESET_COLUMNS,
  KARAKURA_TILESET_ROWS,
  KarakuraTileId,
  TILE_FRAMES,
} from '../maps/karakura-town/tiles';
import { KARAKURA_TOWN_NPCS } from '../config/npcs/karakura-town-npcs';
import { TownNpc } from '../actors/npc/town-npc';
import { DialoguePanel } from '../ui/components/dialogue-panel';
import type { NpcDialogueEntry } from '../types/npc-types';

const PROMPT_FONT = new Font({
  size: 24,
  unit: FontUnit.Px,
  family: 'Arial, sans-serif',
  color: Color.White,
  shadow: {
    offset: vec(2, 2),
    color: Color.Black,
  },
});

const KARAKURA_PLAYER_WORLD_SCALE = 1.2;
const KARAKURA_CAMERA_ZOOM = 0.72;
const HUD_CLEARANCE = 120;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export class KarakuraTownScene extends GameScene {
  private player: Ichigo | null = null;
  private healthBar: HealthBar | null = null;
  private abilityBar: AbilityBar | null = null;
  private interactionPrompt: ScreenElement | null = null;
  private dialoguePanel: DialoguePanel | null = null;

  private npcs: TownNpc[] = [];
  private nearbyNpc: TownNpc | null = null;
  private activeDialogueNpc: TownNpc | null = null;
  private dialogueLines: readonly NpcDialogueEntry[] = [];
  private dialogueLineIndex = 0;

  private selectedCharacterPath: string | null = null;
  private pendingSpawn: { x: number; y: number } | null = null;
  private mapReady = false;

  constructor() {
    super('karakura-town');
  }

  protected override handleActivationData(data: SceneTransitionData): void {
    this.selectedCharacterPath = typeof data.characterPath === 'string' ? data.characterPath : null;

    if (typeof data.spawnX === 'number' && typeof data.spawnY === 'number') {
      this.pendingSpawn = {
        x: data.spawnX,
        y: data.spawnY,
      };
      if (this.player) {
        this.player.pos = vec(data.spawnX, data.spawnY);
      }
    }
  }

  override onInitialize(engine: Engine): void {
    super.onInitialize(engine);
    engine.backgroundColor = Color.fromHex('#87a4be');

    this.createUiLayer();
    void this.initializeScene(engine);
  }

  private async initializeScene(engine: Engine): Promise<void> {
    await this.createTileMapLayers();
    this.createCollisionActors();
    this.spawnNpcs();
    await this.initializePlayer(engine);
    this.mapReady = true;

    console.log('[KarakuraTownScene] Karakura Town initialized');
  }

  private async createTileMapLayers(): Promise<void> {
    const tileset = new ImageSource('/assets/tilesets/karakura-classic.png');
    await tileset.load();

    const spriteSheet = SpriteSheet.fromImageSource({
      image: tileset,
      grid: {
        columns: KARAKURA_TILESET_COLUMNS,
        rows: KARAKURA_TILESET_ROWS,
        spriteWidth: KARAKURA_TILE_SIZE,
        spriteHeight: KARAKURA_TILE_SIZE,
      },
    });

    const groundMap = this.buildLayerTileMap('karakura-ground', KARAKURA_LAYOUT.ground, spriteSheet, -260);
    const structureMap = this.buildLayerTileMap('karakura-structures', KARAKURA_LAYOUT.structures, spriteSheet, -180);
    const detailMap = this.buildLayerTileMap('karakura-details', KARAKURA_LAYOUT.details, spriteSheet, -120);

    this.add(groundMap);
    this.add(structureMap);
    this.add(detailMap);
  }

  private buildLayerTileMap(
    name: string,
    layer: KarakuraTileId[][],
    spriteSheet: SpriteSheet,
    z: number
  ): TileMap {
    const tileMap = new TileMap({
      name,
      pos: vec(0, 0),
      tileWidth: KARAKURA_TILE_SIZE,
      tileHeight: KARAKURA_TILE_SIZE,
      columns: KARAKURA_LAYOUT.columns,
      rows: KARAKURA_LAYOUT.rows,
    });

    tileMap.z = z;

    for (let y = 0; y < KARAKURA_LAYOUT.rows; y++) {
      for (let x = 0; x < KARAKURA_LAYOUT.columns; x++) {
        const tileId = layer[y][x];
        if (tileId === KarakuraTileId.Empty) {
          continue;
        }

        const frame = TILE_FRAMES[tileId];
        const sprite = spriteSheet.getSprite(frame.col, frame.row);
        const tile = tileMap.getTile(x, y);

        if (sprite && tile) {
          tile.addGraphic(sprite.clone());
        }
      }
    }

    return tileMap;
  }

  private createCollisionActors(): void {
    for (const box of KARAKURA_COLLISION_BOXES) {
      const blocker = new Actor({
        name: `karakura-collision-${box.reason}`,
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        anchor: vec(0, 0),
        collisionType: CollisionType.Fixed,
      });

      this.add(blocker);
    }
  }

  private spawnNpcs(): void {
    for (const npcConfig of KARAKURA_TOWN_NPCS) {
      const npc = new TownNpc(npcConfig);
      this.npcs.push(npc);
      this.add(npc);
    }
  }

  private createUiLayer(): void {
    this.interactionPrompt = new ScreenElement({
      x: GAME_CONFIG.WIDTH / 2,
      y: GAME_CONFIG.HEIGHT - 230,
      z: 1200,
      anchor: vec(0.5, 0.5),
    });
    this.interactionPrompt.graphics.visible = false;
    this.interactionPrompt.graphics.use(new Text({ text: '', font: PROMPT_FONT }));
    this.add(this.interactionPrompt);

    this.dialoguePanel = new DialoguePanel({
      x: 40,
      y: GAME_CONFIG.HEIGHT - 250,
      width: GAME_CONFIG.WIDTH - 80,
      height: 210,
    });
    this.add(this.dialoguePanel);
  }

  private async initializePlayer(engine: Engine): Promise<void> {
    const clinicSpawnAnchor = KARAKURA_ANCHORS.playerSpawn;
    const clinicSpawn = tileToWorldCenter(clinicSpawnAnchor.tileX, clinicSpawnAnchor.tileY);

    const spawn = this.pendingSpawn ?? clinicSpawn;

    try {
      const spriteLoader: SpriteSheetCharacterLoader = this.selectedCharacterPath
        ? await createCharacterSpriteLoaderAsync(this.selectedCharacterPath)
        : ichigoSpriteSheetLoader;

      if (!spriteLoader.isLoaded()) {
        await spriteLoader.load();
      }

      this.player = new Ichigo(spriteLoader, {
        x: spawn.x,
        y: spawn.y,
      });
      this.player.scale = vec(KARAKURA_PLAYER_WORLD_SCALE, KARAKURA_PLAYER_WORLD_SCALE);
      this.add(this.player);

      this.createGameUI();

      engine.currentScene.camera.setStrategies([]);
      engine.currentScene.camera.zoom = KARAKURA_CAMERA_ZOOM;
      this.updateCameraPosition(engine);
    } catch (error) {
      console.error('[KarakuraTownScene] Failed to initialize player sprites:', error);

      const { PlaceholderCharacterLoader } = await import('../resources/placeholder-sprites');
      const placeholderLoader = new PlaceholderCharacterLoader();
      placeholderLoader.markLoaded();

      this.player = new Ichigo(placeholderLoader, {
        x: spawn.x,
        y: spawn.y,
      });
      this.player.scale = vec(KARAKURA_PLAYER_WORLD_SCALE, KARAKURA_PLAYER_WORLD_SCALE);
      this.add(this.player);
      this.createGameUI();

      engine.currentScene.camera.setStrategies([]);
      engine.currentScene.camera.zoom = KARAKURA_CAMERA_ZOOM;
      this.updateCameraPosition(engine);
    }
  }

  private createGameUI(): void {
    if (!this.player) {
      return;
    }

    this.healthBar = new HealthBar(this.player, {
      x: GAME_CONFIG.WIDTH - 440,
      y: 20,
      width: 400,
      height: 40,
      showText: true,
    });
    this.add(this.healthBar);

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

  override onPreUpdate(engine: Engine, _delta: number): void {
    if (!this.mapReady || !this.player) {
      return;
    }

    this.applyCameraOverrides(engine);
    this.updateCameraPosition(engine);

    if (this.dialoguePanel?.isOpen()) {
      this.handleDialogueInput(engine);
      return;
    }

    this.nearbyNpc = this.findNearestInteractableNpc();
    this.updateInteractionPrompt(this.nearbyNpc);

    if (this.nearbyNpc && this.wasKeyPressed(engine, INPUT_KEYS.INTERACT)) {
      this.startDialogue(this.nearbyNpc);
    }
  }

  private findNearestInteractableNpc(): TownNpc | null {
    if (!this.player) {
      return null;
    }

    let nearest: TownNpc | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (const npc of this.npcs) {
      const distance = npc.distanceTo(this.player.pos);
      if (distance > npc.getInteractionRadius()) {
        continue;
      }
      if (distance < nearestDistance) {
        nearest = npc;
        nearestDistance = distance;
      }
    }

    return nearest;
  }

  private updateInteractionPrompt(npc: TownNpc | null): void {
    if (!this.interactionPrompt) {
      return;
    }

    if (!npc) {
      this.interactionPrompt.graphics.visible = false;
      return;
    }

    this.interactionPrompt.graphics.visible = true;
    this.interactionPrompt.graphics.use(
      new Text({
        text: `E/Enter Talk - ${npc.getDisplayName()}`,
        font: PROMPT_FONT,
      })
    );
  }

  private startDialogue(npc: TownNpc): void {
    const lines = npc.getDialogue();
    if (!lines.length || !this.dialoguePanel) {
      return;
    }

    this.activeDialogueNpc = npc;
    this.dialogueLines = lines;
    this.dialogueLineIndex = 0;

    this.setConversationLock(true);
    this.showDialogueLine();
  }

  private showDialogueLine(): void {
    if (!this.dialoguePanel || !this.activeDialogueNpc) {
      return;
    }

    const line = this.dialogueLines[this.dialogueLineIndex];
    if (!line) {
      this.closeDialogue();
      return;
    }

    const speaker = line.speaker ?? this.activeDialogueNpc.getDisplayName();
    this.dialoguePanel.showLine(
      speaker,
      line.text,
      this.dialogueLineIndex + 1,
      this.dialogueLines.length
    );

    if (this.interactionPrompt) {
      this.interactionPrompt.graphics.visible = false;
    }
  }

  private handleDialogueInput(engine: Engine): void {
    const keyboard = engine.input.keyboard;

    if (keyboard.wasPressed(Keys.Escape)) {
      this.closeDialogue();
      return;
    }

    if (this.wasKeyPressed(engine, INPUT_KEYS.INTERACT) || keyboard.wasPressed(Keys.Enter)) {
      this.dialogueLineIndex++;
      if (this.dialogueLineIndex >= this.dialogueLines.length) {
        this.closeDialogue();
      } else {
        this.showDialogueLine();
      }
    }
  }

  private closeDialogue(): void {
    this.dialoguePanel?.hidePanel();
    this.activeDialogueNpc = null;
    this.dialogueLines = [];
    this.dialogueLineIndex = 0;
    this.setConversationLock(false);
  }

  private setConversationLock(locked: boolean): void {
    this.player?.setInputLocked(locked);

    for (const npc of this.npcs) {
      npc.setInteractionLocked(locked);
    }
  }

  private wasKeyPressed(engine: Engine, keys: readonly string[]): boolean {
    const keyboard = engine.input.keyboard;
    return keys.some((key) => keyboard.wasPressed(key as Keys));
  }

  private updateCameraPosition(engine: Engine): void {
    if (!this.player) {
      return;
    }

    const camera = engine.currentScene.camera;
    const zoom = Math.max(0.01, camera.zoom);
    const viewportWidth = GAME_CONFIG.WIDTH / zoom;
    const viewportHeight = GAME_CONFIG.HEIGHT / zoom;
    const halfViewportWidth = viewportWidth / 2;
    const halfViewportHeight = viewportHeight / 2;

    const mapWidth = KARAKURA_MAP_DIMENSIONS.worldWidth;
    const mapHeight = KARAKURA_MAP_DIMENSIONS.worldHeight;

    const desiredX = this.player.pos.x;
    const desiredY = this.player.pos.y - HUD_CLEARANCE;

    const cameraX = viewportWidth >= mapWidth
      ? mapWidth / 2
      : clamp(desiredX, halfViewportWidth, mapWidth - halfViewportWidth);
    const cameraY = viewportHeight >= mapHeight
      ? mapHeight / 2
      : clamp(desiredY, halfViewportHeight, mapHeight - halfViewportHeight);

    camera.pos = vec(cameraX, cameraY);
  }

  private applyCameraOverrides(engine: Engine): void {
    const camera = engine.currentScene.camera;
    if (camera.strategies.length > 0) {
      camera.setStrategies([]);
    }
    if (Math.abs(camera.zoom - KARAKURA_CAMERA_ZOOM) > 0.0001) {
      camera.zoom = KARAKURA_CAMERA_ZOOM;
    }
  }

  renderGameToText(): string {
    const engine = this.engine;
    const zoom = engine ? Math.max(0.01, this.camera.zoom) : KARAKURA_CAMERA_ZOOM;
    const screenWidth = engine?.screen.resolution.width ?? GAME_CONFIG.WIDTH;
    const screenHeight = engine?.screen.resolution.height ?? GAME_CONFIG.HEIGHT;
    const viewportWorldWidth = screenWidth / zoom;
    const viewportWorldHeight = screenHeight / zoom;

    const player = this.player
      ? {
          x: Math.round(this.player.pos.x),
          y: Math.round(this.player.pos.y),
          scale: Number(this.player.scale.x.toFixed(2)),
          vx: Math.round(this.player.vel.x),
          vy: Math.round(this.player.vel.y),
          inputLocked: this.player.isInputLocked(),
        }
      : null;

    const npcs = this.npcs.map((npc) => ({
      name: npc.getDisplayName(),
      x: Math.round(npc.pos.x),
      y: Math.round(npc.pos.y),
      distanceToPlayer: player
        ? Math.round(npc.distanceTo(this.player!.pos))
        : null,
      interactable: player ? npc.distanceTo(this.player!.pos) <= npc.getInteractionRadius() : false,
    }));

    const activeLine = this.dialoguePanel?.isOpen() && this.dialogueLines[this.dialogueLineIndex]
      ? this.dialogueLines[this.dialogueLineIndex].text
      : null;

    return JSON.stringify({
      mode: this.sceneId,
      coordinateSystem: 'origin top-left, +x right, +y down, units in world pixels',
      map: {
        width: KARAKURA_MAP_DIMENSIONS.worldWidth,
        height: KARAKURA_MAP_DIMENSIONS.worldHeight,
        tileSize: KARAKURA_MAP_DIMENSIONS.tileSize,
      },
      camera: {
        x: Math.round(this.camera.pos.x),
        y: Math.round(this.camera.pos.y),
        zoom: Number(this.camera.zoom.toFixed(3)),
        viewportWorldWidth: Math.round(viewportWorldWidth),
        viewportWorldHeight: Math.round(viewportWorldHeight),
        maxBottomY: Math.round(this.camera.pos.y + viewportWorldHeight / 2),
      },
      player,
      nearestNpc: this.nearbyNpc
        ? {
            name: this.nearbyNpc.getDisplayName(),
            distance: player ? Math.round(this.nearbyNpc.distanceTo(this.player!.pos)) : null,
          }
        : null,
      dialogue: {
        open: this.dialoguePanel?.isOpen() ?? false,
        npc: this.activeDialogueNpc?.getDisplayName() ?? null,
        lineIndex: this.dialogueLineIndex + 1,
        totalLines: this.dialogueLines.length,
        line: activeLine,
      },
      npcs,
      collisionZones: ['buildings', 'river', 'map-boundary'],
      controls: {
        move: 'WASD or Arrow keys',
        interact: 'E or Enter',
        attack: 'J/Z',
        dash: 'K/X',
        special: 'L/C',
      },
    });
  }
}
