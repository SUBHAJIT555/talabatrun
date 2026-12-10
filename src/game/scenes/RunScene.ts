import Phaser from "phaser";
import {
  FOOD_LANE_CONFIG,
  FOOD_PERSPECTIVE_CONFIG,
  GameDebug,
  RENDER_SCALE,
  SCORE_FEEDBACK_CONFIG,
} from "@/game/config/animation";
import {
  ALL_FOODS,
  GAME_RULES,
  JUNK,
  healthyForPet,
  type FoodName,
} from "@/game/config/rules";
import { himalayaAsset, qualifyScore } from "@/lib/himalaya";

const S = RENDER_SCALE;
const WIDTH = 540 * S;
const HEIGHT = 960 * S;

const HUD_INK = "#1F4D3A";
const HUD_CREAM = 0xfff8ee;
const HUD_TEAL = 0x065553;
const HUD_ORANGE = 0xf36c00;
const HUD_SHADOW = 0x143c28;

type FoodItem = {
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  lane: number;
  depth: number;
  spawnDepth: number;
  kind: "healthy" | "junk";
  phase: number;
  active: boolean;
};

const RIDER_SIZE = 168 * S;
/** Collect on the open road in front of the bike, before food overlaps the rider. */
const PICKUP_DEPTH = 0.7;
const GUIDE_DEPTH = 55;

export class RunScene extends Phaser.Scene {
  private world!: Phaser.GameObjects.Container;
  private rider!: Phaser.GameObjects.DOMElement;
  private riderShadow!: Phaser.GameObjects.Image;
  private riderBaseScaleX = 1;
  private riderBaseScaleY = 1;
  private punching = false;
  private sparks: Phaser.GameObjects.Arc[] = [];
  private sparkCursor = 0;
  private glow!: Phaser.GameObjects.Arc;
  private hitFlash!: Phaser.GameObjects.Rectangle;
  private lane = 1;
  private laneTween = false;
  private laneMove?: Phaser.Tweens.Tween;
  private punchTween?: Phaser.Tweens.Tween;
  private foods: FoodItem[] = [];
  private score = 0;
  private timeLeft = GAME_RULES.durationSeconds;
  private elapsed = 0;
  private spawnIn = 0.8;
  private ended = false;
  private stickHeld = false;
  private pet: "dog" | "cat" = "dog";
  private healthyFoods = healthyForPet("dog");
  private scoreText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private qualifyText!: Phaser.GameObjects.Text;
  private healthyCount = 0;
  private junkCount = 0;
  private spawnGuideLine!: Phaser.GameObjects.Rectangle;
  private riderGuideLine!: Phaser.GameObjects.Rectangle;
  private spawnTicks: Phaser.GameObjects.Rectangle[] = [];
  private riderTicks: Phaser.GameObjects.Rectangle[] = [];
  private onComplete: (result: { score: number; healthy: number; junk: number }) => void;

  constructor(onComplete: (result: { score: number; healthy: number; junk: number }) => void) {
    super("run");
    this.onComplete = onComplete;
  }

  preload() {
    this.pet = sessionStorage.getItem("rider-pet") === "cat" ? "cat" : "dog";
    this.healthyFoods = healthyForPet(this.pet);
    this.load.image("pop-plus", "/images/game/pop-plus.png");
    this.load.image("pop-minus", "/images/game/pop-minus.png");
    for (const food of ALL_FOODS) {
      this.load.image(food.id, food.file);
    }
    this.load.audio("sfx-good", "/sounds/game/good.ogg");
    this.load.audio("sfx-bad", "/sounds/game/bad.wav");
  }

  create() {
    this.bakeFoodTextures();
    this.world = this.add.container(0, 0);
    this.addShadowTexture();

    const spawnY = FOOD_LANE_CONFIG.spawnY * S;
    for (let i = 0; i < 12; i += 1) {
      const shadow = this.add.image(WIDTH / 2, spawnY, "ground-shadow");
      shadow.setVisible(false);
      shadow.setOrigin(0.5, 0.5);
      const sprite = this.add.image(WIDTH / 2, spawnY, this.healthyFoods[0].id);
      sprite.setVisible(false);
      this.world.add([shadow, sprite]);
      this.foods.push({
        sprite,
        shadow,
        lane: 1,
        depth: 0,
        spawnDepth: FOOD_PERSPECTIVE_CONFIG.spawnDepth,
        kind: "healthy",
        phase: i * 1.3,
        active: false,
      });
    }

    this.riderShadow = this.add.image(this.riderLaneX(1), this.riderY(), "ground-shadow");
    this.riderShadow.setOrigin(0.5, 0.5);
    this.riderShadow.setDepth(28);
    this.riderShadow.setAlpha(0.45);
    this.riderShadow.setDisplaySize(134 * S, 28 * S);
    this.world.add(this.riderShadow);

    const petGif =
      this.pet === "cat"
        ? himalayaAsset("Tabby Cat Running Animation.gif")
        : himalayaAsset("Golden Retriever Running Cycle.gif");
    const petImg = document.createElement("img");
    petImg.src = petGif;
    petImg.alt = "";
    petImg.draggable = false;
    petImg.style.width = `${RIDER_SIZE}px`;
    petImg.style.height = `${RIDER_SIZE}px`;
    petImg.style.objectFit = "contain";
    petImg.style.pointerEvents = "none";
    petImg.style.userSelect = "none";
    petImg.style.display = "block";

    // DOM GIF so the running cycle animates (Phaser Image only shows frame 1).
    this.rider = this.add.dom(this.riderLaneX(1), this.riderY(), petImg);
    this.rider.setOrigin(0.5, 0.92);
    this.rider.setDepth(30);
    this.riderBaseScaleX = this.rider.scaleX;
    this.riderBaseScaleY = this.rider.scaleY;

    this.glow = this.add.circle(0, 0, 28 * S, 0xc6f54a, 0.7).setVisible(false).setDepth(74);
    this.hitFlash = this.add
      .rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x9a1c08, 0)
      .setDepth(70);
    for (let i = 0; i < 24; i += 1) {
      this.sparks.push(this.add.circle(0, 0, 5 * S, 0xffffff, 1).setVisible(false).setDepth(76));
    }

    this.buildTopHud();

    this.createGuides();

    this.sound.pauseOnBlur = false;
    this.fillRoad();
    this.bindKeys();
    this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      const dx = pointer.upX - pointer.downX;
      if (Math.abs(dx) >= 36 * S) {
        this.shift(dx > 0 ? 1 : -1);
        return;
      }
      this.shift(pointer.upX < WIDTH / 2 ? -1 : 1);
    });
  }

  update(_time: number, delta: number) {
    if (this.ended) return;
    const dt = Math.min(delta, 40) / 1000;
    this.elapsed += dt;
    this.timeLeft = Math.max(0, GAME_RULES.durationSeconds - this.elapsed);
    this.timeText.setText(String(Math.ceil(this.timeLeft)));
    this.readStick();

    this.rider.y = this.riderY();
    this.riderShadow.setPosition(this.rider.x, this.riderY() + 10 * S);
    this.riderShadow.setDisplaySize(140 * S, 28 * S);
    if (!this.punching) {
      this.rider.setScale(this.riderBaseScaleX, this.riderBaseScaleY);
    }

    const cfg = FOOD_PERSPECTIVE_CONFIG;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnFood();
      this.spawnIn = cfg.spawnEvery;
    }

    for (const food of this.foods) {
      if (!food.active) continue;
      food.depth += dt * cfg.approachSpeed;
      this.placeFood(food);
      if (food.depth >= PICKUP_DEPTH && food.lane === this.lane) this.collect(food);
      else if (food.depth >= 0.8) this.hideFood(food);
    }

    this.world.sort("depth");
    this.syncGuides();

    if (this.timeLeft <= 0) this.finish();
  }

  private buildTopHud() {
    const y = 34 * S;
    const sideW = 118 * S;
    const midW = 128 * S;
    const h = 42 * S;
    const padX = 16 * S;
    const leftX = padX + sideW / 2;
    const midX = WIDTH / 2;
    const rightX = WIDTH - padX - sideW / 2;

    const drawPill = (x: number, w: number, fill: number) => {
      const g = this.add.graphics().setDepth(80);
      const r = h / 2;
      g.fillStyle(HUD_SHADOW, 0.16);
      g.fillRoundedRect(x - w / 2, y - h / 2 + 2.2 * S, w, h, r);
      g.fillStyle(fill, 1);
      g.fillRoundedRect(x - w / 2, y - h / 2, w, h, r);
      if (fill !== HUD_ORANGE) {
        g.lineStyle(2 * S, HUD_TEAL, 0.14);
        g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, r);
      }
    };

    const labelStyle = (color: string): Phaser.Types.GameObjects.Text.TextStyle => ({
      fontFamily: "Inter, Arial, sans-serif",
      fontSize: `${10 * S}px`,
      fontStyle: "800",
      color,
    });
    const numberStyle = (color: string): Phaser.Types.GameObjects.Text.TextStyle => ({
      fontFamily: "Inter, Arial, sans-serif",
      fontSize: `${18 * S}px`,
      fontStyle: "900",
      color,
    });

    drawPill(leftX, sideW, HUD_CREAM);
    this.add.text(leftX, y - 10 * S, "Score", labelStyle(HUD_INK)).setOrigin(0.5).setDepth(81);
    this.scoreText = this.add.text(leftX, y + 9 * S, "0", numberStyle(HUD_INK)).setOrigin(0.5).setDepth(81);

    drawPill(midX, midW, HUD_ORANGE);
    this.add.text(midX, y - 10 * S, "Qualify", labelStyle("#FFFFFF")).setOrigin(0.5).setDepth(81);
    this.qualifyText = this.add
      .text(midX, y + 9 * S, String(qualifyScore()), numberStyle("#FFFFFF"))
      .setOrigin(0.5)
      .setDepth(81);

    drawPill(rightX, sideW, HUD_CREAM);
    this.add.text(rightX, y - 10 * S, "Time", labelStyle(HUD_INK)).setOrigin(0.5).setDepth(81);
    this.timeText = this.add
      .text(rightX, y + 9 * S, String(GAME_RULES.durationSeconds), numberStyle(HUD_INK))
      .setOrigin(0.5)
      .setDepth(81);
  }

  private createGuides() {
    const alpha = FOOD_LANE_CONFIG.lineAlpha;
    const tickH = FOOD_LANE_CONFIG.markerHeight;
    this.spawnGuideLine = this.add
      .rectangle(WIDTH / 2, FOOD_LANE_CONFIG.spawnY * S, WIDTH, 2 * S, 0x22c55e, alpha)
      .setDepth(GUIDE_DEPTH)
      .setVisible(false);
    this.riderGuideLine = this.add
      .rectangle(WIDTH / 2, FOOD_LANE_CONFIG.riderY * S, WIDTH, 2 * S, 0xfacc15, alpha)
      .setDepth(GUIDE_DEPTH)
      .setVisible(false);

    for (let i = 0; i < 3; i += 1) {
      this.spawnTicks.push(
        this.add
          .rectangle(FOOD_LANE_CONFIG.spawnX[i] * S, FOOD_LANE_CONFIG.spawnY * S, 2 * S, tickH * S, 0x22c55e, alpha)
          .setDepth(GUIDE_DEPTH)
          .setVisible(false),
      );
      this.riderTicks.push(
        this.add
          .rectangle(FOOD_LANE_CONFIG.riderX[i] * S, FOOD_LANE_CONFIG.riderY * S, 2 * S, tickH * S, 0xfacc15, alpha)
          .setDepth(GUIDE_DEPTH)
          .setVisible(false),
      );
    }
  }

  private syncGuides() {
    const show = GameDebug.showGuides;
    const lanes = FOOD_LANE_CONFIG;
    const alpha = lanes.lineAlpha;
    const tickH = lanes.markerHeight * S;

    this.spawnGuideLine.setVisible(show);
    this.riderGuideLine.setVisible(show);
    for (let i = 0; i < 3; i += 1) {
      this.spawnTicks[i].setVisible(show);
      this.riderTicks[i].setVisible(show);
    }
    if (!show) return;

    this.spawnGuideLine.setY(lanes.spawnY * S);
    this.spawnGuideLine.setAlpha(alpha);
    this.riderGuideLine.setY(lanes.riderY * S);
    this.riderGuideLine.setAlpha(alpha);

    for (let i = 0; i < 3; i += 1) {
      this.spawnTicks[i].setPosition(lanes.spawnX[i] * S, lanes.spawnY * S);
      this.spawnTicks[i].setDisplaySize(2 * S, tickH);
      this.spawnTicks[i].setAlpha(alpha);
      this.riderTicks[i].setPosition(lanes.riderX[i] * S, lanes.riderY * S);
      this.riderTicks[i].setDisplaySize(2 * S, tickH);
      this.riderTicks[i].setAlpha(alpha);
    }
  }

  private pace() {
    return Phaser.Math.Clamp(this.elapsed / GAME_RULES.durationSeconds, 0, 1);
  }

  private riderLaneX(lane: number) {
    return (FOOD_LANE_CONFIG.riderX[lane] ?? FOOD_LANE_CONFIG.riderX[1]) * S;
  }

  private riderY() {
    return FOOD_LANE_CONFIG.riderY * S;
  }

  private shift(direction: number) {
    if (this.ended || this.laneTween) return;
    const next = Phaser.Math.Clamp(this.lane + direction, 0, 2);
    if (next === this.lane) return;
    this.lane = next;
    this.laneTween = true;
    this.laneMove?.stop();
    this.laneMove = this.tweens.add({
      targets: this.rider,
      x: this.riderLaneX(next),
      angle: direction * 10,
      duration: 150,
      ease: "Sine.easeOut",
      onComplete: () => {
        this.laneTween = false;
        this.laneMove = this.tweens.add({
          targets: this.rider,
          angle: 0,
          duration: 130,
          ease: "Sine.easeInOut",
        });
      },
    });
  }

  private bindKeys() {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") this.shift(-1);
      if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") this.shift(1);
    };
    window.addEventListener("keydown", onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener("keydown", onKey);
    });
  }

  private readStick() {
    const pads = navigator.getGamepads?.() ?? [];
    let axis = 0;
    for (const pad of pads) {
      if (pad) axis = pad.axes[0] ?? 0;
    }
    if (axis < -0.55 && !this.stickHeld) {
      this.stickHeld = true;
      this.shift(-1);
    } else if (axis > 0.55 && !this.stickHeld) {
      this.stickHeld = true;
      this.shift(1);
    } else if (Math.abs(axis) < 0.3) {
      this.stickHeld = false;
    }
  }

  private pickFood(kind: "healthy" | "junk"): FoodName {
    const list = kind === "healthy" ? this.healthyFoods : JUNK;
    return list[Phaser.Math.Between(0, list.length - 1)].id;
  }

  private fillRoad() {
    const cfg = FOOD_PERSPECTIVE_CONFIG;
    const range = PICKUP_DEPTH - cfg.spawnDepth;
    const seedDepths = [
      cfg.spawnDepth + range * 0.12,
      cfg.spawnDepth + range * 0.34,
      cfg.spawnDepth + range * 0.56,
      cfg.spawnDepth + range * 0.76,
    ];
    const lanes = [1, 0, 2, 1];
    for (let index = 0; index < seedDepths.length; index += 1) {
      this.spawnFood(seedDepths[index], lanes[index]);
    }
  }

  private spawnFood(depth = FOOD_PERSPECTIVE_CONFIG.spawnDepth, lane?: number) {
    const active = this.foods.filter((food) => food.active);
    if (active.length >= 5) return;
    const slot = this.foods.find((food) => !food.active);
    if (!slot) return;
    const kind = Math.random() < Phaser.Math.Linear(0.72, 0.5, this.pace()) ? "healthy" : "junk";
    const open = () => !active.some((food) => Math.abs(food.depth - depth) < 0.24);
    if (!open()) return;
    const lanes = [0, 1, 2];
    const nextLane = lane ?? lanes[Phaser.Math.Between(0, lanes.length - 1)];
    if (nextLane === undefined) return;
    slot.kind = kind;
    slot.lane = nextLane;
    slot.depth = depth;
    slot.spawnDepth = FOOD_PERSPECTIVE_CONFIG.spawnDepth;
    slot.phase = Math.random() * Math.PI * 2;
    slot.active = true;
    slot.sprite.setTexture(this.pickFood(kind));
    slot.sprite.setAngle(0);
    slot.sprite.setAlpha(FOOD_PERSPECTIVE_CONFIG.minOpacity);
    slot.sprite.setVisible(true);
    this.placeFood(slot);
  }

  private placeFood(food: FoodItem) {
    const cfg = FOOD_PERSPECTIVE_CONFIG;
    const lanes = FOOD_LANE_CONFIG;
    const visualProgress = Phaser.Math.Clamp(
      (food.depth - cfg.spawnDepth) / (PICKUP_DEPTH - cfg.spawnDepth),
      0,
      1,
    );

    const pathProgress = Math.pow(visualProgress, cfg.curveYPower);
    const scaleProgress = Phaser.Math.Clamp(pathProgress / cfg.scaleReachProgress, 0, 1);
    const eased = scaleProgress * scaleProgress * (3 - 2 * scaleProgress);
    const scale = Math.min(cfg.minScale + eased * (cfg.maxScale - cfg.minScale), cfg.maxScale);
    const size = cfg.baseSize * scale * S;
    const startX = (lanes.spawnX[food.lane] ?? lanes.spawnX[1]) * S;
    const endX = (lanes.riderX[food.lane] ?? lanes.riderX[1]) * S;
    const x = Phaser.Math.Linear(startX, endX, pathProgress);
    const y = Phaser.Math.Linear(lanes.spawnY * S, lanes.riderY * S, pathProgress);

    const opacityProgress = Phaser.Math.Clamp(visualProgress / cfg.fullOpacityProgress, 0, 1);
    let alpha = Phaser.Math.Linear(cfg.minOpacity, 1, opacityProgress);
    if (food.lane !== this.lane) {
      alpha *= 1 - Phaser.Math.Clamp((food.depth - 0.64) / 0.14, 0, 1);
    }

    const bob = Math.sin(this.elapsed * 3.4 + food.phase) * Phaser.Math.Linear(1.5, 5, visualProgress) * S;
    food.sprite.setPosition(x, y - bob);
    this.fitFood(food.sprite, size);
    food.sprite.setDepth(8 + visualProgress * 18);
    food.sprite.setAngle(0);
    food.sprite.setOrigin(0.5, 1);
    food.sprite.setAlpha(alpha);
    food.shadow.setPosition(x, y + 2);
    food.shadow.setDisplaySize(Math.max(10 * S, size * 0.7), Math.max(5 * S, size * 0.18));
    food.shadow.setDepth(7 + visualProgress * 18);
    food.shadow.setAlpha(alpha * (0.28 + visualProgress * 0.34));
    food.shadow.setVisible(alpha > 0.04);
  }

  private fitFood(sprite: Phaser.GameObjects.Image, size: number) {
    const aspect = sprite.width / Math.max(1, sprite.height);
    let width = aspect >= 1 ? size : size * aspect;
    let height = aspect >= 1 ? size / aspect : size;
    const shortSide = Math.min(width, height);
    const floor = size * 0.42;
    if (shortSide > 0 && shortSide < floor) {
      const lift = Math.min(floor / shortSide, 1.2);
      width *= lift;
      height *= lift;
    }
    sprite.setDisplaySize(width, height);
  }

  private hideFood(food: FoodItem) {
    food.active = false;
    food.sprite.setVisible(false);
    food.sprite.setAlpha(1);
    food.shadow.setVisible(false);
  }

  private collect(food: FoodItem) {
    const x = food.sprite.x;
    const y = food.sprite.y;
    const healthy = food.kind === "healthy";
    if (healthy) this.healthyCount += 1;
    else this.junkCount += 1;
    this.hideFood(food);
    const delta = healthy ? GAME_RULES.healthyFoodPoints : -GAME_RULES.junkFoodPenalty;
    this.score = Math.max(GAME_RULES.minScore, this.score + delta);
    this.scoreText.setText(String(this.score));
    this.tweens.killTweensOf(this.scoreText);
    this.scoreText.setScale(1.28);
    this.tweens.add({ targets: this.scoreText, scale: 1, duration: 180, ease: "Sine.easeOut" });
    this.popup(healthy ? "pop-plus" : "pop-minus");
    this.burst(x, y, healthy);
    this.nudgeRider(healthy);
    if (!healthy) {
      this.cameras.main.shake(120, 0.004);
      this.tweens.killTweensOf(this.hitFlash);
      this.hitFlash.setAlpha(0.2);
      this.tweens.add({ targets: this.hitFlash, alpha: 0, duration: 170, ease: "Sine.easeOut" });
    }
    const soundKey = healthy ? "sfx-good" : "sfx-bad";
    if (this.cache.audio.exists(soundKey)) {
      this.sound.play(soundKey, { volume: healthy ? 0.55 : 0.5 });
    }
  }

  private popup(key: string) {
    const cfg = SCORE_FEEDBACK_CONFIG;
    const x = WIDTH / 2 + cfg.offsetX * S;
    const y = cfg.top * S;
    const pop = this.add.image(x, y, key).setDisplaySize(78 * S, 56 * S).setDepth(cfg.depth);
    pop.setOrigin(0.5);
    pop.setScale(cfg.startScale);
    this.tweens.add({
      targets: pop,
      y: y - cfg.rise * S,
      scale: cfg.endScale,
      alpha: 0,
      duration: cfg.duration,
      ease: "Cubic.easeOut",
      onComplete: () => pop.destroy(),
    });
  }

  private burst(x: number, y: number, healthy: boolean) {
    const colors = healthy ? [0xc6f54a, 0xffd56a, 0xffffff] : [0xff5900, 0x7a1408, 0xffe0c2];
    this.tweens.killTweensOf(this.glow);
    this.glow.setPosition(x, y - 18 * S);
    this.glow.setFillStyle(healthy ? 0xc6f54a : 0xff5900, 0.75);
    this.glow.setScale(0.35);
    this.glow.setAlpha(0.7);
    this.glow.setVisible(true);
    this.tweens.add({
      targets: this.glow,
      scale: 2.2,
      alpha: 0,
      duration: 220,
      ease: "Quad.easeOut",
      onComplete: () => this.glow.setVisible(false),
    });

    for (let i = 0; i < 8; i += 1) {
      const spark = this.sparks[this.sparkCursor % this.sparks.length];
      this.sparkCursor += 1;
      this.tweens.killTweensOf(spark);
      const angle = -Math.PI / 2 + (i - 3.5) * 0.42;
      const dist = (24 + (i % 3) * 12) * S;
      spark.setPosition(x, y - 16 * S);
      spark.setFillStyle(colors[i % colors.length], 1);
      spark.setVisible(true);
      spark.setAlpha(1);
      spark.setScale(1);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * dist,
        y: y - 30 * S + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.25,
        duration: 300,
        ease: "Quad.easeOut",
        onComplete: () => spark.setVisible(false),
      });
    }
  }

  private nudgeRider(healthy: boolean) {
    this.punchTween?.stop();
    this.punching = true;
    this.rider.setScale(this.riderBaseScaleX, this.riderBaseScaleY);
    this.punchTween = this.tweens.add({
      targets: this.rider,
      scaleY: this.riderBaseScaleY * (healthy ? 1.07 : 0.9),
      duration: 70,
      yoyo: true,
      ease: "Sine.easeOut",
      onComplete: () => {
        this.punching = false;
        this.rider.setScale(this.riderBaseScaleX, this.riderBaseScaleY);
      },
    });
  }

  private bakeFoodTextures() {
    for (const food of ALL_FOODS) {
      if (!this.textures.exists(food.id)) continue;
      const image = this.textures.get(food.id).getSourceImage() as HTMLImageElement;
      const width = image.naturalWidth || image.width;
      const height = image.naturalHeight || image.height;
      if (!width || !height) continue;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) continue;
      context.drawImage(image, 0, 0, width, height);
      this.textures.remove(food.id);
      this.textures.addCanvas(food.id, canvas);
    }
  }

  private addShadowTexture() {
    if (this.textures.exists("ground-shadow")) return;
    const graphics = this.add.graphics();
    graphics.fillStyle(0x140804, 0.28);
    graphics.fillEllipse(64, 18, 124, 34);
    graphics.fillStyle(0x140804, 0.7);
    graphics.fillEllipse(64, 18, 72, 18);
    graphics.generateTexture("ground-shadow", 128, 36);
    graphics.destroy();
  }

  private finish() {
    this.ended = true;
    this.timeText.setText("0");
    this.time.delayedCall(700, () =>
      this.onComplete({ score: this.score, healthy: this.healthyCount, junk: this.junkCount }),
    );
  }
}
