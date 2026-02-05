import {
  Color,
  Engine,
  ExcaliburGraphicsContext,
  Font,
  FontUnit,
  ScreenElement,
  Text,
  vec,
} from 'excalibur';

const SPEAKER_FONT = new Font({
  size: 28,
  unit: FontUnit.Px,
  family: 'Arial, sans-serif',
  color: Color.fromHex('#fbe8c7'),
  shadow: {
    offset: vec(2, 2),
    color: Color.Black,
  },
});

const DIALOGUE_FONT = new Font({
  size: 24,
  unit: FontUnit.Px,
  family: 'Arial, sans-serif',
  color: Color.White,
  shadow: {
    offset: vec(2, 2),
    color: Color.Black,
  },
});

const HINT_FONT = new Font({
  size: 18,
  unit: FontUnit.Px,
  family: 'Arial, sans-serif',
  color: Color.fromHex('#b9d4df'),
});

export interface DialoguePanelConfig {
  x: number;
  y: number;
  width: number;
  height: number;
}

export class DialoguePanel extends ScreenElement {
  private widthPx: number;
  private heightPx: number;
  private speakerLabel: ScreenElement | null = null;
  private lineLabel: ScreenElement | null = null;
  private hintLabel: ScreenElement | null = null;
  private open = false;

  constructor(config: DialoguePanelConfig) {
    super({
      x: config.x,
      y: config.y,
      z: 1300,
    });

    this.widthPx = config.width;
    this.heightPx = config.height;
    this.graphics.visible = false;
  }

  override onInitialize(_engine: Engine): void {
    this.graphics.onPostDraw = (gfx: ExcaliburGraphicsContext) => {
      gfx.drawRectangle(
        vec(0, 0),
        this.widthPx,
        this.heightPx,
        Color.fromRGBString('rgba(10, 14, 20, 0.88)')
      );
      gfx.drawRectangle(
        vec(0, 0),
        this.widthPx,
        this.heightPx,
        Color.Transparent,
        Color.fromHex('#5b8194'),
        3
      );
    };

    this.speakerLabel = new ScreenElement({
      x: 24,
      y: 16,
      z: 1301,
      anchor: vec(0, 0),
    });
    this.speakerLabel.graphics.use(new Text({ text: '', font: SPEAKER_FONT }));

    this.lineLabel = new ScreenElement({
      x: 24,
      y: 62,
      z: 1301,
      anchor: vec(0, 0),
    });
    this.lineLabel.graphics.use(new Text({ text: '', font: DIALOGUE_FONT }));

    this.hintLabel = new ScreenElement({
      x: this.widthPx - 24,
      y: this.heightPx - 18,
      z: 1301,
      anchor: vec(1, 1),
    });
    this.hintLabel.graphics.use(new Text({ text: '', font: HINT_FONT }));

    this.addChild(this.speakerLabel);
    this.addChild(this.lineLabel);
    this.addChild(this.hintLabel);
  }

  showLine(speaker: string, line: string, lineIndex: number, totalLines: number): void {
    this.open = true;
    this.graphics.visible = true;
    if (this.speakerLabel) this.speakerLabel.graphics.visible = true;
    if (this.lineLabel) this.lineLabel.graphics.visible = true;
    if (this.hintLabel) this.hintLabel.graphics.visible = true;

    this.speakerLabel?.graphics.use(new Text({ text: speaker, font: SPEAKER_FONT }));
    this.lineLabel?.graphics.use(new Text({ text: line, font: DIALOGUE_FONT }));
    this.hintLabel?.graphics.use(
      new Text({
        text: `[E/Enter] Next  [Esc] Close  ${lineIndex}/${totalLines}`,
        font: HINT_FONT,
      })
    );
  }

  hidePanel(): void {
    this.open = false;
    this.graphics.visible = false;
    if (this.speakerLabel) this.speakerLabel.graphics.visible = false;
    if (this.lineLabel) this.lineLabel.graphics.visible = false;
    if (this.hintLabel) this.hintLabel.graphics.visible = false;
  }

  isOpen(): boolean {
    return this.open;
  }
}
