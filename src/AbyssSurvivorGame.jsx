import React, { useEffect, useRef, useState } from "react";

const KEY_BINDINGS = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right"
};

const CANVAS_WIDTH = 832;
const CANVAS_HEIGHT = 480;
const WORLD_WIDTH = 1920;
const WORLD_HEIGHT = 1080;

const HERO_STATS = {
  speed: 220,
  maxHealth: 5,
  fireCooldown: 0.9,
  projectileSpeed: 420,
  damage: 10
};

const SURVIVAL_GOAL = 180; // seconds

const XP_TABLE = [0, 20, 45, 80, 130, 190, 260, 340, 430, 540];

export default function AbyssSurvivorGame({ onExit }) {
  const canvasRef = useRef(null);
  const hudRef = useRef({ time: null, level: null, health: null });
  const timeLabelRef = useRef(null);
  const levelLabelRef = useRef(null);
  const healthLabelRef = useRef(null);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    hudRef.current = {
      time: timeLabelRef.current,
      level: levelLabelRef.current,
      health: healthLabelRef.current
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const input = createInputState();
    const state = createInitialState();
    let disposed = false;

    const events = {
      setBanner(payload) {
        if (disposed) return;
        setBanner(payload);
      }
    };

    const keydown = (event) => {
      const action = KEY_BINDINGS[event.code];
      if (!action) return;
      input[action] = true;
      event.preventDefault();
    };

    const keyup = (event) => {
      const action = KEY_BINDINGS[event.code];
      if (!action) return;
      input[action] = false;
      event.preventDefault();
    };

    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);

    let last = performance.now();
    let rafId = 0;

    const frame = (now) => {
      const dt = Math.min(0.2, (now - last) / 1000);
      last = now;

      updateGame(state, input, dt, events, hudRef.current, canvas);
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
  }, []);

  return (
    <div className="game-experience game-experience--abyss">
      <button type="button" className="nav-back-button" onClick={onExit}>
        {"<< LOBBY"}
      </button>
      <section className="abyss-stage" aria-label="Survive the abyssal swarm">
        <div className="abyss-hud">
          <span ref={timeLabelRef}>DEPTH 000s</span>
          <span ref={levelLabelRef}>LEVEL 1</span>
          <span ref={healthLabelRef}>PRESSURE ♥♥♥♥♥</span>
        </div>
        <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="abyss-canvas" />
        {banner && (
          <div className={`abyss-banner abyss-banner--${banner.type}`}>
            {banner.text}
          </div>
        )}
        <div className="abyss-controls">
          <p>SWIM: WASD / ARROWS</p>
          <p>AUTOFIRE: SONAR BLASTS</p>
          <p>GOAL: SURVIVE 180s</p>
        </div>
      </section>
    </div>
  );
}

function createInputState() {
  return {
    up: false,
    down: false,
    left: false,
    right: false
  };
}

function createInitialState() {
  return {
    phase: "play",
    elapsed: 0,
    hero: {
      x: WORLD_WIDTH / 2,
      y: WORLD_HEIGHT / 2,
      vx: 0,
      vy: 0,
      health: HERO_STATS.maxHealth,
      fireTimer: 0,
      angle: 0,
      xp: 0,
      level: 1,
      xpForNext: XP_TABLE[1] || 40,
      invuln: 0
    },
    camera: { x: 0, y: 0 },
    projectiles: [],
    enemies: [],
    xpGems: [],
    bubbles: spawnBubbles(),
    spawnTimer: 0,
    spawnInterval: 2.2,
    ambientTimer: 0,
    banner: null
  };
}

function updateGame(state, input, dt, events, hud, canvas) {
  if (state.phase === "play") {
    state.elapsed = Math.min(SURVIVAL_GOAL, state.elapsed + dt);
    if (state.elapsed >= SURVIVAL_GOAL) {
      triggerWin(state, events);
    }

    updateHero(state.hero, input, dt);
    state.hero.fireTimer -= dt;
    if (state.hero.fireTimer <= 0) {
      firePulse(state);
      state.hero.fireTimer = HERO_STATS.fireCooldown * Math.max(0.35, 1 - state.hero.level * 0.05);
    }

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnEnemies(state);
      state.spawnInterval = Math.max(0.8, state.spawnInterval * 0.97);
      state.spawnTimer = state.spawnInterval;
    }

    updateEnemies(state, dt);
    updateProjectiles(state, dt);
    handleCollisions(state, dt, events);
    updateXpGems(state, dt);
    state.ambientTimer += dt;
  }

  updateBubbles(state.bubbles, dt);
  updateCamera(state, canvas);
  updateHUD(state, hud);
  tickBanner(state, dt, events);
}

function updateHero(hero, input, dt) {
  const accel = HERO_STATS.speed;
  let mx = 0;
  let my = 0;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;

  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my) || 1;
    mx /= len;
    my /= len;
    hero.vx = mx * accel;
    hero.vy = my * accel;
    hero.angle = Math.atan2(my, mx);
  } else {
    hero.vx *= 0.86;
    hero.vy *= 0.86;
    if (Math.abs(hero.vx) < 1) hero.vx = 0;
    if (Math.abs(hero.vy) < 1) hero.vy = 0;
  }

  hero.x = clamp(hero.x + hero.vx * dt, 80, WORLD_WIDTH - 80);
  hero.y = clamp(hero.y + hero.vy * dt, 80, WORLD_HEIGHT - 80);
}

function firePulse(state) {
  const { hero, projectiles } = state;
  const bolts = 6;
  const spread = (Math.PI * 2) / bolts;
  for (let i = 0; i < bolts; i++) {
    const angle = hero.angle + i * spread;
    projectiles.push({
      x: hero.x,
      y: hero.y,
      vx: Math.cos(angle) * HERO_STATS.projectileSpeed,
      vy: Math.sin(angle) * HERO_STATS.projectileSpeed,
      life: 1.4
    });
  }
}

function spawnEnemies(state) {
  const waveSize = Math.floor(4 + state.elapsed * 0.5);
  for (let i = 0; i < waveSize; i++) {
    const edge = Math.floor(Math.random() * 4);
    let x = 0;
    let y = 0;
    if (edge === 0) {
      x = Math.random() * WORLD_WIDTH;
      y = -60;
    } else if (edge === 1) {
      x = WORLD_WIDTH + 60;
      y = Math.random() * WORLD_HEIGHT;
    } else if (edge === 2) {
      x = Math.random() * WORLD_WIDTH;
      y = WORLD_HEIGHT + 60;
    } else {
      x = -60;
      y = Math.random() * WORLD_HEIGHT;
    }
    const speed = 70 + state.elapsed * 0.8 + Math.random() * 40;
    const maxHealth = 18 + state.elapsed * 0.6;
    state.enemies.push({
      x,
      y,
      speed,
      maxHealth,
      health: maxHealth,
      damage: 1,
      wobble: Math.random() * Math.PI * 2
    });
  }
}

function updateEnemies(state, dt) {
  const { enemies, hero } = state;
  for (const enemy of enemies) {
    const dx = hero.x - enemy.x;
    const dy = hero.y - enemy.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    const wobbleX = Math.cos(enemy.wobble) * 14 * dt;
    const wobbleY = Math.sin(enemy.wobble) * 14 * dt;
    enemy.x += nx * enemy.speed * dt + wobbleX;
    enemy.y += ny * enemy.speed * dt + wobbleY;
    enemy.wobble += dt * 1.6;
  }
}

function updateProjectiles(state, dt) {
  const { projectiles } = state;
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const bolt = projectiles[i];
    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;
    bolt.life -= dt;
    if (bolt.life <= 0 || bolt.x < -120 || bolt.x > WORLD_WIDTH + 120 || bolt.y < -120 || bolt.y > WORLD_HEIGHT + 120) {
      projectiles.splice(i, 1);
    }
  }
}

function handleCollisions(state, dt, events) {
  const { hero, enemies, projectiles, xpGems } = state;

  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    let damaged = false;
    for (let j = projectiles.length - 1; j >= 0; j--) {
      const bolt = projectiles[j];
      if (distanceSquared(enemy, bolt) < 48 * 48) {
        projectiles.splice(j, 1);
        enemy.health -= HERO_STATS.damage;
        damaged = true;
        if (enemy.health <= 0) {
          enemies.splice(i, 1);
          spawnXpGem(xpGems, enemy.x, enemy.y, 8 + Math.random() * 8);
          break;
        }
      }
    }
    if (damaged) continue;

    if (distanceSquared(enemy, hero) < 52 * 52) {
      if (hero.invuln && hero.invuln > 0) {
        continue;
      }
      hero.health -= enemy.damage;
      hero.invuln = 1.2;
      if (hero.health <= 0) {
        triggerFail(state, events);
        break;
      }
    }
  }

  if (hero.invuln) {
    hero.invuln = Math.max(0, hero.invuln - dt);
  }
}

function updateXpGems(state, dt) {
  const { xpGems, hero } = state;
  for (let i = xpGems.length - 1; i >= 0; i--) {
    const gem = xpGems[i];
    const dx = hero.x - gem.x;
    const dy = hero.y - gem.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 36) {
      hero.xp += gem.value;
      xpGems.splice(i, 1);
      checkLevelUp(hero);
      continue;
    }
    const pull = dist < 160 ? 120 / Math.max(40, dist) : 0;
    gem.vx = (gem.vx || 0) * 0.92 + (dx / Math.max(1, dist)) * pull;
    gem.vy = (gem.vy || 0) * 0.92 + (dy / Math.max(1, dist)) * pull;
    gem.x += (gem.vx || 0) * dt * 40;
    gem.y += (gem.vy || 0) * dt * 40;
  }
}

function checkLevelUp(hero) {
  while (hero.level < XP_TABLE.length && hero.xp >= XP_TABLE[hero.level]) {
    hero.level += 1;
    hero.xpForNext = XP_TABLE[hero.level] || hero.xp + 999;
  }
}

function spawnXpGem(collection, x, y, value) {
  collection.push({ x, y, value, vx: 0, vy: 0 });
}

function updateBubbles(bubbles, dt) {
  for (const bubble of bubbles) {
    bubble.y -= bubble.speed * dt;
    bubble.x += Math.sin(bubble.phase) * 10 * dt;
    bubble.phase += dt * 2;
    if (bubble.y < -20) {
      bubble.y = WORLD_HEIGHT + Math.random() * 200;
      bubble.x = Math.random() * WORLD_WIDTH;
    }
  }
}

function updateCamera(state, canvas) {
  const { hero, camera } = state;
  camera.x = clamp(hero.x - canvas.width / 2, 0, WORLD_WIDTH - canvas.width);
  camera.y = clamp(hero.y - canvas.height / 2, 0, WORLD_HEIGHT - canvas.height);
}

function updateHUD(state, hud) {
  if (hud.time) {
    hud.time.textContent = `DEPTH ${String(Math.floor(state.elapsed)).padStart(3, "0")}s`;
  }
  if (hud.level) {
    hud.level.textContent = `LEVEL ${state.hero.level}`;
  }
  if (hud.health) {
    const filled = "♥".repeat(Math.max(0, Math.floor(state.hero.health)));
    const empty = "♡".repeat(Math.max(0, HERO_STATS.maxHealth - Math.floor(state.hero.health)));
    hud.health.textContent = `PRESSURE ${filled}${empty}`;
  }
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

function triggerWin(state, events) {
  state.phase = "win";
  setBanner(state, events, "win", "SURVIVED THE TRENCH", Infinity);
}

function triggerFail(state, events) {
  if (state.phase !== "play") return;
  state.phase = "fail";
  setBanner(state, events, "fail", "PRESSURE CRUSHED", 3.4);
}

function setBanner(state, events, type, text, duration) {
  state.banner = {
    type,
    text,
    duration,
    timer: duration
  };
  events.setBanner({ type, text });
}

function drawGame(ctx, state) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.save();
  ctx.translate(-state.camera.x, -state.camera.y);

  drawBackground(ctx, state);
  drawBubbles(ctx, state.bubbles);
  drawXp(ctx, state.xpGems);
  drawEnemies(ctx, state.enemies);
  drawProjectiles(ctx, state.projectiles);
  drawHero(ctx, state.hero, state);

  ctx.restore();
}

function drawBackground(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  gradient.addColorStop(0, "#001829");
  gradient.addColorStop(0.5, "#002d3f");
  gradient.addColorStop(1, "#001018");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  const glow = Math.sin(state.ambientTimer * 0.6) * 0.2 + 0.7;
  ctx.fillStyle = `rgba(0, 80, 120, ${0.12 + glow * 0.08})`;
  for (let i = 0; i < 8; i++) {
    const w = 320 + i * 220;
    const h = 180 + i * 140;
    ctx.beginPath();
    ctx.ellipse(WORLD_WIDTH / 2, WORLD_HEIGHT / 3 + i * 60, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHero(ctx, hero, state) {
  ctx.save();
  ctx.translate(hero.x, hero.y);
  ctx.rotate(hero.angle);

  if (hero.invuln && hero.invuln > 0) {
    ctx.fillStyle = "rgba(160, 220, 255, 0.55)";
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#4bd3ff";
  ctx.beginPath();
  ctx.ellipse(0, 0, 36, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0c2b3a";
  ctx.fillRect(6, -14, 28, 28);

  ctx.fillStyle = "rgba(120, 200, 255, 0.32)";
  ctx.beginPath();
  ctx.arc(40, 0, 32, -Math.PI / 4, Math.PI / 4);
  ctx.lineTo(16, 0);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawProjectiles(ctx, projectiles) {
  ctx.fillStyle = "rgba(86, 230, 255, 0.55)";
  for (const bolt of projectiles) {
    ctx.beginPath();
    ctx.arc(bolt.x, bolt.y, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEnemies(ctx, enemies) {
  for (const enemy of enemies) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    const scale = 0.9 + Math.sin(enemy.wobble) * 0.08;
    ctx.scale(scale, scale);
    ctx.fillStyle = "#0f1f2d";
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f55c6c";
    ctx.beginPath();
    ctx.arc(18, -6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawXp(ctx, xpGems) {
  ctx.fillStyle = "rgba(154, 255, 214, 0.85)";
  for (const gem of xpGems) {
    ctx.beginPath();
    ctx.arc(gem.x, gem.y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBubbles(ctx, bubbles) {
  ctx.fillStyle = "rgba(180, 220, 255, 0.3)";
  for (const bubble of bubbles) {
    ctx.beginPath();
    ctx.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function spawnBubbles() {
  const bubbles = [];
  for (let i = 0; i < 120; i++) {
    bubbles.push({
      x: Math.random() * WORLD_WIDTH,
      y: Math.random() * (WORLD_HEIGHT + 400),
      radius: 6 + Math.random() * 10,
      speed: 20 + Math.random() * 40,
      phase: Math.random() * Math.PI * 2
    });
  }
  return bubbles;
}

function distanceSquared(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}