import React, { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "./i18n";

const KEY_BINDINGS = {
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyA: "left",
  KeyD: "right",
  ArrowUp: "jump",
  KeyW: "jump",
  Space: "jump",
  KeyZ: "jump",
  KeyX: "jump"
};

const TILE = 32;
const CANVAS_WIDTH = 768;
const CANVAS_HEIGHT = 432;
const GROUND_Y = CANVAS_HEIGHT - TILE * 2;
const HERO_WIDTH = 28;
const HERO_HEIGHT = 32;

const PHYSICS = {
  gravity: 2200,
  moveAccel: 1300,
  groundDrag: 0.82,
  airDrag: 0.94,
  maxSpeed: 220,
  jumpVelocity: -620,
  maxJumpHold: 0.18,
  holdGravity: 600,
  releaseGravity: 1800,
  maxFallSpeed: 900,
  stompBounce: -420
};

const ENEMY_TEMPLATE = {
  width: 28,
  height: 26,
  speed: 60
};

export default function MarioGame({ onExit }) {
  const { t, language } = useI18n();
  const copy = useMemo(() => {
    return {
      navBack: t("nav.backToLobby"),
      stageLabel: t("mario.stageLabel"),
      hud: {
        coins: (count) => t("mario.hud.coins", { count: String(count).padStart(2, "0") }),
        world: t("mario.hud.world"),
        time: (time) => t("mario.hud.time", { time: String(time).padStart(3, "0") })
      },
      controls: {
        move: t("mario.controls.move"),
        jump: t("mario.controls.jump")
      },
      banner: {
        tryAgain: t("mario.banner.tryAgain"),
        courseClear: t("mario.banner.courseClear")
      }
    };
  }, [language, t]);
  const canvasRef = useRef(null);
  const coinsLabelRef = useRef(null);
  const timeLabelRef = useRef(null);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const hud = {
      coins: coinsLabelRef.current,
      time: timeLabelRef.current
    };

    const blueprint = createBlueprint();
    const state = createInitialState(blueprint, copy);
    const input = createInputState();
    let disposed = false;

    const events = {
      setBanner(payload) {
        if (disposed) return;
        setBanner(payload);
      }
    };

    const keydown = (event) => {
      const mapped = KEY_BINDINGS[event.code];
      if (!mapped) return;
      if (mapped === "left") input.left = true;
      if (mapped === "right") input.right = true;
      if (mapped === "jump") {
        if (!input.jumpHeld) input.jumpQueued = true;
        input.jumpHeld = true;
      }
      event.preventDefault();
    };

    const keyup = (event) => {
      const mapped = KEY_BINDINGS[event.code];
      if (!mapped) return;
      if (mapped === "left") input.left = false;
      if (mapped === "right") input.right = false;
      if (mapped === "jump") {
        input.jumpHeld = false;
      }
      event.preventDefault();
    };

    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);

    let last = performance.now();
    let accumulator = 0;
    const STEP = 1 / 60;
    let rafId = 0;

    const frame = (now) => {
      const delta = Math.min(0.25, (now - last) / 1000);
      last = now;
      accumulator += delta;

      while (accumulator >= STEP) {
        updateGame(state, input, STEP, events, hud, canvas);
        accumulator -= STEP;
      }

      drawGame(ctx, state);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
    };
  }, [copy]);

  return (
    <div className="game-experience game-experience--mario">
      <button type="button" className="nav-back-button" onClick={onExit}>
        {copy.navBack}
      </button>
      <section className="mario-stage" aria-label={copy.stageLabel}>
        <div className="mario-hud">
          <span ref={coinsLabelRef}>{copy.hud.coins(0)}</span>
          <span>{copy.hud.world}</span>
          <span ref={timeLabelRef}>{copy.hud.time(320)}</span>
        </div>
        <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="mario-canvas" />
        {banner && (
          <div className={`mario-banner mario-banner--${banner.type}`}>
            {banner.text}
          </div>
        )}
        <div className="mario-controls">
          <p>{copy.controls.move}</p>
          <p>{copy.controls.jump}</p>
        </div>
      </section>
    </div>
  );
}

function createInputState() {
  return {
    left: false,
    right: false,
    jumpHeld: false,
    jumpQueued: false
  };
}

function createInitialState(blueprint, copy) {
  const hero = {
    x: blueprint.start.x,
    y: blueprint.start.y,
    width: HERO_WIDTH,
    height: HERO_HEIGHT,
    vx: 0,
    vy: 0,
    onGround: false,
    direction: 1,
    jumpActive: false,
    jumpHoldTime: 0,
    prevBottom: blueprint.start.y + HERO_HEIGHT
  };

  return {
    hero,
    blueprint,
    level: instantiateLevel(blueprint),
    stats: {
      coins: 0,
      score: 0
    },
    cameraX: 0,
    timer: 320,
    phase: "play",
    resetTimer: 0,
    win: false,
    banner: null,
    bannerDirty: true,
    effects: [],
    copy
  };
}

function instantiateLevel(blueprint) {
  const ground = blueprint.ground.map((segment) => ({
    kind: "ground",
    x: segment.x,
    y: GROUND_Y,
    width: segment.width,
    height: TILE * 2
  }));

  const blocks = blueprint.blocks.flatMap((block) => {
    const span = block.span ?? 1;
    const entries = [];
    for (let i = 0; i < span; i++) {
      entries.push({
        kind: block.kind,
        x: block.x + i * TILE,
        baseY: block.y,
        y: block.y,
        width: TILE,
        height: TILE,
        used: false,
        bumpOffset: 0,
        bumpVelocity: 0
      });
    }
    return entries;
  });

  const coins = blueprint.coins.map((coin) => ({
    x: coin.x,
    y: coin.y,
    collected: false,
    pulse: Math.random()
  }));

  const enemies = blueprint.enemies.map((enemy) => ({
    kind: "goomba",
    x: enemy.x,
    y: GROUND_Y - ENEMY_TEMPLATE.height,
    width: ENEMY_TEMPLATE.width,
    height: ENEMY_TEMPLATE.height,
    vx: -enemy.speed,
    vy: 0,
    speed: enemy.speed,
    rangeLeft: enemy.range[0],
    rangeRight: enemy.range[1],
    direction: -1,
    dead: false,
    deathTimer: 0.5
  }));

  return {
    ground,
    blocks,
    coins,
    enemies,
    flag: {
      x: blueprint.flag.x,
      y: blueprint.flag.y,
      height: blueprint.flag.height,
      raise: 0
    },
    colliderPool: []
  };
}

function createBlueprint() {
  const groundSegments = [
    { x: -TILE * 2, width: TILE * 58 },
    { x: TILE * 60, width: TILE * 10 },
    { x: TILE * 76, width: TILE * 8 },
    { x: TILE * 90, width: TILE * 12 },
    { x: TILE * 110, width: TILE * 10 }
  ];

  const blocks = [
    { x: TILE * 12, y: GROUND_Y - TILE * 3, kind: "brick" },
    { x: TILE * 13, y: GROUND_Y - TILE * 3, kind: "question" },
    { x: TILE * 14, y: GROUND_Y - TILE * 3, kind: "brick" },
    { x: TILE * 20, y: GROUND_Y - TILE * 4, kind: "question" },
    { x: TILE * 21, y: GROUND_Y - TILE * 4, kind: "question" },
    { x: TILE * 22, y: GROUND_Y - TILE * 4, kind: "question" },
    { x: TILE * 32, y: GROUND_Y - TILE * 5, kind: "brick" },
    { x: TILE * 33, y: GROUND_Y - TILE * 5, kind: "question" },
    { x: TILE * 34, y: GROUND_Y - TILE * 5, kind: "brick" },
    { x: TILE * 47, y: GROUND_Y - TILE * 4, kind: "brick" },
    { x: TILE * 48, y: GROUND_Y - TILE * 4, kind: "brick" },
    { x: TILE * 64, y: GROUND_Y - TILE * 2, span: 3, kind: "platform" },
    { x: TILE * 65, y: GROUND_Y - TILE * 3, span: 2, kind: "platform" },
    { x: TILE * 102, y: GROUND_Y - TILE * 2, span: 2, kind: "platform" }
  ];

  const coins = [
    { x: TILE * 13 + TILE / 2, y: GROUND_Y - TILE * 4 - 10 },
    { x: TILE * 21 + TILE / 2, y: GROUND_Y - TILE * 5 - 12 },
    { x: TILE * 22 + TILE / 2, y: GROUND_Y - TILE * 5 - 12 },
    { x: TILE * 32 + TILE / 2, y: GROUND_Y - TILE * 6 - 10 },
    { x: TILE * 64 + TILE * 1.5, y: GROUND_Y - TILE * 3 - 12 },
    { x: TILE * 72 + TILE / 2, y: GROUND_Y - TILE * 3 - 12 },
    { x: TILE * 107 + TILE / 2, y: GROUND_Y - TILE * 3 - 12 },
    { x: TILE * 112 + TILE / 2, y: GROUND_Y - TILE * 4 - 12 }
  ];

  const enemies = [
    { x: TILE * 26, range: [TILE * 22, TILE * 36], speed: ENEMY_TEMPLATE.speed },
    { x: TILE * 78, range: [TILE * 76, TILE * 84], speed: ENEMY_TEMPLATE.speed + 10 }
  ];

  const startX = TILE * 3;

  return {
    start: {
      x: startX,
      y: GROUND_Y - HERO_HEIGHT
    },
    ground: groundSegments,
    blocks,
    coins,
    enemies,
    flag: {
      x: TILE * 120,
      y: GROUND_Y - TILE * 7,
      height: TILE * 7
    },
    levelLength: TILE * 128
  };
}

function updateGame(state, input, dt, events, hud, canvas) {
  const { hero } = state;
  hero.prevBottom = hero.y + hero.height;

  updateBlockBumps(state.level.blocks, dt);

  if (state.phase === "reset") {
    state.resetTimer -= dt;
    if (state.resetTimer <= 0) {
      resetState(state);
      clearBanner(state, events);
    }
    tickBanner(state, dt, events);
    updateHUD(state, hud);
    return;
  }

  if (!state.win) {
    applyInput(hero, input, dt);
  } else {
    hero.vx = Math.min(hero.vx + PHYSICS.moveAccel * dt * 0.3, PHYSICS.maxSpeed * 0.4);
    hero.direction = 1;
  }

  applyGravity(hero, input, dt, state.win);

  const colliders = collectColliders(state.level);

  moveEntityX(hero, colliders, dt, () => {});
  hero.onGround = moveEntityY(hero, colliders, dt, (collider, axis, dir) => {
    if (axis === "y" && dir < 0 && (collider.kind === "question" || collider.kind === "brick" || collider.kind === "platform")) {
      handleBlockHit(collider, state);
    }
  });

  if (!state.win && hero.y > canvas.height + 160) {
    triggerDeath(state, events);
  }

  updateCoins(state);
  updateEnemies(state, dt, colliders);

  if (!state.win) {
    handleEnemyCollisions(state, events);
    handleFlag(state, events, dt);
  } else {
    raiseFlag(state.level.flag, dt);
  }

  updateEffects(state.effects, dt);

  state.cameraX = clamp(hero.x - canvas.width * 0.35, 0, state.blueprint.levelLength - canvas.width);

  if (!state.win) {
    state.timer = Math.max(0, state.timer - dt);
    if (state.timer === 0) {
      triggerDeath(state, events);
    }
  }

  tickBanner(state, dt, events);
  updateHUD(state, hud);

  input.jumpQueued = false;
}

function applyInput(hero, input, dt) {
  if (input.left && !input.right) {
    hero.vx = Math.max(hero.vx - PHYSICS.moveAccel * dt, -PHYSICS.maxSpeed);
    hero.direction = -1;
  } else if (input.right && !input.left) {
    hero.vx = Math.min(hero.vx + PHYSICS.moveAccel * dt, PHYSICS.maxSpeed);
    hero.direction = 1;
  } else {
    hero.vx *= hero.onGround ? PHYSICS.groundDrag : PHYSICS.airDrag;
    if (Math.abs(hero.vx) < 2) hero.vx = 0;
  }

  if (input.jumpQueued && hero.onGround) {
    hero.vy = PHYSICS.jumpVelocity;
    hero.onGround = false;
    hero.jumpActive = true;
    hero.jumpHoldTime = 0;
  }

  if (hero.onGround) {
    hero.jumpActive = false;
    hero.jumpHoldTime = 0;
  }

  if (hero.jumpActive) {
    hero.jumpHoldTime += dt;
    if (!input.jumpHeld || hero.jumpHoldTime > PHYSICS.maxJumpHold) {
      hero.jumpActive = false;
    }
  }
}

function applyGravity(hero, input, dt, winPhase) {
  const gravity = hero.jumpActive ? PHYSICS.holdGravity : PHYSICS.gravity;
  hero.vy += gravity * dt;
  if (!winPhase && !input.jumpHeld && hero.vy < 0 && !hero.jumpActive) {
    hero.vy += PHYSICS.releaseGravity * dt;
  }
  hero.vy = Math.min(hero.vy, PHYSICS.maxFallSpeed);
}

function updateBlockBumps(blocks, dt) {
  for (const block of blocks) {
    if (block.bumpVelocity !== 0 || block.bumpOffset !== 0) {
      block.bumpOffset += block.bumpVelocity * dt;
      block.bumpVelocity += 720 * dt;
      if (block.bumpOffset >= 0) {
        block.bumpOffset = 0;
        block.bumpVelocity = 0;
      }
      block.y = block.baseY + block.bumpOffset;
    }
  }
}

function collectColliders(level) {
  const colliders = level.colliderPool;
  colliders.length = 0;
  for (const ground of level.ground) {
    colliders.push(ground);
  }
  for (const block of level.blocks) {
    colliders.push(block);
  }
  return colliders;
}

function moveEntityX(entity, colliders, dt, onCollide) {
  if (entity.vx === 0) return;
  entity.x += entity.vx * dt;
  const dir = Math.sign(entity.vx);
  for (const collider of colliders) {
    if (!rectsOverlap(entity, collider)) continue;
    if (dir > 0) {
      entity.x = collider.x - entity.width;
    } else if (dir < 0) {
      entity.x = collider.x + collider.width;
    }
    entity.vx = 0;
    onCollide(collider, "x", dir);
  }
}

function moveEntityY(entity, colliders, dt, onCollide) {
  entity.y += entity.vy * dt;
  const dir = Math.sign(entity.vy);
  let grounded = false;
  for (const collider of colliders) {
    if (!rectsOverlap(entity, collider)) continue;
    if (dir > 0) {
      entity.y = collider.y - entity.height;
      grounded = true;
    } else if (dir < 0) {
      entity.y = collider.y + collider.height;
    }
    entity.vy = 0;
    onCollide(collider, "y", dir);
  }
  return grounded;
}

function handleBlockHit(block, state) {
  if (block.bumpVelocity === 0) {
    block.bumpVelocity = -140;
  }

  if (block.kind === "question" && !block.used) {
    block.used = true;
    state.stats.coins += 1;
    state.effects.push(createCoinEffect(block.x + TILE / 2, block.y - 10));
  }
}

function createCoinEffect(x, y) {
  return {
    type: "coin",
    x,
    y,
    vy: -220,
    life: 0.6
  };
}

function updateCoins(state) {
  const { hero } = state;
  for (const coin of state.level.coins) {
    if (coin.collected) continue;
    if (pointInRect(coin.x, coin.y, hero)) {
      coin.collected = true;
      state.stats.coins += 1;
      state.effects.push(createCoinEffect(coin.x, coin.y - 10));
    } else {
      coin.pulse += 0.12;
    }
  }
}

function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height;
}

function updateEnemies(state, dt, colliders) {
  const survivors = [];
  for (const enemy of state.level.enemies) {
    if (enemy.dead) {
      enemy.deathTimer -= dt;
      if (enemy.deathTimer > 0) {
        survivors.push(enemy);
      }
      continue;
    }

    enemy.vx = enemy.direction * enemy.speed;
    moveEntityX(enemy, colliders, dt, () => {
      enemy.direction *= -1;
      enemy.vx = enemy.direction * enemy.speed;
    });

    enemy.vy += PHYSICS.gravity * dt;
    moveEntityY(enemy, colliders, dt, () => {});

    if (enemy.x < enemy.rangeLeft) {
      enemy.x = enemy.rangeLeft;
      enemy.direction = 1;
    }
    if (enemy.x > enemy.rangeRight) {
      enemy.x = enemy.rangeRight;
      enemy.direction = -1;
    }

    survivors.push(enemy);
  }

  state.level.enemies = survivors;
}

function handleEnemyCollisions(state, events) {
  const { hero } = state;
  for (const enemy of state.level.enemies) {
    if (enemy.dead) continue;
    if (!rectsOverlap(hero, enemy)) continue;
    const stompable = hero.prevBottom <= enemy.y + enemy.height * 0.4 && hero.vy > 0;
    if (stompable) {
      enemy.dead = true;
      enemy.vx = 0;
      enemy.vy = 0;
      enemy.deathTimer = 0.35;
      hero.vy = PHYSICS.stompBounce;
      hero.jumpActive = false;
      state.effects.push({ type: "spark", x: enemy.x + enemy.width / 2, y: enemy.y });
    } else {
      triggerDeath(state, events);
    }
  }
}

function handleFlag(state, events, dt) {
  const { hero } = state;
  const { flag } = state.level;
  if (hero.x + hero.width >= flag.x && hero.x <= flag.x + TILE && hero.y + hero.height >= flag.y) {
    if (!state.win) {
      state.win = true;
      state.phase = "win";
      const text = state.copy?.banner?.courseClear ?? "COURSE CLEAR!";
      showBanner(state, events, "win", text, Infinity);
    }
    raiseFlag(flag, dt);
  }
}

function raiseFlag(flag, dt) {
  flag.raise = clamp(flag.raise + dt * 0.4, 0, 1);
}

function triggerDeath(state, events) {
  if (state.phase === "reset" || state.win) return;
  state.phase = "reset";
  state.resetTimer = 1.4;
  const text = state.copy?.banner?.tryAgain ?? "TRY AGAIN";
  showBanner(state, events, "fail", text, 1.2);
}

function resetState(state) {
  const { blueprint, hero } = state;
  state.level = instantiateLevel(blueprint);
  hero.x = blueprint.start.x;
  hero.y = blueprint.start.y;
  hero.vx = 0;
  hero.vy = 0;
  hero.onGround = false;
  hero.direction = 1;
  hero.jumpActive = false;
  hero.jumpHoldTime = 0;
  hero.prevBottom = hero.y + hero.height;
  state.cameraX = 0;
  state.timer = 320;
  state.phase = "play";
  state.win = false;
  state.stats.coins = 0;
  state.stats.score = 0;
  state.effects = [];
}

function showBanner(state, events, type, text, duration) {
  state.banner = {
    type,
    text,
    duration,
    timer: duration
  };
  state.bannerDirty = true;
  events.setBanner({ type, text });
}

function clearBanner(state, events) {
  if (!state.banner) {
    events.setBanner(null);
    return;
  }
  state.banner = null;
  state.bannerDirty = true;
  events.setBanner(null);
}

function tickBanner(state, dt, events) {
  if (!state.banner) return;
  if (state.banner.duration === Infinity) return;
  state.banner.timer -= dt;
  if (state.banner.timer <= 0) {
    state.banner = null;
    events.setBanner(null);
  }
}

function updateHUD(state, hud) {
  if (hud.coins) {
    if (state.copy?.hud?.coins) {
      hud.coins.textContent = state.copy.hud.coins(state.stats.coins);
    } else {
      hud.coins.textContent = `COINS x${String(state.stats.coins).padStart(2, "0")}`;
    }
  }
  if (hud.time) {
    const timeValue = Math.max(0, Math.floor(state.timer));
    if (state.copy?.hud?.time) {
      hud.time.textContent = state.copy.hud.time(timeValue);
    } else {
      hud.time.textContent = `TIME ${String(timeValue).padStart(3, "0")}`;
    }
  }
}

function updateEffects(effects, dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const effect = effects[i];
    if (effect.type === "coin") {
      effect.y += effect.vy * dt;
      effect.vy += PHYSICS.gravity * dt * 0.4;
      effect.life -= dt;
      if (effect.life <= 0) {
        effects.splice(i, 1);
      }
    } else if (effect.type === "spark") {
      effect.life = (effect.life ?? 0.35) - dt;
      if (effect.life <= 0) {
        effects.splice(i, 1);
      }
    }
  }
}

function drawGame(ctx, state) {
  const { width, height } = ctx.canvas;
  drawBackdrop(ctx, width, height, state.cameraX);

  ctx.save();
  ctx.translate(-state.cameraX, 0);
  drawGround(ctx, state.level.ground);
  drawBlocks(ctx, state.level.blocks);
  drawCoins(ctx, state.level.coins);
  drawEffectsWorld(ctx, state.effects);
  drawFlagPole(ctx, state.level.flag);
  drawEnemies(ctx, state.level.enemies);
  drawHero(ctx, state.hero);
  drawCastle(ctx, state.blueprint.flag.x + TILE * 3, GROUND_Y);
  ctx.restore();
}

function drawBackdrop(ctx, width, height, cameraX) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#7fc4ff");
  sky.addColorStop(1, "#a9ddff");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const parallax = cameraX * 0.3;

  drawCloud(ctx, 120 - parallax % (width + 200), 86, 1.1);
  drawCloud(ctx, 420 - parallax % (width + 280), 60, 1);
  drawCloud(ctx, 700 - parallax % (width + 320), 110, 0.9);

  drawHill(ctx, 80 - cameraX * 0.4, height - 32, 220, 120);
  drawHill(ctx, 380 - cameraX * 0.25, height - 28, 320, 160);
}

function drawGround(ctx, segments) {
  ctx.fillStyle = "#e9d07a";
  for (const segment of segments) {
    ctx.fillRect(segment.x, segment.y, segment.width, segment.height);
    const brickCount = Math.floor(segment.width / 32);
    for (let i = 0; i < brickCount; i++) {
      const x = segment.x + i * 32;
      ctx.fillStyle = i % 2 === 0 ? "#d29d47" : "#c58532";
      ctx.fillRect(x, segment.y + segment.height - 18, 32, 18);
    }
  }
}

function drawBlocks(ctx, blocks) {
  for (const block of blocks) {
    if (block.kind === "platform") {
      ctx.fillStyle = "#b76a2e";
      ctx.fillRect(block.x, block.y, block.width, block.height);
      ctx.fillStyle = "#dca64f";
      ctx.fillRect(block.x + 4, block.y + 4, block.width - 8, block.height / 2);
      continue;
    }

    if (block.kind === "brick") {
      ctx.fillStyle = "#b7421f";
      ctx.fillRect(block.x, block.y, block.width, block.height);
      ctx.strokeStyle = "#7a2514";
      ctx.lineWidth = 2;
      ctx.strokeRect(block.x + 2, block.y + 2, block.width - 4, block.height - 4);
      continue;
    }

    const faceColor = block.used ? "#9c9c9c" : "#f1c853";
    const borderColor = block.used ? "#696969" : "#8b5a1b";
    ctx.fillStyle = faceColor;
    ctx.fillRect(block.x, block.y, block.width, block.height);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(block.x + 1, block.y + 1, block.width - 2, block.height - 2);
    if (!block.used) {
      ctx.fillStyle = "#8b5a1b";
      ctx.fillRect(block.x + block.width / 2 - 4, block.y + block.height / 2 - 10, 8, 8);
      ctx.fillRect(block.x + block.width / 2 - 12, block.y + block.height / 2, 24, 4);
    }
  }
}

function drawCoins(ctx, coins) {
  ctx.save();
  ctx.fillStyle = "#fedd5b";
  ctx.strokeStyle = "#b77c1b";
  ctx.lineWidth = 2;
  for (const coin of coins) {
    if (coin.collected) continue;
    const bob = Math.sin(coin.pulse) * 4;
    ctx.beginPath();
    ctx.ellipse(coin.x, coin.y + bob, 10, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawEffectsWorld(ctx, effects) {
  for (const effect of effects) {
    if (effect.type === "coin") {
      ctx.fillStyle = "#ffed6a";
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (effect.type === "spark") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.fillRect(effect.x - 6, effect.y - 6, 12, 12);
    }
  }
}

function drawFlagPole(ctx, flag) {
  ctx.fillStyle = "#f8f8f8";
  ctx.fillRect(flag.x, flag.y, 6, flag.height + TILE * 2);
  ctx.fillStyle = "#ff5252";
  const flagHeight = 36;
  const top = flag.y + (flag.height + TILE * 2) * (1 - flag.raise);
  ctx.beginPath();
  ctx.moveTo(flag.x + 6, top + flagHeight / 2);
  ctx.lineTo(flag.x + 6 + 38, top + flagHeight / 2 - flagHeight / 2);
  ctx.lineTo(flag.x + 6 + 38, top + flagHeight / 2 + flagHeight / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(flag.x + 3, flag.y, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawEnemies(ctx, enemies) {
  for (const enemy of enemies) {
    ctx.save();
    ctx.translate(enemy.x + enemy.width / 2, enemy.y + enemy.height);
    ctx.scale(enemy.direction, 1);
    ctx.translate(-enemy.width / 2, -enemy.height);
    ctx.fillStyle = enemy.dead ? "#7c3a1f" : "#b64b1e";
    if (enemy.dead) {
      ctx.fillRect(0, enemy.height - 12, enemy.width, 12);
    } else {
      ctx.fillRect(0, 4, enemy.width, enemy.height - 4);
      ctx.fillStyle = "#fbe7c8";
      ctx.fillRect(6, 0, enemy.width - 12, 12);
      ctx.fillStyle = "#2e2e2e";
      ctx.fillRect(4, enemy.height - 6, 10, 6);
      ctx.fillRect(enemy.width - 14, enemy.height - 6, 10, 6);
    }
    ctx.restore();
  }
}

function drawHero(ctx, hero) {
  ctx.save();
  ctx.translate(hero.x + hero.width / 2, hero.y + hero.height);
  ctx.scale(hero.direction, 1);
  ctx.translate(-hero.width / 2, -hero.height);
  ctx.fillStyle = "#d94f2b";
  ctx.fillRect(6, 0, hero.width - 12, hero.height - 18);
  ctx.fillStyle = "#f7cf72";
  ctx.fillRect(0, hero.height - 18, hero.width, 18);
  ctx.fillStyle = "#2d2d2d";
  ctx.fillRect(2, hero.height - 4, 10, 4);
  ctx.fillRect(hero.width - 12, hero.height - 4, 10, 4);
  ctx.fillStyle = "#fbe1c0";
  ctx.fillRect(6, 4, hero.width - 12, 10);
  ctx.restore();
}

function drawCastle(ctx, baseX, groundY) {
  const width = TILE * 4;
  const height = TILE * 3.5;
  ctx.fillStyle = "#b74f2a";
  ctx.fillRect(baseX, groundY - height, width, height);
  ctx.fillStyle = "#89351e";
  ctx.fillRect(baseX + 12, groundY - height + 18, width - 24, height - 26);
  ctx.fillStyle = "#2d2d2d";
  ctx.fillRect(baseX + width / 2 - 18, groundY - 36, 36, 36);
}

function drawCloud(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.arc(20, -12, 16, 0, Math.PI * 2);
  ctx.arc(48, 0, 18, 0, Math.PI * 2);
  ctx.arc(68, -10, 14, 0, Math.PI * 2);
  ctx.arc(86, 4, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHill(ctx, x, ground, width, height) {
  const gradient = ctx.createLinearGradient(0, ground - height, 0, ground);
  gradient.addColorStop(0, "#78c467");
  gradient.addColorStop(1, "#3a8a3d");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(x, ground);
  ctx.quadraticCurveTo(x + width / 2, ground - height, x + width, ground);
  ctx.closePath();
  ctx.fill();
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
