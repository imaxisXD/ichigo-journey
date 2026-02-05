import {
  Color,
  Engine,
  Font,
  FontUnit,
  Keys,
  ScreenElement,
  Text,
  vec,
  ExcaliburGraphicsContext,
  ImageSource,
  SpriteSheet,
  Sprite,
} from 'excalibur';
import { GameScene, SceneTransitionData } from './base/game-scene';
import { GAME_CONFIG } from '../config/constants';

interface CharacterManifestEntry {
  id: string;
  name: string;
  path: string;
  updatedAt?: string;
}

interface CharacterManifest {
  version: number;
  characters: CharacterManifestEntry[];
}

const TITLE_FONT = new Font({
  size: 44,
  unit: FontUnit.Px,
  family: 'Arial, sans-serif',
  color: Color.White,
  shadow: {
    offset: vec(3, 3),
    color: Color.Black,
  },
});

const SUBTITLE_FONT = new Font({
  size: 18,
  unit: FontUnit.Px,
  family: 'Arial, sans-serif',
  color: Color.fromRGBString('rgba(255,255,255,0.7)'),
});

const LABEL_FONT = new Font({
  size: 16,
  unit: FontUnit.Px,
  family: 'Arial, sans-serif',
  color: Color.White,
});

const CARD_WIDTH = 220;
const CARD_HEIGHT = 240;
const CARD_GAP = 28;

export class CharacterSelectScene extends GameScene {
  private characters: CharacterManifestEntry[] = [];
  private previews: Array<Sprite | null> = [];
  private cards: ScreenElement[] = [];
  private labels: ScreenElement[] = [];
  private previewsElements: ScreenElement[] = [];
  private statusText: ScreenElement | null = null;
  private selectedIndex = 0;
  private columns = 1;
  private isReady = false;

  constructor() {
    super('character-select');
  }

  override onInitialize(engine: Engine): void {
    super.onInitialize(engine);
    engine.backgroundColor = Color.fromHex('#0b0b0c');

    const title = new ScreenElement({
      x: GAME_CONFIG.WIDTH / 2,
      y: 80,
      z: 100,
      anchor: vec(0.5, 0.5),
    });
    title.graphics.use(new Text({ text: 'SELECT YOUR CHARACTER', font: TITLE_FONT }));
    this.add(title);

    const subtitle = new ScreenElement({
      x: GAME_CONFIG.WIDTH / 2,
      y: 130,
      z: 100,
      anchor: vec(0.5, 0.5),
    });
    subtitle.graphics.use(
      new Text({
        text: 'Use arrow keys or click a card. Press Enter to start.',
        font: SUBTITLE_FONT,
      })
    );
    this.add(subtitle);

    this.statusText = new ScreenElement({
      x: GAME_CONFIG.WIDTH / 2,
      y: GAME_CONFIG.HEIGHT / 2,
      z: 200,
      anchor: vec(0.5, 0.5),
    });
    this.add(this.statusText);

    void this.loadCharacters(engine);
  }

  override onPreUpdate(engine: Engine, _delta: number): void {
    if (!this.isReady || this.characters.length === 0) return;

    const keyboard = engine.input.keyboard;

    if (keyboard.wasPressed(Keys.Right)) {
      this.moveSelection(1);
    }
    if (keyboard.wasPressed(Keys.Left)) {
      this.moveSelection(-1);
    }
    if (keyboard.wasPressed(Keys.Down)) {
      this.moveSelection(this.columns);
    }
    if (keyboard.wasPressed(Keys.Up)) {
      this.moveSelection(-this.columns);
    }

    if (keyboard.wasPressed(Keys.Enter) || keyboard.wasPressed(Keys.Space)) {
      this.startSelected(engine);
    }
  }

  private moveSelection(offset: number): void {
    if (this.characters.length === 0) return;
    const next = (this.selectedIndex + offset + this.characters.length) % this.characters.length;
    this.selectedIndex = next;
  }

  private startSelected(engine: Engine): void {
    const selected = this.characters[this.selectedIndex];
    if (!selected) return;

    this.transitionTo(engine, 'karakura-town', {
      characterId: selected.id,
      characterName: selected.name,
      characterPath: selected.path,
    } as SceneTransitionData);
  }

  private setStatus(message: string | null): void {
    if (!this.statusText) return;
    this.statusText.graphics.use(
      new Text({ text: message ?? '', font: SUBTITLE_FONT })
    );
    this.statusText.graphics.visible = !!message;
  }

  private async loadCharacters(engine: Engine): Promise<void> {
    this.setStatus('Loading characters...');

    const manifest = await this.fetchManifest();
    this.characters = manifest.characters.length
      ? manifest.characters
      : [
          {
            id: 'ichigo',
            name: 'Ichigo',
            path: '/assets/sprites/characters/ichigo',
          },
        ];

    this.previews = await Promise.all(
      this.characters.map((entry) => this.loadPreviewSprite(entry))
    );

    this.buildCards(engine);
    this.setStatus(null);
    this.isReady = true;
  }

  private async fetchManifest(): Promise<CharacterManifest> {
    try {
      const res = await fetch('/assets/sprites/characters/manifest.json');
      if (!res.ok) {
        throw new Error(`Manifest not found (${res.status})`);
      }
      const data = (await res.json()) as CharacterManifest;
      if (!data || !Array.isArray(data.characters)) {
        throw new Error('Manifest is invalid');
      }
      return data;
    } catch (err) {
      console.warn('[CharacterSelect] Using fallback manifest:', err);
      return { version: 1, characters: [] };
    }
  }

  private resolveSheetPath(pathValue: string, basePath: string): string {
    if (/^(https?:)?\/\//.test(pathValue)) return pathValue;
    if (pathValue.startsWith('/')) return pathValue;
    if (pathValue.startsWith('./')) return `${basePath}/${pathValue.slice(2)}`;
    return `${basePath}/${pathValue}`;
  }

  private async loadPreviewSprite(entry: CharacterManifestEntry): Promise<Sprite | null> {
    try {
      let sheetConfig: { path: string; columns: number; rows: number; frameWidth: number; frameHeight: number } | null = null;

      const configRes = await fetch(`${entry.path}/sprite-config.json`);
      if (configRes.ok) {
        const json = await configRes.json();
        sheetConfig = json?.sheets?.idle ?? null;
      }

      if (!sheetConfig) {
        sheetConfig = {
          path: `${entry.path}/idle.png`,
          columns: 1,
          rows: 1,
          frameWidth: 32,
          frameHeight: 48,
        };
      }

      const sheetPath = this.resolveSheetPath(sheetConfig.path, entry.path);
      const image = new ImageSource(sheetPath);
      await image.load();

      const sheet = SpriteSheet.fromImageSource({
        image,
        grid: {
          columns: sheetConfig.columns,
          rows: sheetConfig.rows,
          spriteWidth: sheetConfig.frameWidth,
          spriteHeight: sheetConfig.frameHeight,
        },
      });

      const sprite = sheet.getSprite(0, 0);
      if (sprite) {
        const targetHeight = 72;
        const scale = Math.min(3, targetHeight / sprite.height);
        sprite.scale = vec(scale, scale);
      }
      return sprite ?? null;
    } catch (err) {
      console.warn(`[CharacterSelect] Failed preview for ${entry.id}:`, err);
      return null;
    }
  }

  private buildCards(engine: Engine): void {
    this.cards.forEach((card) => this.remove(card));
    this.labels.forEach((label) => this.remove(label));
    this.previewsElements.forEach((preview) => this.remove(preview));
    this.cards = [];
    this.labels = [];
    this.previewsElements = [];

    this.columns = Math.min(3, Math.max(1, this.characters.length));
    const rows = Math.ceil(this.characters.length / this.columns);
    const totalWidth = this.columns * CARD_WIDTH + (this.columns - 1) * CARD_GAP;
    const totalHeight = rows * CARD_HEIGHT + (rows - 1) * CARD_GAP;

    const startX = (GAME_CONFIG.WIDTH - totalWidth) / 2;
    const startY = Math.min(220, (GAME_CONFIG.HEIGHT - totalHeight) / 2 + 60);

    this.characters.forEach((entry, index) => {
      const col = index % this.columns;
      const row = Math.floor(index / this.columns);
      const x = startX + col * (CARD_WIDTH + CARD_GAP);
      const y = startY + row * (CARD_HEIGHT + CARD_GAP);

      const card = new ScreenElement({
        x,
        y,
        z: 10,
        anchor: vec(0, 0),
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
      });

      card.graphics.onPostDraw = (gfx: ExcaliburGraphicsContext) => {
        const isSelected = index === this.selectedIndex;
        const background = isSelected
          ? Color.fromRGBString('rgba(56,172,198,0.18)')
          : Color.fromRGBString('rgba(255,255,255,0.05)');
        const border = isSelected
          ? Color.fromHex('#38acc6')
          : Color.fromRGBString('rgba(255,255,255,0.15)');

        gfx.drawRectangle(vec(0, 0), CARD_WIDTH, CARD_HEIGHT, background);
        gfx.drawRectangle(vec(0, 0), CARD_WIDTH, CARD_HEIGHT, Color.Transparent, border, 2);
      };

      card.on('pointerup', () => {
        this.selectedIndex = index;
      });

      this.add(card);
      this.cards.push(card);

      const previewSprite = this.previews[index];
      if (previewSprite) {
        const preview = new ScreenElement({
          x: x + CARD_WIDTH / 2,
          y: y + 100,
          z: 20,
          anchor: vec(0.5, 0.5),
        });
        preview.graphics.use(previewSprite);
        this.add(preview);
        this.previewsElements.push(preview);
      }

      const label = new ScreenElement({
        x: x + CARD_WIDTH / 2,
        y: y + CARD_HEIGHT - 26,
        z: 20,
        anchor: vec(0.5, 0.5),
      });
      label.graphics.use(new Text({ text: entry.name ?? entry.id, font: LABEL_FONT }));
      this.add(label);
      this.labels.push(label);
    });

    const startButton = new ScreenElement({
      x: GAME_CONFIG.WIDTH / 2,
      y: Math.min(GAME_CONFIG.HEIGHT - 80, startY + totalHeight + 80),
      z: 50,
      anchor: vec(0.5, 0.5),
    });

    startButton.graphics.onPostDraw = (gfx: ExcaliburGraphicsContext) => {
      gfx.drawRectangle(vec(-90, -22), 180, 44, Color.fromHex('#38acc6'));
    };

    const startLabel = new ScreenElement({
      x: GAME_CONFIG.WIDTH / 2,
      y: Math.min(GAME_CONFIG.HEIGHT - 80, startY + totalHeight + 80),
      z: 60,
      anchor: vec(0.5, 0.5),
    });
    startLabel.graphics.use(new Text({ text: 'Start', font: LABEL_FONT }));

    startButton.on('pointerup', () => this.startSelected(engine));

    this.add(startButton);
    this.add(startLabel);
  }

  renderGameToText(): string {
    return JSON.stringify({
      mode: this.sceneId,
      coordinateSystem: 'origin top-left, +x right, +y down, units in screen pixels',
      ready: this.isReady,
      selectedIndex: this.selectedIndex,
      selectedCharacter: this.characters[this.selectedIndex] ?? null,
      visibleCharacters: this.characters.map((character, index) => ({
        id: character.id,
        name: character.name,
        selected: index === this.selectedIndex,
      })),
      controls: {
        navigate: 'Arrow keys',
        confirm: 'Enter or Space',
      },
    });
  }
}
