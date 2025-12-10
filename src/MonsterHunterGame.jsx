import React, { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "./i18n";

const KEY_BINDINGS = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
  Space: "attack",
  KeyJ: "attack",
  KeyK: "attack"
};

const CANVAS_WIDTH = 832;
const CANVAS_HEIGHT = 480;
const WORLD_WIDTH = 1600;
const WORLD_HEIGHT = 1100;

const HERO_STATS = {
  speed: 245,
  attackCooldown: 0.45,
  swingDuration: 0.24,
  attackRange: 96,
  invulnDuration: 1.1
};

const MONSTER_STATS = {
  maxHp: 140,
  patrolSpeed: 84,
  stalkSpeed: 116,
  chargeSpeed: 320,
  attackCooldown: [2.4, 4.2],
  telegraphTime: 0.7,
  chargeTime: 0.55,
  recoverTime: 0.9
};

const GAME_CONSTANTS = {
  huntTimer: 420,
  heroMaxHealth: 3
};

export default function MonsterHunterGame({ onExit }) {
  const { t, language } = useI18n();
  const copy = useMemo(() => {
    return {
      navBack: t("nav.backToLobbyCompact"),
      stageLabel: t("monster.stageLabel"),
      hud: {
        time: (time) => t("monster.hud.time", { time: String(time).padStart(3, "0") }),
        monster: (percent) => t("monster.hud.monster", { percent: percent.toFixed(0) }),
        health: (current, max) => t("monster.hud.health", { current, max })
      },
      controls: {
        move: t("monster.controls.move"),
        strike: t("monster.controls.strike"),
        aim: t("monster.controls.aim")
      },
      banner: {
        timeUp: t("monster.banner.timeUp"),
        questFailed: t("monster.banner.questFailed"),
        questComplete: t("monster.banner.questComplete")
      }
    };
  }, [language, t]);
  const canvasRef = useRef(null);
  const timeLabelRef = useRef(null);
  const monsterLabelRef = useRef(null);
  const healthLabelRef = useRef(null);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const hud = {
      time: timeLabelRef.current,
      monster: monsterLabelRef.current,
      health: healthLabelRef.current
    };

    const obstacles = createObstacles();
  const state = createInitialState(obstacles, copy);
    const input = createInputState();
    let disposed = false;

    const events = {
      showBanner(payload) {
        if (disposed) return;
        setBanner(payload);
      }
    };

    const keydown = (event) => {
      const action = KEY_BINDINGS[event.code];
      if (!action) return;
      if (action === "up") input.up = true;
      if (action === "down") input.down = true;
      if (action === "left") input.left = true;
      if (action === "right") input.right = true;
      if (action === "attack") input.attackQueued = true;
      event.preventDefault();
    };

    const keyup = (event) => {
      const action = KEY_BINDINGS[event.code];
      if (!action) return;
      if (action === "up") input.up = false;
      if (action === "down") input.down = false;
      if (action === "left") input.left = false;
      if (action === "right") input.right = false;
      event.preventDefault();
    };

    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);

    let last = performance.now();
    let rafId = 0;

    const frame = (now) => {
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;

      updateGame(state, input, dt, events, hud, canvas);
      drawGame(ctx, state, obstacles);

      input.attackQueued = false;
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
    <div className="game-experience game-experience--monster">
      <button type="button" className="nav-back-button" onClick={onExit}>
        {copy.navBack}
      </button>
      <section className="monster-stage" aria-label={copy.stageLabel}>
        <div className="monster-hud">
          <span ref={timeLabelRef}>{copy.hud.time(GAME_CONSTANTS.huntTimer)}</span>
          <span ref={monsterLabelRef}>{copy.hud.monster(100)}</span>
          <span ref={healthLabelRef}>{copy.hud.health(GAME_CONSTANTS.heroMaxHealth, GAME_CONSTANTS.heroMaxHealth)}</span>
        </div>
        <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="monster-canvas" />
        {banner && (
          <div className={`monster-banner monster-banner--${banner.type}`}>
            {banner.text}
          </div>
        )}
        <div className="monster-controls">
          <p>{copy.controls.move}</p>
          <p>{copy.controls.strike}</p>
          <p>{copy.controls.aim}</p>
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
    right: false,
    attackQueued: false
  };
}

function createInitialState(obstacles, copy) {
  return {
    hero: {
      x: WORLD_WIDTH * 0.28,
      y: WORLD_HEIGHT * 0.64,
      facing: Math.PI / 2,
      health: GAME_CONSTANTS.heroMaxHealth,
      attackTimer: 0,
      attackCooldown: 0,
      swingHit: false,
      invuln: 0
    },
    monster: {
      x: WORLD_WIDTH * 0.66,
      y: WORLD_HEIGHT * 0.5,
      hp: MONSTER_STATS.maxHp,
      maxHp: MONSTER_STATS.maxHp,
      state: "patrol",
      stateTimer: randomRange(1.6, 3.2),
      target: randomPointInBounds(),
      attackCooldown: randomRange(...MONSTER_STATS.attackCooldown),
      chargeDir: { x: 0, y: 0 },
      hurtTimer: 0,
      attackHit: false
    },
    timer: GAME_CONSTANTS.huntTimer,
    phase: "play",
    camera: { x: 0, y: 0 },
    particles: [],
    obstacles,
    banner: null,
    copy
  };
}

function updateGame(state, input, dt, events, hud, canvas) {
  if (state.phase === "play") {
    state.timer = Math.max(0, state.timer - dt);
    if (state.timer === 0) {
      triggerFailure(state, events, "timeUp");
    }

    updateHero(state, input, dt);
    updateMonster(state, dt);
    resolveCollisions(state.hero, state.obstacles);
    resolveCollisions(state.monster, state.obstacles);
    handleCombat(state, events);
    updateCamera(state, canvas);
  } else {
    state.timer = Math.max(0, state.timer - dt);
  }

  updateParticles(state.particles, dt);
  tickBanner(state, dt, events);
  updateHUD(state, hud);
}

function updateHero(state, input, dt) {
  const { hero } = state;
  let moveX = 0;
  let moveY = 0;
  if (input.up) moveY -= 1;
  if (input.down) moveY += 1;
  if (input.left) moveX -= 1;
  if (input.right) moveX += 1;

  if (moveX !== 0 || moveY !== 0) {
    const len = Math.hypot(moveX, moveY) || 1;
    moveX /= len;
    moveY /= len;
    hero.x += moveX * HERO_STATS.speed * dt;
    hero.y += moveY * HERO_STATS.speed * dt;
    hero.facing = Math.atan2(moveY, moveX);
  }

  hero.x = clamp(hero.x, 50, WORLD_WIDTH - 50);
  hero.y = clamp(hero.y, 50, WORLD_HEIGHT - 50);

  hero.invuln = Math.max(0, hero.invuln - dt);

  if (hero.attackCooldown > 0) {
    hero.attackCooldown -= dt;
  }

  if (hero.attackTimer > 0) {
    hero.attackTimer -= dt;
  } else {
    hero.swingHit = false;
  }

  if (input.attackQueued && hero.attackCooldown <= 0) {
    hero.attackTimer = HERO_STATS.swingDuration;
    hero.attackCooldown = HERO_STATS.attackCooldown;
    hero.swingHit = false;
    spawnSlash(state.particles, hero);
  }
}

function updateMonster(state, dt) {
  const { monster, hero } = state;
  monster.hurtTimer = Math.max(0, monster.hurtTimer - dt);
  monster.attackCooldown = Math.max(0, monster.attackCooldown - dt);

  switch (monster.state) {
    case "patrol":
      monster.stateTimer -= dt;
      moveTowards(monster, monster.target, MONSTER_STATS.patrolSpeed, dt);
      if (monster.stateTimer <= 0 || distance(monster, monster.target) < 32) {
        monster.target = randomPointInBounds();
        monster.stateTimer = randomRange(1.4, 2.6);
      }
      if (distance(monster, hero) < 280) {
        monster.state = "stalk";
      }
      break;
    case "stalk":
      moveTowards(monster, hero, MONSTER_STATS.stalkSpeed, dt);
      if (distance(monster, hero) > 360) {
        monster.state = "patrol";
        monster.stateTimer = randomRange(1.2, 2.4);
        monster.target = randomPointInBounds();
      } else if (monster.attackCooldown <= 0 && distance(monster, hero) < 220) {
        monster.state = "telegraph";
        monster.stateTimer = MONSTER_STATS.telegraphTime;
        monster.chargeDir = direction(monster, hero);
        monster.attackHit = false;
      }
      break;
    case "telegraph":
      monster.stateTimer -= dt;
      if (monster.stateTimer <= 0) {
        monster.state = "charge";
        monster.stateTimer = MONSTER_STATS.chargeTime;
      }
      break;
    case "charge":
      monster.stateTimer -= dt;
      monster.x += monster.chargeDir.x * MONSTER_STATS.chargeSpeed * dt;
      monster.y += monster.chargeDir.y * MONSTER_STATS.chargeSpeed * dt;
      monster.x = clamp(monster.x, 60, WORLD_WIDTH - 60);
      monster.y = clamp(monster.y, 60, WORLD_HEIGHT - 60);
      if (monster.stateTimer <= 0) {
        monster.state = "recover";
        monster.stateTimer = MONSTER_STATS.recoverTime;
        monster.attackCooldown = randomRange(...MONSTER_STATS.attackCooldown);
      }
      break;
    case "recover":
      monster.stateTimer -= dt;
      if (monster.stateTimer <= 0) {
        monster.state = distance(monster, hero) < 320 ? "stalk" : "patrol";
        monster.target = distance(monster, hero) < 320 ? hero : randomPointInBounds();
      }
      break;
    default:
      monster.state = "patrol";
      monster.stateTimer = randomRange(1.4, 2.4);
      monster.target = randomPointInBounds();
      break;
  }
}

function handleCombat(state, events) {
  const { hero, monster } = state;
  const dist = distance(hero, monster);

  if (hero.attackTimer > 0 && !hero.swingHit && dist < HERO_STATS.attackRange) {
    hero.swingHit = true;
    monster.hp = Math.max(0, monster.hp - 22);
    monster.hurtTimer = 0.22;
    spawnHitSpark(state.particles, monster);
    if (monster.hp === 0) {
      triggerVictory(state, events);
      return;
    }
  }

  if (state.phase !== "play") return;

  if (monster.state === "charge" && dist < 72 && !monster.attackHit) {
    monster.attackHit = true;
    damageHero(state, events);
  } else if (dist < 64 && monster.attackCooldown <= 0) {
    monster.attackHit = true;
    monster.attackCooldown = randomRange(...MONSTER_STATS.attackCooldown);
    damageHero(state, events);
  }
}

function damageHero(state, events) {
  const { hero } = state;
  if (hero.invuln > 0) return;
  hero.health -= 1;
  hero.invuln = HERO_STATS.invulnDuration;
  spawnDamageAura(state.particles, hero);
  if (hero.health <= 0) {
    triggerFailure(state, events, "questFailed");
  }
}

function triggerVictory(state, events) {
  state.phase = "win";
  const text = state.copy?.banner?.questComplete ?? "QUEST COMPLETE";
  setBannerState(state, events, "win", text, Infinity);
}

function triggerFailure(state, events, reason) {
  if (state.phase === "fail" || state.phase === "win") return;
  state.phase = "fail";
  let text;
  if (reason === "timeUp") {
    text = state.copy?.banner?.timeUp ?? "TIME UP";
  } else if (reason === "questFailed") {
    text = state.copy?.banner?.questFailed ?? "QUEST FAILED";
  } else {
    text = typeof reason === "string" ? reason : "QUEST FAILED";
  }
  setBannerState(state, events, "fail", text, 3.2);
}

function tickBanner(state, dt, events) {
  if (!state.banner) return;
  if (state.banner.duration === Infinity) return;
  state.banner.timer -= dt;
  if (state.banner.timer <= 0) {
    state.banner = null;
    events.showBanner(null);
  }
}

function setBannerState(state, events, type, text, duration) {
  state.banner = {
    type,
    text,
    duration,
    timer: duration
  };
  events.showBanner({ type, text });
}

function updateHUD(state, hud) {
  if (hud.time) {
    const value = Math.max(0, Math.floor(state.timer));
    if (state.copy?.hud?.time) {
      hud.time.textContent = state.copy.hud.time(value);
    } else {
      hud.time.textContent = `TIME ${String(value).padStart(3, "0")}`;
    }
  }
  if (hud.monster) {
    const pct = state.monster.hp / state.monster.maxHp;
    if (state.copy?.hud?.monster) {
      hud.monster.textContent = state.copy.hud.monster(pct * 100);
    } else {
      hud.monster.textContent = `WYVERN ${(pct * 100).toFixed(0)}%`;
    }
  }
  if (hud.health) {
    if (state.copy?.hud?.health) {
      hud.health.textContent = state.copy.hud.health(state.hero.health, GAME_CONSTANTS.heroMaxHealth);
    } else {
      hud.health.textContent = `HUNTER HP ${state.hero.health}/${GAME_CONSTANTS.heroMaxHealth}`;
    }
  }
}

function updateCamera(state, canvas) {
  const { hero, camera } = state;
  camera.x = clamp(hero.x - canvas.width / 2, 0, WORLD_WIDTH - canvas.width);
  camera.y = clamp(hero.y - canvas.height / 2, 0, WORLD_HEIGHT - canvas.height);
}

function resolveCollisions(entity, obstacles) {
  for (const rock of obstacles) {
    const dx = entity.x - rock.x;
    const dy = entity.y - rock.y;
    const dist = Math.hypot(dx, dy);
    const limit = rock.radius + 28;
    if (dist < limit) {
      const overlap = limit - dist;
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      entity.x += nx * overlap;
      entity.y += ny * overlap;
    }
  }
}

function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    particle.life -= dt;
    if (particle.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    if (particle.type === "slash") {
      particle.size += dt * 90;
    }
  }
}

function drawGame(ctx, state, obstacles) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.save();
  ctx.translate(-state.camera.x, -state.camera.y);

  drawTerrain(ctx);
  drawObstacles(ctx, obstacles);
  drawMonster(ctx, state.monster);
  drawHero(ctx, state.hero);
  drawParticles(ctx, state.particles);
  drawArenaRing(ctx);

  ctx.restore();
}

function drawTerrain(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  gradient.addColorStop(0, "#1b2f33");
  gradient.addColorStop(1, "#111f25");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  ctx.strokeStyle = "rgba(68, 112, 128, 0.12)";
  for (let x = -WORLD_HEIGHT; x < WORLD_WIDTH + WORLD_HEIGHT; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + WORLD_HEIGHT, WORLD_HEIGHT);
    ctx.stroke();
  }
}

function drawObstacles(ctx, obstacles) {
  ctx.fillStyle = "#2d3b37";
  ctx.strokeStyle = "#4c6e64";
  ctx.lineWidth = 4;
  for (const rock of obstacles) {
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawHero(ctx, hero) {
  ctx.save();
  ctx.translate(hero.x, hero.y);
  ctx.rotate(hero.facing);

  ctx.fillStyle = hero.invuln > 0 ? "rgba(255, 240, 200, 0.4)" : "rgba(160, 200, 255, 0.18)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f1ddba";
  ctx.fillRect(-16, -18, 32, 36);
  ctx.fillStyle = "#1f314b";
  ctx.fillRect(-12, -16, 24, 18);
  ctx.fillStyle = "#a13c2c";
  ctx.fillRect(6, -12, 14, 26);

  if (hero.attackTimer > 0) {
    ctx.fillStyle = "rgba(255, 212, 146, 0.4)";
    ctx.beginPath();
    ctx.arc(42, 0, 36, -Math.PI / 4, Math.PI / 4);
    ctx.lineTo(22, 0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawMonster(ctx, monster) {
  ctx.save();
  ctx.translate(monster.x, monster.y);
  ctx.fillStyle = monster.hurtTimer > 0 ? "#ff8a68" : "#6a2c2a";
  ctx.beginPath();
  ctx.ellipse(0, 0, 66, 46, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#341313";
  ctx.beginPath();
  ctx.arc(20, -12, 16, 0, Math.PI * 2);
  ctx.arc(-24, -18, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f5d468";
  ctx.beginPath();
  ctx.moveTo(-72, 10);
  ctx.lineTo(-116, 0);
  ctx.lineTo(-72, -10);
  ctx.closePath();
  ctx.fill();

  if (monster.state === "telegraph") {
    ctx.strokeStyle = "rgba(255, 196, 128, 0.7)";
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(monster.chargeDir.x * 100, monster.chargeDir.y * 100);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const particle of particles) {
    if (particle.type === "slash") {
      ctx.save();
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      const alpha = particle.life / particle.maxLife;
      ctx.fillStyle = `rgba(255, 210, 150, ${alpha.toFixed(2)})`;
      ctx.fillRect(-44, -6, 88, 12);
      ctx.restore();
    } else if (particle.type === "spark") {
      ctx.fillStyle = `rgba(255, 200, 140, ${particle.life.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, 10 * particle.life, 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.type === "aura") {
      ctx.strokeStyle = `rgba(255, 120, 120, ${particle.life.toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, 32 * (1 - particle.life * 0.8), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawArenaRing(ctx) {
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5, 360, 0, Math.PI * 2);
  ctx.stroke();
}

function spawnSlash(particles, hero) {
  particles.push({
    type: "slash",
    x: hero.x + Math.cos(hero.facing) * 46,
    y: hero.y + Math.sin(hero.facing) * 46,
    rotation: hero.facing,
    life: 0.22,
    maxLife: 0.22,
    size: 0
  });
}

function spawnHitSpark(particles, monster) {
  particles.push({
    type: "spark",
    x: monster.x + randomRange(-12, 12),
    y: monster.y + randomRange(-12, 12),
    life: 0.5
  });
}

function spawnDamageAura(particles, hero) {
  particles.push({
    type: "aura",
    x: hero.x,
    y: hero.y,
    life: 0.6
  });
}

function moveTowards(entity, target, speed, dt) {
  const dir = direction(entity, target);
  entity.x += dir.x * speed * dt;
  entity.y += dir.y * speed * dt;
  entity.x = clamp(entity.x, 50, WORLD_WIDTH - 50);
  entity.y = clamp(entity.y, 50, WORLD_HEIGHT - 50);
}

function direction(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function randomPointInBounds() {
  return {
    x: randomRange(240, WORLD_WIDTH - 240),
    y: randomRange(240, WORLD_HEIGHT - 240)
  };
}

function createObstacles() {
  return [
    { x: WORLD_WIDTH * 0.42, y: WORLD_HEIGHT * 0.42, radius: 78 },
    { x: WORLD_WIDTH * 0.58, y: WORLD_HEIGHT * 0.68, radius: 86 },
    { x: WORLD_WIDTH * 0.74, y: WORLD_HEIGHT * 0.36, radius: 62 },
    { x: WORLD_WIDTH * 0.32, y: WORLD_HEIGHT * 0.78, radius: 76 }
  ];
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function randomRange(min, max) {
  return Math.random() * (max - min) + min;
}