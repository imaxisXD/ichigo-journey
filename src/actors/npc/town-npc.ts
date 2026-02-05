import {
  Actor,
  Canvas,
  CollisionType,
  Color,
  Engine,
  Shape,
  Vector,
  vec,
} from 'excalibur';
import type { NpcConfig, NpcDialogueEntry } from '../../types/npc-types';

const NPC_WIDTH = 112;
const NPC_HEIGHT = 132;

export class TownNpc extends Actor {
  private config: NpcConfig;
  private patrolIndex = 0;
  private patrolDirection = 1;
  private waitTimerMs = 0;
  private interactionLocked = false;

  constructor(config: NpcConfig) {
    super({
      name: config.id,
      x: config.spawn.x,
      y: config.spawn.y,
      width: NPC_WIDTH,
      height: NPC_HEIGHT,
      anchor: vec(0.5, 0.8),
      collisionType: CollisionType.Fixed,
    });

    this.config = config;
  }

  override onInitialize(_engine: Engine): void {
    this.graphics.use(this.buildNpcGraphic());

    // Use a tighter feet collider to keep town navigation smooth.
    this.collider.set(
      Shape.Box(56, 34, vec(0.5, 0.5), vec(0, 26))
    );
  }

  override onPreUpdate(_engine: Engine, delta: number): void {
    if (this.interactionLocked || this.config.patrol.points.length === 0) {
      return;
    }

    if (this.waitTimerMs > 0) {
      this.waitTimerMs -= delta;
      return;
    }

    const targetPoint = this.getCurrentPatrolPoint();
    if (!targetPoint) {
      return;
    }

    const targetVector = vec(targetPoint.x, targetPoint.y);
    const toTarget = targetVector.sub(this.pos);
    const distance = toTarget.size;

    if (distance <= 4) {
      this.pos = targetVector;
      this.advancePatrol();
      this.waitTimerMs = targetPoint.waitMs ?? 1000;
      return;
    }

    const step = Math.min(distance, (this.config.patrol.speed * delta) / 1000);
    const movement = toTarget.normalize().scale(step);
    this.pos = this.pos.add(movement);
  }

  private buildNpcGraphic(): Canvas {
    const torsoColor = Color.fromHex(this.config.palette.outfit);
    const accentColor = Color.fromHex(this.config.palette.accent);
    const hairColor = Color.fromHex(this.config.palette.hair);

    return new Canvas({
      width: NPC_WIDTH,
      height: NPC_HEIGHT,
      cache: true,
      draw: (ctx: CanvasRenderingContext2D) => {
        ctx.clearRect(0, 0, NPC_WIDTH, NPC_HEIGHT);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.beginPath();
        ctx.ellipse(NPC_WIDTH / 2, NPC_HEIGHT - 10, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = torsoColor.toHex();
        ctx.fillRect(NPC_WIDTH / 2 - 22, 50, 44, 56);

        ctx.fillStyle = accentColor.toHex();
        ctx.fillRect(NPC_WIDTH / 2 - 16, 60, 32, 26);

        ctx.fillStyle = hairColor.toHex();
        ctx.beginPath();
        ctx.arc(NPC_WIDTH / 2, 34, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f4d5bc';
        ctx.beginPath();
        ctx.arc(NPC_WIDTH / 2, 38, 13, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = torsoColor.darken(0.2).toHex();
        ctx.fillRect(NPC_WIDTH / 2 - 18, 106, 14, 20);
        ctx.fillRect(NPC_WIDTH / 2 + 4, 106, 14, 20);
      },
    });
  }

  private getCurrentPatrolPoint() {
    return this.config.patrol.points[this.patrolIndex] ?? null;
  }

  private advancePatrol(): void {
    if (this.config.patrol.points.length <= 1) {
      return;
    }

    const nextIndex = this.patrolIndex + this.patrolDirection;

    if (nextIndex >= this.config.patrol.points.length || nextIndex < 0) {
      if (this.config.patrol.loop) {
        this.patrolIndex = nextIndex < 0
          ? this.config.patrol.points.length - 1
          : 0;
      } else {
        this.patrolDirection *= -1;
        this.patrolIndex += this.patrolDirection;
      }
      return;
    }

    this.patrolIndex = nextIndex;
  }

  getDisplayName(): string {
    return this.config.name;
  }

  getDialogue(): readonly NpcDialogueEntry[] {
    return this.config.dialogue;
  }

  getInteractionRadius(): number {
    return this.config.interactionRadius;
  }

  setInteractionLocked(locked: boolean): void {
    this.interactionLocked = locked;
  }

  distanceTo(point: Vector): number {
    return this.pos.distance(point);
  }
}
