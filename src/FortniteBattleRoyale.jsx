import React, { useEffect, useRef, useState } from "react";

const KEY_BINDINGS = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
  Space: "drop",
  KeyQ: "cycleWeapon",
  KeyE: "interact",
  KeyR: "useMed",
  KeyF: "useShield",
  KeyX: "changeSkin",
  KeyC: "build",
  KeyB: "emote",
  Digit1: "slot1",
  Digit2: "slot2",
  Digit3: "slot3",
  Digit4: "slot4",
  Digit5: "slot5"
};

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 540;
const WORLD_SIZE = 2400;
const BOT_COUNT = 49;
const SLOT_ICON_BASE_PATH = "/assets/fortnite/";
const VICTORY_PARTICLE_COLORS = ["#6ef7ff", "#ffd76e", "#ff8bb3", "#9eff8a", "#a78bff"];
const WORLD_CENTER = WORLD_SIZE / 2;
const ISLAND_RADIUS = WORLD_SIZE * 0.38;
const ISLAND_VARIATION = [
  { freq: 1.0, amp: 160, phase: 0 },
  { freq: 2.6, amp: 110, phase: Math.PI / 4 },
  { freq: 4.4, amp: 70, phase: (Math.PI * 3) / 4 },
  { freq: 7.2, amp: 32, phase: Math.PI / 3 }
];
const SMALL_ISLANDS = [
  { x: WORLD_CENTER + 620, y: WORLD_CENTER - 540, radius: 160 },
  { x: WORLD_CENTER - 580, y: WORLD_CENTER - 480, radius: 120 },
  { x: WORLD_CENTER + 520, y: WORLD_CENTER + 520, radius: 190 }
];
const RIVER_PATHS = [
  {
    start: { x: WORLD_CENTER - 260, y: WORLD_CENTER - 620 },
    control1: { x: WORLD_CENTER - 480, y: WORLD_CENTER - 180 },
    control2: { x: WORLD_CENTER - 120, y: WORLD_CENTER + 160 },
    end: { x: WORLD_CENTER - 340, y: WORLD_CENTER + 580 },
    width: 38
  },
  {
    start: { x: WORLD_CENTER + 460, y: WORLD_CENTER - 540 },
    control1: { x: WORLD_CENTER + 520, y: WORLD_CENTER - 140 },
    control2: { x: WORLD_CENTER + 120, y: WORLD_CENTER + 220 },
    end: { x: WORLD_CENTER + 280, y: WORLD_CENTER + 640 },
    width: 28
  }
];
const MOUNTAIN_PEAKS = [
  { x: WORLD_CENTER - 140, y: WORLD_CENTER - 220, size: 170, height: 0.9 },
  { x: WORLD_CENTER + 210, y: WORLD_CENTER - 120, size: 140, height: 0.75 },
  { x: WORLD_CENTER - 20, y: WORLD_CENTER + 140, size: 180, height: 1.0 },
  { x: WORLD_CENTER + 320, y: WORLD_CENTER + 260, size: 130, height: 0.7 }
];
const ROAD_PATHS = [
  {
    start: { x: WORLD_CENTER - 560, y: WORLD_CENTER + 260 },
    control1: { x: WORLD_CENTER - 180, y: WORLD_CENTER + 120 },
    control2: { x: WORLD_CENTER + 120, y: WORLD_CENTER + 80 },
    end: { x: WORLD_CENTER + 540, y: WORLD_CENTER - 160 }
  },
  {
    start: { x: WORLD_CENTER - 420, y: WORLD_CENTER - 260 },
    control1: { x: WORLD_CENTER - 80, y: WORLD_CENTER - 340 },
    control2: { x: WORLD_CENTER + 220, y: WORLD_CENTER - 320 },
    end: { x: WORLD_CENTER + 460, y: WORLD_CENTER - 40 }
  }
];

const BOT_NAME_PREFIXES = [
  "PlayBoi",
  "Ken",
  "Juice",
  "XXX",
  "Young",
  "21",
  "Fetty",
  "Travis",
  "2",
  "Notorious",
  "Kodack",
  "KO",
  "Dr.",
  "Lil"
];

const BOT_NAME_SUFFIXES = [
  "Carti",
  "Carson",
  "Wrld",
  "Tentacion",
  "Thug",
  "Savage",
  "Wap",
  "Scott",
  "Pac",
  "B.I.G.",
  "Black",
  "HH",
  "Ake",
  "Baby",
  "Wayne"
];

const WEAPON_LOADOUT = [
  {
    id: "pulse",
    name: "Pulse Rifle",
    rarity: "rare",
    slotIcon: "pulse_rifle_slot.png",
    mapIcon: "pulse_rifle_map",
    color: "#6ec0ff",
    damage: 32,
    fireCooldown: 0.18,
    reloadTime: 3.5,
    magazineSize: 30,
    rangeProfile: { type: "assault", optimal: 420, max: 860, minMultiplier: 0.82 },
    projectileSpeed: 920,
    spread: 0.05,
    pellets: 1,
    life: 1.4
  },
  {
    id: "hammer",
    name: "Hammer Shotgun",
    rarity: "epic",
    slotIcon: "shot_gun_slot.png",
    mapIcon: "hammer_shotgun_map",
    color: "#ffaf5f",
    damage: 45,
    fireCooldown: 0.95,
    reloadTime: 2.5,
    magazineSize: 5,
    rangeProfile: { type: "shotgun", optimal: 120, max: 360, minMultiplier: 0.25 },
    projectileSpeed: 640,
    spread: 0.32,
    pellets: 5,
    life: 0.6
  },
  {
    id: "cyclone",
    name: "Cyclone SMG",
    rarity: "uncommon",
    slotIcon: "sub_mashin_gun_slot.png",
    mapIcon: "cyclone_smg_map",
    color: "#9eff8a",
    damage: 9,
    fireCooldown: 0.08,
    reloadTime: 3.0,
    magazineSize: 40,
    rangeProfile: { type: "smg", optimal: 160, max: 460, minMultiplier: 0.3 },
    projectileSpeed: 860,
    spread: 0.18,
    pellets: 1,
    life: 1.0
  },
  {
    id: "vigil",
    name: "Vigil Sniper",
    rarity: "legendary",
    slotIcon: "sniper_rifle_slot.png",
    mapIcon: "vigil_sniper_map",
    color: "#ffd76e",
    damage: 190,
    fireCooldown: 1.4,
    reloadTime: 5.0,
    magazineSize: 1,
    rangeProfile: { type: "sniper" },
    projectileSpeed: 1480,
    spread: 0.01,
    pellets: 1,
    life: 2.2
  }
];

const WEAPON_DATA = Object.fromEntries(WEAPON_LOADOUT.map((weapon) => [weapon.id, weapon]));

const HEAL_ITEMS = [
  { id: "medmist", label: "Med Mist", type: "health", amount: 40 },
  { id: "shield", label: "Shield Potion", type: "shield", amount: 50 }
];

const SKINS = [
  { id: "nebula", label: "Nebula", primary: "#4f7cff", accent: "#d6f1ff", trail: "#7f9dff" },
  { id: "ember", label: "Ember", primary: "#ff8243", accent: "#ffe0a8", trail: "#ffb273" },
  { id: "shadow", label: "Shadow", primary: "#3d3b5c", accent: "#d3caf5", trail: "#8f8ac9" },
  { id: "aurora", label: "Aurora", primary: "#5debae", accent: "#eafff2", trail: "#74ffd4" }
];

const WEAPON_VISUALS = {
  pulse: { length: 42, width: 10, color: "#5fb4ff", trim: "#d6f4ff" },
  hammer: { length: 30, width: 14, color: "#ff9d52", trim: "#fff4d4" },
  cyclone: { length: 36, width: 9, color: "#8cf498", trim: "#e7ffec" },
  vigil: { length: 48, width: 8, color: "#ffd054", trim: "#fff6ce" }
};

const DEFAULT_WEAPON_VISUAL = { length: 34, width: 10, color: "#b3c5ff", trim: "#eef3ff" };
const ACTION_FEED_LIMIT = 4;
const KILL_FEED_LIMIT = 6;
const ACTION_FEED_DURATION = 3.2;
const KILL_FEED_DURATION = 7.5;

const STORM_CONFIG = {
  initialRadius: Math.hypot(WORLD_SIZE / 2, WORLD_SIZE / 2) + 40,
  minRadius: 160,
  shrinkInterval: 26,
  shrinkAmount: 140,
  damagePerSecond: 18,
  startDelay: 40
};

const BUILD_CONFIG = {
  cost: { wood: 30, brick: 10, metal: 0 },
  cooldown: 4.5,
  health: 260,
  duration: 20
};

const SUPPLY_DROP_CONFIG = {
  interval: 40,
  scatter: 620,
  descentSpeed: 165
};

const GROUND_LOOT_MULTIPLIER = 3;

const EMOTE_MESSAGES = ["FRESH FLYER", "TAKE THE L", "ORBIT DANCE", "INFINITE DAB"];
const SPECTATOR_ROSTER_LIMIT = 8;


export default function FortniteBattleRoyale({ onExit }) {
  const canvasRef = useRef(null);
  const hudRef = useRef({
    alive: null,
    elims: null,
    heals: null,
    storm: null,
    skin: null,
    health: null,
    shield: null,
    wood: null,
    brick: null,
    metal: null,
    slots: []
  });
  const aliveRef = useRef(null);
  const elimsRef = useRef(null);
  const healsRef = useRef(null);
  const stormRef = useRef(null);
  const skinRef = useRef(null);
  const healthRef = useRef(null);
  const shieldRef = useRef(null);
  const woodRef = useRef(null);
  const brickRef = useRef(null);
  const metalRef = useRef(null);
  const slotRefs = useRef([]);
  const slotIconRefs = useRef([]);
  const healthFillRef = useRef(null);
  const shieldFillRef = useRef(null);
  const [banner, setBanner] = useState(null);
  const [session, setSession] = useState(0);
  const [spectatorInfo, setSpectatorInfo] = useState(null);
  const [actionFeed, setActionFeed] = useState([]);
  const [killFeed, setKillFeed] = useState([]);
  const actionFeedTimersRef = useRef(new Map());
  const killFeedTimersRef = useRef(new Map());
  const [victoryActive, setVictoryActive] = useState(false);

  useEffect(() => {
    hudRef.current = {
      alive: aliveRef.current,
      elims: elimsRef.current,
      heals: healsRef.current,
      storm: stormRef.current,
      skin: skinRef.current,
      health: healthRef.current,
      shield: shieldRef.current,
      wood: woodRef.current,
      brick: brickRef.current,
      metal: metalRef.current,
      slots: slotRefs.current,
      slotIcons: slotIconRefs.current,
      healthFill: healthFillRef.current,
      shieldFill: shieldFillRef.current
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

    const enqueueActionMessage = (payload = {}) => {
      if (disposed) return;
      const text = typeof payload.text === "string" ? payload.text : "";
      if (!text.trim()) return;
      const id = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
      const entry = {
        id,
        text,
        type: payload.type || "info"
      };
      setActionFeed((prev) => {
        const next = [entry, ...prev];
        const overflow = next.slice(ACTION_FEED_LIMIT);
        if (overflow.length > 0) {
          for (const item of overflow) {
            const timer = actionFeedTimersRef.current.get(item.id);
            if (timer) {
              clearTimeout(timer);
              actionFeedTimersRef.current.delete(item.id);
            }
          }
        }
        return next.slice(0, ACTION_FEED_LIMIT);
      });

      const lifespan = Math.max(1, payload.duration ?? ACTION_FEED_DURATION) * 1000;
      const timeout = window.setTimeout(() => {
        setActionFeed((prev) => prev.filter((item) => item.id !== id));
        actionFeedTimersRef.current.delete(id);
      }, lifespan);
      actionFeedTimersRef.current.set(id, timeout);
    };

    const enqueueKillMessage = (payload = {}) => {
      if (disposed) return;
      const killer = typeof payload.killer === "string" && payload.killer.trim() ? payload.killer.trim() : "UNKNOWN";
      const victim = typeof payload.victim === "string" && payload.victim.trim() ? payload.victim.trim() : "UNKNOWN";
      const id = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
      const entry = {
        id,
        killer,
        victim,
        weaponName: payload.weaponName || "",
        cause: payload.cause || "weapon"
      };
      setKillFeed((prev) => {
        const next = [entry, ...prev];
        const overflow = next.slice(KILL_FEED_LIMIT);
        if (overflow.length > 0) {
          for (const item of overflow) {
            const timer = killFeedTimersRef.current.get(item.id);
            if (timer) {
              clearTimeout(timer);
              killFeedTimersRef.current.delete(item.id);
            }
          }
        }
        return next.slice(0, KILL_FEED_LIMIT);
      });

      const lifespan = Math.max(1, payload.duration ?? KILL_FEED_DURATION) * 1000;
      const timeout = window.setTimeout(() => {
        setKillFeed((prev) => prev.filter((item) => item.id !== id));
        killFeedTimersRef.current.delete(id);
      }, lifespan);
      killFeedTimersRef.current.set(id, timeout);
    };

    const events = {
      setBanner(payload) {
        if (disposed) return;
        setBanner(payload);
      },
      pushActionMessage: enqueueActionMessage,
      pushKillMessage: enqueueKillMessage,
      setSpectator(payload) {
        if (disposed) return;
        setSpectatorInfo(payload);
        },
        setVictoryOverlay(active) {
          if (disposed) return;
          setVictoryActive(Boolean(active));
      }
    };

    const keydown = (event) => {
      const action = KEY_BINDINGS[event.code];
      if (!action) return;
      if (action === "up" || action === "down" || action === "left" || action === "right") {
        input[action] = true;
      } else if (action === "slot1" || action === "slot2" || action === "slot3" || action === "slot4" || action === "slot5") {
        input.commands.push(action);
      } else {
        input.commands.push(action);
      }
      event.preventDefault();
    };

    const keyup = (event) => {
      const action = KEY_BINDINGS[event.code];
      if (!action) return;
      if (action === "up" || action === "down" || action === "left" || action === "right") {
        input[action] = false;
      }
      event.preventDefault();
    };

    const handleMouseMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      input.pointer.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      input.pointer.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    };

    const handleMouseDown = () => {
      input.fire = true;
    };

    const handleMouseUp = () => {
      input.fire = false;
    };

    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);

    let last = performance.now();
    let rafId = 0;

    const frame = (now) => {
      const dt = Math.min(0.12, (now - last) / 1000);
      last = now;

      updateGame(state, input, dt, events, hudRef.current, canvas);
      drawGame(ctx, state);

      if (!disposed) {
        rafId = requestAnimationFrame(frame);
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      setSpectatorInfo(null);
      actionFeedTimersRef.current.forEach((timeout) => clearTimeout(timeout));
      actionFeedTimersRef.current.clear();
      killFeedTimersRef.current.forEach((timeout) => clearTimeout(timeout));
      killFeedTimersRef.current.clear();
      setActionFeed([]);
      setKillFeed([]);
      setVictoryActive(false);
    };
  }, [session]);

  const handleRetry = () => {
    setSpectatorInfo(null);
    setBanner(null);
    actionFeedTimersRef.current.forEach((timeout) => clearTimeout(timeout));
    actionFeedTimersRef.current.clear();
    killFeedTimersRef.current.forEach((timeout) => clearTimeout(timeout));
    killFeedTimersRef.current.clear();
    setActionFeed([]);
    setKillFeed([]);
    setVictoryActive(false);
    setSession((value) => value + 1);
  };

  return (
    <div className="game-experience game-experience--fortnite">
      <button type="button" className="nav-back-button" onClick={onExit}>
        {"<< LOBBY"}
      </button>
      <section className="fortnite-stage" aria-label="Battle Royale Island">
        <div className="fortnite-playfield">
          <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="fortnite-canvas" />
          <div className="fortnite-hud">
            <div className="fortnite-hud__panel fortnite-hud__panel--left">
              <div className="fortnite-hud__materials">
                <span ref={woodRef}>WOOD 030</span>
                <span ref={brickRef}>BRICK 010</span>
                <span ref={metalRef}>METAL 000</span>
              </div>
              <span ref={healsRef} className="fortnite-hud__heals">MED 0 | SHIELD 0</span>
            </div>
            <div className="fortnite-hud__panel fortnite-hud__panel--center">
              <span ref={stormRef} className="fortnite-hud__storm">STORM 00:30</span>
            </div>
            <div className="fortnite-hud__panel fortnite-hud__panel--right">
              <span ref={aliveRef} className="fortnite-hud__badge">ALIVE 29</span>
              <span ref={elimsRef} className="fortnite-hud__badge">ELIMS 0</span>
              <span ref={skinRef} className="fortnite-hud__badge">NEBULA</span>
            </div>
          </div>
          {banner && (
            <div className={`fortnite-banner fortnite-banner--${banner.type}`}>
              {banner.text}
            </div>
          )}
          <div className="fortnite-bottom-ui">
            <div className="fortnite-health-stack" aria-label="Hero Status">
              <div className="fortnite-bar fortnite-bar--health">
                <span className="fortnite-bar__label">HP</span>
                <div className="fortnite-bar__track" aria-hidden="true">
                  <div ref={healthFillRef} className="fortnite-bar__fill fortnite-bar__fill--health" />
                </div>
                <span ref={healthRef} className="fortnite-bar__value">100</span>
              </div>
              <div className="fortnite-bar fortnite-bar--shield">
                <span className="fortnite-bar__label">SHIELD</span>
                <div className="fortnite-bar__track" aria-hidden="true">
                  <div ref={shieldFillRef} className="fortnite-bar__fill fortnite-bar__fill--shield" />
                </div>
                <span ref={shieldRef} className="fortnite-bar__value">0</span>
              </div>
            </div>
            <div className="fortnite-quickbar" role="group" aria-label="Quickbar">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={`slot-${index}`}
                  className="fortnite-slot"
                  data-active={index === 0 ? "true" : "false"}
                  data-rarity="common"
                >
                  <span className="fortnite-slot__key">{index + 1}</span>
                  <img
                    className="fortnite-slot__icon"
                    ref={(el) => {
                      slotIconRefs.current[index] = el;
                    }}
                    alt=""
                    data-empty="true"
                    onError={(event) => {
                      const img = event.currentTarget;
                      img.dataset.empty = "true";
                      img.removeAttribute("src");
                    }}
                  />
                  <span
                    className="fortnite-slot__label"
                    ref={(el) => {
                      slotRefs.current[index] = el;
                    }}
                  >
                    EMPTY
                  </span>
                </div>
              ))}
            </div>
          </div>
          {spectatorInfo && (
            <div className="fortnite-spectator-overlay" role="status" aria-live="polite">
              <div className="fortnite-spectator-overlay__text">
                <p>SPECTATING {spectatorInfo.targetName}</p>
                <p>{"\u2726"} {spectatorInfo.targetElims}</p>
                <p>HP {spectatorInfo.targetHealth} | SHIELD {spectatorInfo.targetShield}</p>
                <p>ALIVE {spectatorInfo.aliveCount}</p>
                {spectatorInfo.killerName && <p>ELIMINATED BY {spectatorInfo.killerName}</p>}
                {spectatorInfo.cause === "storm" ? (
                  <p>STORM DAMAGE</p>
                ) : (
                  spectatorInfo.weaponLabel && <p>{spectatorInfo.weaponLabel}</p>
                )}
              </div>
              <button type="button" className="fortnite-retry-button fortnite-spectator-overlay__retry" onClick={handleRetry}>
                RETRY
              </button>
            </div>
          )}
          {victoryActive && (
            <div className="fortnite-victory-overlay" role="presentation">
              <img src={`${SLOT_ICON_BASE_PATH}Victory.png`} alt="Victory" className="fortnite-victory-image" />
            </div>
          )}
        </div>
        <div className="fortnite-controls">
          <p>DROP: SPACE</p>
          <p>MOVE: WASD / ARROWS</p>
          <p>AIM: MOUSE</p>
          <p>FIRE: MOUSE 1</p>
          <p>AUTO PICKUP: WALK OVER LOOT</p>
          <p>INTERACT (SUPPLY): E</p>
          <p>HEALS: R (MED) / F (SHIELD)</p>
          <p>SKIN SWAP: X</p>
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
    fire: false,
    pointer: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 },
    commands: []
  };
}

function createInitialState() {
  const skinIndex = 0;
  return {
    phase: "drop",
    dropTimer: 12,
    hero: {
      x: WORLD_SIZE / 2,
      y: -320,
      vx: 0,
      vy: 0,
      maxHealth: 100,
      health: 100,
      maxShield: 100,
      shield: 0,
      items: { medmist: 0, shield: 0 },
      inventory: [],
      currentWeapon: 0,
      fireTimer: 0,
      angle: 0,
      skinIndex,
      damageFlash: 0,
      elims: 0,
      name: "Player",
      dropState: "aboard",
      materials: { wood: 30, brick: 10, metal: 0 },
      buildCooldown: 0,
      emoteTimer: 0,
      gliderActive: true,
      stormDamage: 0,
      targetLootId: null
    },
    bots: spawnBots(BOT_COUNT),
    loot: spawnGroundLoot(),
    bullets: [],
    structures: [],
    supplyDrops: [],
    supplyTimer: SUPPLY_DROP_CONFIG.interval,
    camera: { x: 0, y: 0 },
    score: {
      alive: BOT_COUNT + 1,
      elims: 0
    },
    storm: createStormState(),
    banner: null,
    time: 0,
    bus: createBattleBus(),
    dropIntroShown: false,
    dropLandingConfirmed: false,
    spectator: null,
    victory: false,
    victoryParticles: []
  };
}

function createBattleBus() {
  return {
    x: -420,
    y: WORLD_SIZE / 2 - 620,
    vx: 280,
    stage: "approach",
    hornTimer: 1.6
  };
}

function createStormState() {
  const center = WORLD_SIZE / 2;
  const offset = 180;
  return {
    radius: STORM_CONFIG.initialRadius,
    targetRadius: STORM_CONFIG.initialRadius,
    minRadius: STORM_CONFIG.minRadius,
    shrinkTimer: STORM_CONFIG.shrinkInterval,
    shrinkInterval: STORM_CONFIG.shrinkInterval,
    shrinkAmount: STORM_CONFIG.shrinkAmount,
    damagePerSecond: STORM_CONFIG.damagePerSecond,
    centerX: center,
    centerY: center,
    targetX: center + randInRange(-offset, offset),
    targetY: center + randInRange(-offset, offset),
    phase: 0,
    active: false,
    countdown: STORM_CONFIG.startDelay
  };
}

function resolveDisplayName(entity) {
  if (!entity) {
    return "MATCH COMPLETE";
  }
  if (entity.name) {
    return String(entity.name).toUpperCase();
  }
  if (entity.id) {
    return String(entity.id).replace(/[^a-zA-Z0-9]+/g, " ").trim().toUpperCase();
  }
  return "UNKNOWN";
}

function getSpectatorTarget(state) {
  if (!state) return null;
  const { hero, bots, spectator, phase } = state;
  if (phase === "spectate" && spectator && spectator.active) {
    if (spectator.targetId === "hero") {
      return hero;
    }
    if (spectator.targetId) {
      return bots.find((bot) => bot.id === spectator.targetId) || null;
    }
    return null;
  }
  return hero;
}

function syncSpectatorOverlay(state, events) {
  if (!events || typeof events.setSpectator !== "function") {
    return;
  }
  const payload = createSpectatorOverlayPayload(state);
  events.setSpectator(payload);
}

function ensureSpectatorTarget(state, events) {
  if (!state || !state.spectator || !state.spectator.active) {
    return;
  }
  const current = getSpectatorTarget(state);
  if (current && current.health > 0) {
    if (!state.spectator.targetName) {
      state.spectator.targetName = resolveDisplayName(current);
      syncSpectatorOverlay(state, events);
    }
    return;
  }

  const aliveBots = state.bots.filter((bot) => bot.health > 0);
  if (aliveBots.length > 0) {
    const next = aliveBots[Math.floor(Math.random() * aliveBots.length)];
    state.spectator.targetId = next.id;
    state.spectator.targetName = resolveDisplayName(next);
    state.spectator.weaponId = null;
  } else {
    state.spectator.targetId = null;
    state.spectator.targetName = "MATCH COMPLETE";
    state.spectator.weaponId = null;
  }
  syncSpectatorOverlay(state, events);
}

function buildSpectatorRoster(state, target) {
  if (!state) {
    return [];
  }
  const roster = [];
  const targetId = target === state?.hero ? "hero" : target?.id || state?.spectator?.targetId || null;

  if (state.hero) {
    const hero = state.hero;
    const heroMaxHealth = hero.maxHealth || 100;
    const heroMaxShield = hero.maxShield || 100;
    roster.push({
      id: "hero",
      name: resolveDisplayName(hero),
      elims: state.score?.elims ?? hero.elims ?? 0,
      health: Math.max(0, Math.round(hero.health)),
      shield: Math.max(0, Math.round(hero.shield)),
      healthPct: clamp(hero.health / heroMaxHealth, 0, 1),
      shieldPct: clamp(hero.shield / heroMaxShield, 0, 1),
      eliminated: hero.health <= 0,
      active: targetId === "hero",
      isHero: true
    });
  }

  for (const bot of state.bots) {
    const botMaxHealth = bot.maxHealth || 100;
    const botMaxShield = bot.maxShield || 100;
    roster.push({
      id: bot.id,
      name: resolveDisplayName(bot),
      elims: bot.elims || 0,
      health: Math.max(0, Math.round(bot.health)),
      shield: Math.max(0, Math.round(bot.shield)),
      healthPct: clamp(bot.health / botMaxHealth, 0, 1),
      shieldPct: clamp(bot.shield / botMaxShield, 0, 1),
      eliminated: bot.health <= 0,
      active: bot.id === targetId,
      isHero: false
    });
  }

  roster.sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    if (b.elims !== a.elims) return b.elims - a.elims;
    if (b.health !== a.health) return b.health - a.health;
    return a.name.localeCompare(b.name);
  });

  return roster.slice(0, SPECTATOR_ROSTER_LIMIT).map((entry, index) => ({
    ...entry,
    slot: index
  }));
}

function createSpectatorOverlayPayload(state) {
  if (!state || !state.spectator || !state.spectator.active) {
    return null;
  }

  const target = getSpectatorTarget(state);
  const roster = buildSpectatorRoster(state, target);
  const heroAlive = state.hero ? state.hero.health > 0 : false;
  const aliveCount = Math.max(0, state.bots.length + (heroAlive ? 1 : 0));
  const fallbackName = state.spectator.targetName || "MATCH COMPLETE";
  const targetName = target ? resolveDisplayName(target) : fallbackName;
  const targetId = target === state.hero ? "hero" : target?.id || state.spectator.targetId || "none";
  const targetHealth = target ? Math.max(0, Math.round(target.health)) : 0;
  const targetShield = target ? Math.max(0, Math.round(target.shield)) : 0;
  const targetHealthPct = target && target.maxHealth ? clamp(target.health / target.maxHealth, 0, 1) : 0;
  const targetShieldPct = target && target.maxShield ? clamp(target.shield / target.maxShield, 0, 1) : 0;
  const targetElims = target
    ? target === state.hero
      ? state.score?.elims ?? 0
      : target.elims || 0
    : 0;
  const weapon = target ? getEquippedWeapon(target) : null;
  const weaponLabel = weapon && weapon.name ? weapon.name.toUpperCase() : resolveWeaponName(state.spectator.weaponId);

  return {
    targetId,
    targetName,
    killerName: state.spectator.killerName || null,
    cause: state.spectator.cause || "eliminated",
    targetElims,
    targetHealth,
    targetShield,
    targetHealthPct,
    targetShieldPct,
    weaponLabel,
    roster,
    aliveCount
  };
}

function enterSpectatorMode(state, events, meta = {}) {
  if (!state) return;
  if (state.phase === "spectate" || state.phase === "win") {
    return;
  }

  state.phase = "spectate";
  const { hero } = state;
  hero.dropState = "eliminated";
  hero.vx = 0;
  hero.vy = 0;
  hero.fireTimer = 0;
  hero.gliderActive = false;

  const aliveBots = state.bots.filter((bot) => bot.health > 0);
  let target = null;
  if (meta.killerId) {
    target = aliveBots.find((bot) => bot.id === meta.killerId) || null;
  }
  if (!target && aliveBots.length > 0) {
    target = aliveBots[Math.floor(Math.random() * aliveBots.length)];
  }

  let killerName = null;
  if (meta.cause === "storm") {
    killerName = "THE STORM";
  } else if (meta.killerName) {
    killerName = String(meta.killerName).toUpperCase();
  } else if (meta.killerId) {
    const killerBot = state.bots.find((bot) => bot.id === meta.killerId);
    if (killerBot && killerBot.name) {
      killerName = String(killerBot.name).toUpperCase();
    }
  }

  state.spectator = {
    active: true,
    targetId: target ? target.id : null,
    targetName: target ? resolveDisplayName(target) : "MATCH COMPLETE",
    killerId: meta.killerId || null,
    killerName,
    cause: meta.cause || "eliminated",
    weaponId: meta.weaponId || null
  };

  setBanner(state, events, "fail", "ELIMINATED", Infinity);
  syncSpectatorOverlay(state, events);
}

function generateBotName() {
  const prefix = BOT_NAME_PREFIXES[Math.floor(Math.random() * BOT_NAME_PREFIXES.length)] || "Nebula";
  const suffix = BOT_NAME_SUFFIXES[Math.floor(Math.random() * BOT_NAME_SUFFIXES.length)] || "Ranger";
  const tag = Math.floor(10 + Math.random() * 89);
  return `${prefix}${suffix}${tag}`.toUpperCase();
}

function spawnBots(count) {
  const bots = [];
  for (let i = 0; i < count; i++) {
    bots.push({
      id: `bot-${i}`,
      name: generateBotName(),
      x: WORLD_SIZE / 2,
      y: -360,
      vx: 0,
      vy: 0,
      maxHealth: 90,
      health: 90,
      maxShield: 60,
      shield: 0,
      fireTimer: 0,
      inventory: [],
      currentWeapon: 0,
      state: "patrol",
      decisionTimer: 0.6 + Math.random() * 0.8,
      damageFlash: 0,
      skinIndex: Math.floor(Math.random() * SKINS.length),
      stormDamage: 0,
      elims: 0,
      dropState: "aboard",
      dropTimer: 1 + Math.random() * 3.2,
      gliderActive: true,
      targetLootId: null,
      landingX: clamp(WORLD_SIZE / 2 + randInRange(-680, 680), 140, WORLD_SIZE - 140),
      landingY: clamp(WORLD_SIZE / 2 + randInRange(-420, 420), 160, WORLD_SIZE - 160),
      seatOffset: (i % 6) * 36 - 90,
      materials: { wood: 20 + Math.random() * 20, brick: 6 + Math.random() * 8, metal: 0 },
      items: { medmist: 0, shield: 0 }
    });
  }
  return bots;
}

function spawnGroundLoot() {
  const loot = [];
  const margin = 140;
  for (const weapon of WEAPON_LOADOUT) {
    for (let i = 0; i < GROUND_LOOT_MULTIPLIER; i++) {
      loot.push({
        id: `${weapon.id}-${Math.random().toString(16).slice(2)}`,
        type: "weapon",
        weapon: cloneWeapon(weapon),
        x: randInRange(margin, WORLD_SIZE - margin),
        y: randInRange(margin, WORLD_SIZE - margin)
      });
    }
  }
  const healStacks = 14 * GROUND_LOOT_MULTIPLIER;
  for (let i = 0; i < healStacks; i++) {
    const heal = HEAL_ITEMS[i % HEAL_ITEMS.length];
    loot.push({
      id: `${heal.id}-${Math.random().toString(16).slice(2)}`,
      type: "heal",
      heal,
      x: randInRange(margin, WORLD_SIZE - margin),
      y: randInRange(margin, WORLD_SIZE - margin)
    });
  }
  return loot;
}

function cloneWeapon(weapon) {
  return {
    ...weapon,
    rangeProfile: weapon.rangeProfile ? { ...weapon.rangeProfile } : null,
    ammoInMag: Number.isFinite(weapon.magazineSize) ? weapon.magazineSize : Infinity,
    reloadTimer: 0,
    reloading: false
  };
}

function weaponCanFire(weapon) {
  normalizeWeaponState(weapon);
  if (!weapon) return false;
  if (weapon.reloading) return false;
  if (weapon.ammoInMag <= 0) return false;
  return true;
}

function startWeaponReload(weapon) {
  if (!weapon) return;
  if (weapon.reloading) return;
  if (!weapon.reloadTime) return;
  weapon.reloading = true;
  weapon.reloadTimer = weapon.reloadTime;
  weapon.ammoInMag = 0;
}

function tickWeaponReloads(combatant, dt) {
  if (!combatant || !combatant.inventory) return;
  for (const weapon of combatant.inventory) {
    if (!weapon) continue;
    normalizeWeaponState(weapon);
    if (weapon.reloadTimer > 0) {
      weapon.reloadTimer = Math.max(0, weapon.reloadTimer - dt);
      if (weapon.reloadTimer === 0) {
        weapon.reloading = false;
        weapon.ammoInMag = Number.isFinite(weapon.magazineSize) ? weapon.magazineSize : Infinity;
      }
    }
  }
}

function normalizeWeaponState(weapon) {
  if (!weapon) return;
  if (!Number.isFinite(weapon.magazineSize)) {
    weapon.magazineSize = Infinity;
  }
  if (!Number.isFinite(weapon.ammoInMag)) {
    weapon.ammoInMag = weapon.magazineSize;
  }
  if (!Number.isFinite(weapon.reloadTimer)) {
    weapon.reloadTimer = 0;
  }
  if (weapon.ammoInMag < 0) {
    weapon.ammoInMag = 0;
  }
}

function updateGame(state, input, dt, events, hud, canvas) {
  state.time += dt;
  if (state.hero.damageFlash > 0) {
    state.hero.damageFlash = Math.max(0, state.hero.damageFlash - dt);
  }
  if (state.hero.emoteTimer > 0) {
    state.hero.emoteTimer = Math.max(0, state.hero.emoteTimer - dt);
  }
  if (state.hero.buildCooldown > 0) {
    state.hero.buildCooldown = Math.max(0, state.hero.buildCooldown - dt);
  }

  const pointerWorld = {
    x: input.pointer.x + state.camera.x,
    y: input.pointer.y + state.camera.y
  };

  updateBotDrops(state, dt);

  const playing = state.phase === "play";
  const spectating = state.phase === "spectate";

  if (state.phase === "drop") {
    updateDropSequence(state, input, dt, pointerWorld, events);
  } else if (playing || spectating) {
    if (playing) {
      handleCommands(state, input, events);
      updateHero(state, input, dt, pointerWorld);
      autoPickupHero(state, events);
    } else {
      input.commands.length = 0;
      input.fire = false;
    }
    updateStructures(state, dt);
    updateBots(state, dt, spectating);
    updateBullets(state, dt);
    handleCombat(state, events);
    updateStorm(state, dt, events);

    if (state.bots.length === 0) {
      if (playing) {
        triggerVictory(state, events);
      } else if (state.spectator) {
        state.spectator.targetId = null;
        state.spectator.targetName = "MATCH COMPLETE";
        syncSpectatorOverlay(state, events);
      }
    }
  } else {
    updateStructures(state, dt);
    updateBullets(state, dt);
  }

  if (playing || spectating) {
    updateSupplyDrops(state, dt, events);
  }

  if (spectating) {
    ensureSpectatorTarget(state, events);
  }

  updateBattleBus(state, dt);
  updateVictoryParticles(state, dt);

  updateCamera(state, canvas);
  updateHUD(state, hud);
  tickBanner(state, dt, events);
}

function updateDropSequence(state, input, dt, pointerWorld, events) {
  const { hero, bus } = state;

  if (input.commands.length > 0) {
    const deferred = [];
    while (input.commands.length > 0) {
      const command = input.commands.shift();
      if (command === "drop" && hero.dropState === "aboard") {
        beginHeroDrop(state, events);
      } else if (command === "changeSkin") {
        cycleSkin(hero);
      } else {
        deferred.push(command);
      }
    }
    if (deferred.length > 0) {
      input.commands.push(...deferred);
    }
  }

  state.dropTimer = Math.max(0, state.dropTimer - dt);

  if (bus) {
    bus.x += bus.vx * dt;
    if (bus.stage === "approach" && bus.x > WORLD_SIZE * 0.15) {
      bus.stage = "flyover";
      state.dropIntroShown = true;
    }
    if (hero.dropState === "aboard") {
      hero.x = bus.x;
      hero.y = bus.y + 120;
    }
    if (bus.x > WORLD_SIZE + 520) {
      state.bus = null;
    }
  }

  if (hero.dropState === "aboard" && (state.dropTimer <= 0 || !bus)) {
    beginHeroDrop(state, events);
  }

  if (hero.dropState === "jump") {
    hero.dropState = "glide";
  }

  if (hero.dropState === "glide") {
    const horizontal = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    hero.vx = horizontal * 260;
    hero.x = clamp(hero.x + hero.vx * dt, 120, WORLD_SIZE - 120);
    const glideSpeed = hero.gliderActive ? 230 : 360;
    hero.vy = glideSpeed;
    hero.y += hero.vy * dt;
    hero.angle = Math.atan2(pointerWorld.y - hero.y, pointerWorld.x - hero.x);
    if (hero.y >= WORLD_SIZE / 2) {
      hero.y = WORLD_SIZE / 2;
      hero.vy = 0;
      hero.vx = 0;
      hero.dropState = "landed";
      hero.gliderActive = false;
      if (!state.dropLandingConfirmed) {
        state.dropLandingConfirmed = true;
        setBanner(state, events, "info", "TOUCHDOWN", 2.8);
      }
      if (state.phase === "drop") {
        state.phase = "play";
        setBanner(state, events, "info", "FIND LOOT", 2.4);
      }
    }
  }
}

function beginHeroDrop(state, events) {
  const { hero } = state;
  hero.dropState = "jump";
  hero.gliderActive = true;
  hero.vx = 0;
  hero.vy = 0;
}

function updateBotDrops(state, dt) {
  const { bots, bus } = state;
  for (const bot of bots) {
    if (bot.dropState === "aboard") {
      bot.dropTimer -= dt;
      if (bus) {
        bot.x = bus.x + (bot.seatOffset || 0);
        bot.y = bus.y + 120 + ((bot.seatOffset || 0) / 36) * 6;
      }
      if (bot.dropTimer <= 0 || (bus && bus.x > WORLD_SIZE * 0.8 && Math.random() > 0.7)) {
        bot.dropState = "jump";
        bot.gliderActive = true;
      }
      continue;
    }

    if (bot.dropState === "jump") {
      bot.dropState = "glide";
    }

    if (bot.dropState === "glide") {
      const dx = bot.landingX - bot.x;
      bot.vx = clamp(dx, -220, 220);
      bot.x = clamp(bot.x + bot.vx * dt, 120, WORLD_SIZE - 120);
      const glideSpeed = bot.gliderActive ? 235 : 360;
      bot.vy = glideSpeed;
      bot.y += bot.vy * dt;
      if (bot.y >= bot.landingY) {
        bot.y = bot.landingY;
        bot.vx = 0;
        bot.vy = 0;
        bot.dropState = "landed";
        bot.gliderActive = false;
        bot.decisionTimer = 0.4 + Math.random() * 0.4;
      }
      continue;
    }
  }
}

function updateBattleBus(state, dt) {
  const { bus } = state;
  if (!bus) return;
  if (state.phase !== "drop") {
    bus.x += bus.vx * dt;
    bus.y -= 110 * dt;
    if (bus.y < -360) {
      state.bus = null;
    }
  }
}

function updateStructures(state, dt) {
  const { structures } = state;
  for (let i = structures.length - 1; i >= 0; i--) {
    const structure = structures[i];
    structure.ttl -= dt;
    structure.pulse = (structure.pulse || 0) + dt;
    if (structure.hitFlash) {
      structure.hitFlash = Math.max(0, structure.hitFlash - dt);
    }
    if (structure.ttl <= 0 || structure.health <= 0) {
      structures.splice(i, 1);
    }
  }
}

function updateSupplyDrops(state, dt, events) {
  if (state.phase !== "play") {
    state.supplyTimer = SUPPLY_DROP_CONFIG.interval;
    return;
  }

  state.supplyTimer -= dt;
  if (state.supplyTimer <= 0) {
    spawnSupplyDrop(state, events);
    state.supplyTimer = SUPPLY_DROP_CONFIG.interval + Math.random() * 12;
  }

  for (const drop of state.supplyDrops) {
    drop.pulse = (drop.pulse || 0) + dt;
    if (!drop.landed) {
      drop.y += SUPPLY_DROP_CONFIG.descentSpeed * dt;
      if (drop.y >= drop.targetY) {
        drop.y = drop.targetY;
        drop.landed = true;
      }
    }
  }
}

function spawnSupplyDrop(state, events) {
  const point = randomPointInRing(SUPPLY_DROP_CONFIG.scatter);
  const drop = {
    id: `supply-${Math.random().toString(16).slice(2)}`,
    x: clamp(WORLD_SIZE / 2 + point.x, 160, WORLD_SIZE - 160),
    y: -260,
    targetY: clamp(WORLD_SIZE / 2 + point.y, 140, WORLD_SIZE - 140),
    landed: false,
    opened: false,
    pulse: 0
  };
  state.supplyDrops.push(drop);
  setBanner(state, events, "info", "SUPPLY DROP", 2.4);
}

function handleCommands(state, input, events) {
  while (input.commands.length > 0) {
    const command = input.commands.shift();
    if (command === "cycleWeapon") {
      cycleWeapon(state.hero);
    } else if (command === "useMed") {
      tryUseHeal(state, "medmist", events);
    } else if (command === "useShield") {
      tryUseHeal(state, "shield", events);
    } else if (command === "changeSkin") {
      cycleSkin(state.hero);
    } else if (command === "build") {
      tryBuildCover(state, events);
    } else if (command === "emote") {
      triggerHeroEmote(state, events);
    } else if (command === "interact") {
      tryInteract(state, events);
    } else if (command === "slot1" || command === "slot2" || command === "slot3" || command === "slot4" || command === "slot5") {
      const index = parseInt(command.replace("slot", ""), 10) - 1;
      setActiveWeapon(state.hero, index);
    }
  }
}

function tryBuildCover(state, events) {
  const { hero, structures } = state;
  if (hero.buildCooldown > 0) {
    return;
  }
  if (
    hero.materials.wood < BUILD_CONFIG.cost.wood ||
    hero.materials.brick < BUILD_CONFIG.cost.brick ||
    hero.materials.metal < BUILD_CONFIG.cost.metal
  ) {
    setBanner(state, events, "info", "NEED MATERIALS", 1.6);
    return;
  }

  hero.materials.wood -= BUILD_CONFIG.cost.wood;
  hero.materials.brick -= BUILD_CONFIG.cost.brick;
  hero.materials.metal -= BUILD_CONFIG.cost.metal;
  hero.buildCooldown = BUILD_CONFIG.cooldown;

  const distance = 78;
  const x = hero.x + Math.cos(hero.angle) * distance;
  const y = hero.y + Math.sin(hero.angle) * distance;
  structures.push({
    x,
    y,
    angle: hero.angle,
    health: BUILD_CONFIG.health,
    ttl: BUILD_CONFIG.duration,
    pulse: 0,
    hitFlash: 0
  });
  setBanner(state, events, "info", "COVER BUILT", 2.0);
}

function triggerHeroEmote(state, events) {
  const { hero } = state;
  hero.emoteTimer = 2.4;
  const message = EMOTE_MESSAGES[Math.floor(Math.random() * EMOTE_MESSAGES.length)];
  setBanner(state, events, "info", message, 2.0);
}

function updateHero(state, input, dt, pointerWorld) {
  const { hero } = state;
  tickWeaponReloads(hero, dt);
  let mx = 0;
  let my = 0;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;

  const emoting = hero.emoteTimer > 0;
  if (emoting) {
    mx *= 0;
    my *= 0;
  }

  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my) || 1;
    mx /= len;
    my /= len;
    hero.vx = mx * 340;
    hero.vy = my * 340;
  } else {
    hero.vx *= 0.78;
    hero.vy *= 0.78;
    if (Math.abs(hero.vx) < 1) hero.vx = 0;
    if (Math.abs(hero.vy) < 1) hero.vy = 0;
  }

  hero.x = clamp(hero.x + hero.vx * dt, 80, WORLD_SIZE - 80);
  hero.y = clamp(hero.y + hero.vy * dt, 80, WORLD_SIZE - 80);

  const dx = pointerWorld.x - hero.x;
  const dy = pointerWorld.y - hero.y;
  hero.angle = Math.atan2(dy, dx);

  hero.fireTimer = Math.max(0, hero.fireTimer - dt);
  if (input.fire && hero.fireTimer <= 0 && state.phase === "play" && !emoting) {
    playerShoot(state, pointerWorld);
  }
}

function updateBots(state, dt, allowCombat = false) {
  const { bots } = state;
  const combatPhase = state.phase === "play" || allowCombat;
  for (const bot of bots) {
    tickWeaponReloads(bot, dt);
    if (bot.damageFlash > 0) {
      bot.damageFlash = Math.max(0, bot.damageFlash - dt);
    }
    if (bot.dropState !== "landed") {
      continue;
    }
    if (!combatPhase) {
      updateBotScavenge(state, bot, dt);
      continue;
    }
    if (bot.inventory.length === 0) {
      updateBotScavenge(state, bot, dt);
      continue;
    }
    updateBotCombat(state, bot, dt);
  }
}

function updateBotScavenge(state, bot, dt) {
  const speed = 230;
  if (!bot.targetLootId || !state.loot.some((item) => item.id === bot.targetLootId)) {
    bot.targetLootId = selectBotLootTarget(state, bot);
  }

  if (bot.targetLootId) {
    const index = state.loot.findIndex((item) => item.id === bot.targetLootId);
    if (index === -1) {
      bot.targetLootId = null;
    } else {
      const target = state.loot[index];
      const dx = target.x - bot.x;
      const dy = target.y - bot.y;
      const dist = Math.hypot(dx, dy) || 1;
      bot.vx = (dx / dist) * speed;
      bot.vy = (dy / dist) * speed;
      bot.x = clamp(bot.x + bot.vx * dt, 80, WORLD_SIZE - 80);
      bot.y = clamp(bot.y + bot.vy * dt, 80, WORLD_SIZE - 80);
      if (dist < 42) {
        if (target.type === "weapon") {
          acquireWeapon(bot, target.weapon);
          bot.currentWeapon = Math.max(0, bot.inventory.length - 1);
        } else if (target.type === "heal") {
          if (target.heal.type === "health") {
            bot.health = Math.min(bot.maxHealth, bot.health + target.heal.amount);
            bot.items.medmist = (bot.items.medmist || 0) + 1;
          } else {
            bot.shield = Math.min(bot.maxShield, bot.shield + target.heal.amount);
            bot.items.shield = (bot.items.shield || 0) + 1;
          }
        }
        state.loot.splice(index, 1);
        bot.targetLootId = null;
      }
    }
    return;
  }

  bot.decisionTimer = Math.max(0, bot.decisionTimer - dt);
  if (!bot.wanderAngle || bot.decisionTimer <= 0) {
    bot.decisionTimer = 1.2 + Math.random() * 1.6;
    bot.wanderAngle = Math.random() * Math.PI * 2;
  }
  bot.vx = Math.cos(bot.wanderAngle) * 160;
  bot.vy = Math.sin(bot.wanderAngle) * 160;
  bot.x = clamp(bot.x + bot.vx * dt, 80, WORLD_SIZE - 80);
  bot.y = clamp(bot.y + bot.vy * dt, 80, WORLD_SIZE - 80);
}

function selectBotLootTarget(state, bot) {
  let bestId = null;
  let bestDist = Infinity;
  const needsWeapon = bot.inventory.length === 0;
  for (const item of state.loot) {
    const dist = Math.hypot(item.x - bot.x, item.y - bot.y);
    if (needsWeapon && item.type !== "weapon") continue;
    if (dist < bestDist) {
      bestDist = dist;
      bestId = item.id;
    }
  }
  if (!bestId && !needsWeapon) {
    for (const item of state.loot) {
      const dist = Math.hypot(item.x - bot.x, item.y - bot.y);
      if (dist < bestDist) {
        bestDist = dist;
        bestId = item.id;
      }
    }
  }
  return bestId;
}

function updateBotCombat(state, bot, dt) {
  const target = selectCombatTarget(state, bot);
  if (!target) return;
  const targetEntity = target.entity;
  const { x: tx, y: ty } = targetEntity;
  bot.decisionTimer -= dt;
  if (bot.decisionTimer <= 0) {
    bot.decisionTimer = 0.5 + Math.random() * 0.9;
    bot.state = Math.random() > 0.3 ? "engage" : "strafe";
    bot.targetAngle = Math.atan2(ty - bot.y, tx - bot.x);
  }

  const dist = Math.hypot(tx - bot.x, ty - bot.y);
  const desiredDistance = 320 + Math.random() * 80;
  let moveAngle = bot.targetAngle || 0;
  if (bot.state === "engage") {
    if (dist > desiredDistance + 60) {
      moveAngle = Math.atan2(ty - bot.y, tx - bot.x);
    } else if (dist < desiredDistance - 80) {
      moveAngle = Math.atan2(bot.y - ty, bot.x - tx);
    } else {
      moveAngle += Math.PI / 2;
    }
  } else {
    moveAngle += Math.PI / 2;
  }

  const speed = 220;
  bot.vx = Math.cos(moveAngle) * speed;
  bot.vy = Math.sin(moveAngle) * speed;
  bot.x = clamp(bot.x + bot.vx * dt, 80, WORLD_SIZE - 80);
  bot.y = clamp(bot.y + bot.vy * dt, 80, WORLD_SIZE - 80);

  bot.fireTimer = Math.max(0, bot.fireTimer - dt);
  if (dist < 720 && bot.fireTimer <= 0 && (state.phase === "play" || state.phase === "spectate")) {
    const pointer = { x: tx, y: ty };
    botShoot(state, bot, pointer);
  }
}

// Bots pick the closest viable opponent so they naturally fight each other.
function selectCombatTarget(state, bot) {
  const { hero, bots } = state;
  const candidates = [];
  if (hero.health > 0) {
    candidates.push({ type: "hero", entity: hero });
  }
  for (const other of bots) {
    if (other === bot) continue;
    if (other.health <= 0) continue;
    if (other.dropState !== "landed") continue;
    candidates.push({ type: "bot", entity: other });
  }
  if (candidates.length === 0) {
    return null;
  }
  let best = candidates[0];
  let bestDist = Math.hypot(best.entity.x - bot.x, best.entity.y - bot.y);
  for (let i = 1; i < candidates.length; i++) {
    const candidate = candidates[i];
    const dist = Math.hypot(candidate.entity.x - bot.x, candidate.entity.y - bot.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}

function autoPickupHero(state, events) {
  if (state.phase !== "play") return;
  const { hero, loot } = state;
  for (let i = loot.length - 1; i >= 0; i--) {
    const item = loot[i];
    const dist = Math.hypot(item.x - hero.x, item.y - hero.y);
    if (dist > 44) {
      continue;
    }
    if (item.type === "weapon") {
      const hadWeapon = hero.inventory.some((w) => w && w.id === item.weapon.id);
      acquireWeapon(hero, item.weapon);
      setBanner(state, events, "info", `${item.weapon.name.toUpperCase()} OBTAINED`, 2.0);
      if (!hadWeapon) {
        hero.materials.wood = Math.min(999, hero.materials.wood + 6);
      }
    } else if (item.type === "heal") {
      hero.items[item.heal.id] = (hero.items[item.heal.id] || 0) + 1;
    }
    loot.splice(i, 1);
  }
}

function updateBullets(state, dt) {
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const bullet = state.bullets[i];
    bullet.life -= dt;
    if (bullet.life <= 0) {
      state.bullets.splice(i, 1);
      continue;
    }
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if (bullet.x < -200 || bullet.x > WORLD_SIZE + 200 || bullet.y < -200 || bullet.y > WORLD_SIZE + 200) {
      state.bullets.splice(i, 1);
      continue;
    }
  }
}

function handleCombat(state, events) {
  const { hero, bots, bullets } = state;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i];
    if (resolveBulletStructureCollision(state, bullet)) {
      bullets.splice(i, 1);
      continue;
    }
    if (bullet.owner === "hero") {
      let hit = false;
      for (let j = bots.length - 1; j >= 0; j--) {
        const bot = bots[j];
        if (distanceSquared(bullet, bot) < (bullet.hitRadius + 26) ** 2) {
          if (bullet.explosiveRadius) {
            applyExplosion(state, bullet, "hero", events);
          } else {
            const damage = computeBulletHitDamage(bullet, bot);
            if (damage > 0) {
              applyDamage(bot, damage);
            }
            bot.damageFlash = 0.18;
            if (bot.health <= 0) {
              handleBotEliminated(state, j, events, {
                source: "hero",
                killerId: "hero",
                weaponId: bullet.weaponId || null
              });
            }
          }
          hit = true;
          break;
        }
      }
      if (hit) {
        bullets.splice(i, 1);
      }
    } else if (bullet.owner === "bot") {
      let hit = false;
      if (distanceSquared(bullet, hero) < (bullet.hitRadius + 28) ** 2) {
        if (bullet.explosiveRadius) {
          applyExplosion(state, bullet, "bot", events);
        } else {
          const damage = computeBulletHitDamage(bullet, hero);
          if (damage > 0) {
            applyDamage(hero, damage);
          }
          hero.damageFlash = 0.2;
          if (hero.health <= 0) {
            triggerDefeat(state, events, {
              killerId: bullet.ownerId || null,
              weaponId: bullet.weaponId || null
            });
          }
        }
        hit = true;
      }
      if (!hit) {
        for (let j = bots.length - 1; j >= 0; j--) {
          const target = bots[j];
          if (bullet.ownerId && target.id === bullet.ownerId) {
            continue;
          }
          if (distanceSquared(bullet, target) < (bullet.hitRadius + 26) ** 2) {
            if (bullet.explosiveRadius) {
              applyExplosion(state, bullet, "bot", events);
            } else {
              applyDamage(target, bullet.damage);
              target.damageFlash = 0.18;
              if (target.health <= 0) {
                handleBotEliminated(state, j, events, {
                  source: "bot",
                  killerId: bullet.ownerId || null,
                  weaponId: bullet.weaponId || null
                });
              }
            }
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        bullets.splice(i, 1);
      }
    }
  }
}

function computeBulletHitDamage(bullet, target) {
  if (bullet.explosiveRadius) {
    return bullet.damage;
  }
  if (!bullet.weaponId) {
    return bullet.damage;
  }
  const template = WEAPON_DATA[bullet.weaponId];
  if (!template || !template.rangeProfile) {
    return bullet.damage;
  }
  const impactX = bullet.x ?? target.x;
  const impactY = bullet.y ?? target.y;
  const originX = bullet.originX ?? impactX;
  const originY = bullet.originY ?? impactY;
  const distance = Math.hypot(impactX - originX, impactY - originY);
  const multiplier = resolveDamageMultiplier(template.rangeProfile, distance);
  return bullet.damage * multiplier;
}

function resolveDamageMultiplier(profile, distance) {
  if (!profile) return 1;
  const type = profile.type || "generic";
  switch (type) {
    case "shotgun":
      return linearFalloff(distance, profile.optimal || 120, profile.max || 360, profile.minMultiplier ?? 0.25);
    case "smg":
      return linearFalloff(distance, profile.optimal || 160, profile.max || 460, profile.minMultiplier ?? 0.35);
    case "assault":
      return linearFalloff(distance, profile.optimal || 420, profile.max || 860, profile.minMultiplier ?? 0.85);
    case "sniper":
      return 1;
    case "explosive":
      return 1;
    default:
      return linearFalloff(distance, profile.optimal || 320, profile.max || 640, profile.minMultiplier ?? 0.75);
  }
}

function linearFalloff(distance, optimal, max, minMultiplier) {
  if (!Number.isFinite(distance)) return 1;
  if (distance <= optimal) return 1;
  if (distance >= max) return clamp(minMultiplier, 0, 1);
  const span = Math.max(1, max - optimal);
  const ratio = (distance - optimal) / span;
  const value = 1 - ratio * (1 - minMultiplier);
  return clamp(value, minMultiplier, 1);
}

function playerShoot(state, pointerWorld) {
  const { hero, bullets } = state;
  const weapon = hero.inventory[hero.currentWeapon];
  if (!weapon) return;
  normalizeWeaponState(weapon);
  if (!weaponCanFire(weapon)) {
    if (!weapon.reloading) {
      startWeaponReload(weapon);
    }
    return;
  }
  if (hero.emoteTimer > 0) return;
  hero.fireTimer = weapon.fireCooldown;
  const baseAngle = Math.atan2(pointerWorld.y - hero.y, pointerWorld.x - hero.x);
  for (let i = 0; i < (weapon.pellets || 1); i++) {
    const angle = baseAngle + randInRange(-weapon.spread, weapon.spread);
    const speed = weapon.projectileSpeed;
    const bullet = {
      x: hero.x + Math.cos(angle) * 28,
      y: hero.y + Math.sin(angle) * 28,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      damage: weapon.damage,
      weaponId: weapon.id,
      originX: hero.x,
      originY: hero.y,
      life: weapon.life,
      hitRadius: weapon.explosiveRadius ? weapon.explosiveRadius : 16,
      owner: "hero",
      explosiveRadius: weapon.explosiveRadius || 0
    };
    bullets.push(bullet);
  }
  if (Number.isFinite(weapon.ammoInMag)) {
    weapon.ammoInMag = Math.max(0, weapon.ammoInMag - 1);
    if (weapon.ammoInMag === 0) {
      startWeaponReload(weapon);
    }
  }
}

function botShoot(state, bot, pointer) {
  const weapon = bot.inventory[bot.currentWeapon];
  if (!weapon) return;
  normalizeWeaponState(weapon);
  if (!weaponCanFire(weapon)) {
    if (!weapon.reloading) {
      startWeaponReload(weapon);
    }
    return;
  }
  bot.fireTimer = weapon.fireCooldown * (0.9 + Math.random() * 0.3);
  const baseAngle = Math.atan2(pointer.y - bot.y, pointer.x - bot.x);
  for (let i = 0; i < (weapon.pellets || 1); i++) {
    const angle = baseAngle + randInRange(-weapon.spread * 1.4, weapon.spread * 1.4);
    const speed = weapon.projectileSpeed * (0.9 + Math.random() * 0.2);
    state.bullets.push({
      x: bot.x + Math.cos(angle) * 26,
      y: bot.y + Math.sin(angle) * 26,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      damage: weapon.damage * 0.9,
      weaponId: weapon.id,
      originX: bot.x,
      originY: bot.y,
      life: weapon.life,
      hitRadius: weapon.explosiveRadius ? weapon.explosiveRadius : 16,
      owner: "bot",
      ownerId: bot.id,
      explosiveRadius: weapon.explosiveRadius || 0
    });
  }
  if (Number.isFinite(weapon.ammoInMag)) {
    weapon.ammoInMag = Math.max(0, weapon.ammoInMag - 1);
    if (weapon.ammoInMag === 0) {
      startWeaponReload(weapon);
    }
  }
}

function applyExplosion(state, projectile, source, events) {
  const { bullets, hero, bots } = state;
  const radius = projectile.explosiveRadius || 120;
  const splashDamage = projectile.damage;
  let applied = false;
  for (let i = bots.length - 1; i >= 0; i--) {
    const bot = bots[i];
    if (distanceSquared(projectile, bot) < radius * radius) {
      applyDamage(bot, splashDamage);
      bot.damageFlash = 0.2;
      if (bot.health <= 0) {
        handleBotEliminated(state, i, events, {
          source,
          killerId: projectile.ownerId || null,
          weaponId: projectile.weaponId || null
        });
      }
      applied = true;
    }
  }

  if (distanceSquared(projectile, hero) < radius * radius) {
    applyDamage(hero, splashDamage);
    hero.damageFlash = 0.22;
    if (hero.health <= 0) {
      triggerDefeat(state, events, {
        killerId: projectile.ownerId || null,
        weaponId: projectile.weaponId || null
      });
    }
    applied = true;
  }

  for (const structure of state.structures) {
    if (distanceSquared(projectile, structure) < (radius + 48) ** 2) {
      structure.health -= splashDamage * 1.1;
      structure.hitFlash = 0.25;
      if (structure.health <= 0) {
        structure.ttl = 0;
      }
      applied = true;
    }
  }

  if (applied) {
    projectile.life = 0;
  }

  for (let i = bullets.length - 1; i >= 0; i--) {
    if (bullets[i] === projectile) {
      bullets.splice(i, 1);
      break;
    }
  }
}

function applyDamage(target, amount) {
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, amount);
    target.shield -= absorbed;
    amount -= absorbed;
  }
  if (amount > 0) {
    target.health -= amount;
  }
}

function handleBotEliminated(state, index, events, meta = {}) {
  const defeated = state.bots[index];
  if (!defeated) {
    return;
  }

  state.bots.splice(index, 1);
  state.score.alive = Math.max(1, state.bots.length + 1);

  const killerId = meta.killerId || null;
  const source = meta.source || (killerId === "hero" ? "hero" : meta.cause || "unknown");

  if (Array.isArray(defeated.inventory)) {
    for (const weapon of defeated.inventory) {
      if (!weapon) continue;
      const drop = cloneWeapon(weapon);
      state.loot.push({
        id: `${drop.id}-${Math.random().toString(16).slice(2)}`,
        type: "weapon",
        weapon: drop,
        x: defeated.x + randInRange(-28, 28),
        y: defeated.y + randInRange(-28, 28)
      });
    }
  }

  if (defeated.items) {
    for (const [healId, count] of Object.entries(defeated.items)) {
      const healDef = HEAL_ITEMS.find((item) => item.id === healId);
      if (!healDef) continue;
      const dropCount = Math.max(0, Math.floor(count));
      for (let i = 0; i < dropCount; i++) {
        state.loot.push({
          id: `${healDef.id}-${Math.random().toString(16).slice(2)}`,
          type: "heal",
          heal: healDef,
          x: defeated.x + randInRange(-36, 36),
          y: defeated.y + randInRange(-36, 36)
        });
      }
    }
  }

  if (source === "hero" || killerId === "hero") {
    state.score.elims += 1;
    state.hero.elims = state.score.elims;
    state.hero.materials.wood = Math.min(999, state.hero.materials.wood + 24);
    state.hero.materials.brick = Math.min(999, state.hero.materials.brick + 18);
    state.hero.materials.metal = Math.min(999, state.hero.materials.metal + 6);
    const siphon = 50;
    const hero = state.hero;
    if (hero) {
      const missingHealth = Math.max(0, hero.maxHealth - hero.health);
      const healthGain = Math.min(missingHealth, siphon);
      if (healthGain > 0) {
        hero.health += healthGain;
      }
      const remaining = siphon - healthGain;
      if (remaining > 0) {
        hero.shield = Math.min(hero.maxShield, hero.shield + remaining);
      }
    }
  } else if (killerId) {
    const killerBot = state.bots.find((bot) => bot.id === killerId);
    if (killerBot) {
      killerBot.elims = (killerBot.elims || 0) + 1;
    }
  }

  if (defeated.elims == null) {
    defeated.elims = 0;
  }

  if (state.phase === "spectate") {
    ensureSpectatorTarget(state, events);
  }
}

function tryUseHeal(state, healId, events) {
  const { hero } = state;
  const count = hero.items[healId] || 0;
  if (count <= 0) return;
  const heal = HEAL_ITEMS.find((item) => item.id === healId);
  if (!heal) return;
  if (heal.type === "health" && hero.health >= hero.maxHealth) return;
  if (heal.type === "shield" && hero.shield >= hero.maxShield) return;

  hero.items[healId] = count - 1;
  if (heal.type === "health") {
    hero.health = Math.min(hero.maxHealth, hero.health + heal.amount);
  } else {
    hero.shield = Math.min(hero.maxShield, hero.shield + heal.amount);
  }
}

function tryInteract(state, events) {
  const { hero, loot, supplyDrops } = state;
  let closestIndex = -1;
  let closestDist = 76;
  for (let i = 0; i < loot.length; i++) {
    const item = loot[i];
    const dist = Math.hypot(item.x - hero.x, item.y - hero.y);
    if (dist < closestDist) {
      closestDist = dist;
      closestIndex = i;
    }
  }
  let supplyIndex = -1;
  let supplyDist = 96;
  for (let i = 0; i < supplyDrops.length; i++) {
    const drop = supplyDrops[i];
    if (drop.opened || !drop.landed) continue;
    const dist = Math.hypot(drop.x - hero.x, drop.y - hero.y);
    if (dist < supplyDist) {
      supplyDist = dist;
      supplyIndex = i;
    }
  }

  if (supplyIndex !== -1 && (closestIndex === -1 || supplyDist < closestDist)) {
    openSupplyDrop(state, supplyIndex, events);
    return;
  }

  if (closestIndex === -1) return;
  const item = loot[closestIndex];
  if (item.type === "weapon") {
    acquireWeapon(hero, item.weapon);
    setBanner(state, events, "info", `${item.weapon.name.toUpperCase()} EQUIPPED`, 2.4);
  } else if (item.type === "heal") {
    hero.items[item.heal.id] = (hero.items[item.heal.id] || 0) + 1;
  }
  loot.splice(closestIndex, 1);
}

function openSupplyDrop(state, index, events) {
  const drop = state.supplyDrops[index];
  if (!drop || drop.opened) return;
  drop.opened = true;
  const { hero } = state;
  const highTier = [WEAPON_LOADOUT[3], WEAPON_LOADOUT[4]];
  const rewardWeapon = cloneWeapon(highTier[Math.floor(Math.random() * highTier.length)]);
  acquireWeapon(hero, rewardWeapon);
  hero.items.shield = (hero.items.shield || 0) + 1;
  hero.materials.wood = Math.min(999, hero.materials.wood + 60);
  hero.materials.metal = Math.min(999, hero.materials.metal + 40);
  setBanner(state, events, "info", `${rewardWeapon.name.toUpperCase()} & LOOT`, 2.6);
  state.supplyDrops.splice(index, 1);
}

function acquireWeapon(hero, weapon) {
  const existingIndex = hero.inventory.findIndex((w) => w.id === weapon.id);
  if (existingIndex >= 0) {
    hero.inventory[existingIndex] = cloneWeapon(weapon);
    hero.currentWeapon = existingIndex;
    return;
  }
  if (hero.inventory.length < 5) {
    hero.inventory.push(cloneWeapon(weapon));
    hero.currentWeapon = hero.inventory.length - 1;
  } else {
    hero.inventory[hero.currentWeapon] = cloneWeapon(weapon);
  }
}

function cycleWeapon(hero) {
  if (hero.inventory.length === 0) return;
  hero.currentWeapon = (hero.currentWeapon + 1) % hero.inventory.length;
}

function setActiveWeapon(hero, index) {
  if (index < 0 || index >= hero.inventory.length) return;
  hero.currentWeapon = index;
}

function cycleSkin(hero) {
  hero.skinIndex = (hero.skinIndex + 1) % SKINS.length;
}

function updateStorm(state, dt, events) {
  const { storm, bots, hero } = state;
  if (!storm.active) {
    storm.countdown = Math.max(0, storm.countdown - dt);
    if (storm.countdown === 0 && !storm.active) {
      storm.active = true;
      storm.radius = STORM_CONFIG.initialRadius;
      storm.targetRadius = STORM_CONFIG.initialRadius;
      storm.shrinkTimer = storm.shrinkInterval;
      setBanner(state, events, "info", "STORM FORMING", 2.6);
    }
  }

  if (storm.active) {
    storm.shrinkTimer -= dt;
    if (storm.shrinkTimer <= 0 && storm.radius > storm.minRadius) {
      storm.targetRadius = Math.max(storm.minRadius, storm.radius - storm.shrinkAmount);
      storm.shrinkTimer = storm.shrinkInterval;
      storm.phase += 1;
      storm.targetX = clamp(storm.targetX + randInRange(-120, 120), WORLD_SIZE * 0.2, WORLD_SIZE * 0.8);
      storm.targetY = clamp(storm.targetY + randInRange(-120, 120), WORLD_SIZE * 0.2, WORLD_SIZE * 0.8);
      setBanner(state, events, "info", `STORM ${storm.phase}`, 2.6);
    }

    storm.radius += (storm.targetRadius - storm.radius) * dt * 0.6;
    storm.centerX += (storm.targetX - storm.centerX) * dt * 0.3;
    storm.centerY += (storm.targetY - storm.centerY) * dt * 0.3;

    if (storm.radius <= storm.minRadius + 0.5) {
      storm.radius = storm.minRadius;
      storm.targetRadius = storm.minRadius;
      storm.shrinkTimer = 0;
    }

    applyStormTick(hero, storm, dt);
    if (hero.health <= 0) {
      triggerDefeat(state, events, { cause: "storm" });
    }
    for (let i = bots.length - 1; i >= 0; i--) {
      const bot = bots[i];
      applyStormTick(bot, storm, dt);
      if (bot.health <= 0) {
        handleBotEliminated(state, i, events, { cause: "storm" });
      }
    }
  } else {
    hero.stormDamage = 0;
    for (const bot of bots) {
      bot.stormDamage = 0;
    }
  }

  const heroAlive = hero.health > 0;
  state.score.alive = Math.max(0, state.bots.length + (heroAlive ? 1 : 0));
}

function applyStormTick(entity, storm, dt) {
  if (!storm.active) {
    entity.stormDamage = 0;
    return;
  }
  const dx = entity.x - storm.centerX;
  const dy = entity.y - storm.centerY;
  const dist = Math.hypot(dx, dy);
  if (dist <= storm.radius) {
    entity.stormDamage = 0;
    return;
  }
  entity.stormDamage = (entity.stormDamage || 0) + dt * storm.damagePerSecond;
  if (entity.stormDamage >= 1) {
    applyDamage(entity, entity.stormDamage);
    entity.stormDamage = 0;
  }
}

function updateCamera(state, canvas) {
  const { hero, camera } = state;
  const viewportWidth = canvas.width;
  const viewportHeight = canvas.height;
  const target = getSpectatorTarget(state) || hero;
  const focusX = target && Number.isFinite(target.x) ? target.x : hero.x;
  const focusY = target && Number.isFinite(target.y) ? target.y : hero.y;
  camera.x = clamp(focusX - viewportWidth / 2, 0, WORLD_SIZE - viewportWidth);
  camera.y = clamp(focusY - viewportHeight / 2, 0, WORLD_SIZE - viewportHeight);
}

function updateHUD(state, hud) {
  if (!hud) return;
  const { hero, score, storm, phase } = state;
  const viewingEntity = phase === "spectate" && state.spectator && state.spectator.active ? getSpectatorTarget(state) || null : hero;
  const target = viewingEntity || hero;
  const targetInventory = target && Array.isArray(target.inventory) ? target.inventory : [];
  const targetItems = target && target.items ? target.items : { medmist: 0, shield: 0 };
  const targetMaterials = target && target.materials ? target.materials : hero.materials || { wood: 0, brick: 0, metal: 0 };
  if (hud.alive) {
    hud.alive.textContent = `ALIVE ${String(score.alive).padStart(2, "0")}`;
  }
  if (hud.elims) {
    hud.elims.textContent = `ELIMS ${score.elims}`;
  }
  if (hud.heals) {
    hud.heals.textContent = `MED ${targetItems.medmist || 0} | SHIELD ${targetItems.shield || 0}`;
  }
  if (hud.storm) {
    hud.storm.textContent = "";
  }
  if (hud.skin) {
    const skinIndex = Number.isFinite(target.skinIndex) ? target.skinIndex : hero.skinIndex || 0;
    const skin = SKINS[skinIndex % SKINS.length];
    const label = skin ? skin.label : "UNKNOWN";
    let suffix = "";
    const spectatingOther = phase === "spectate" && state.spectator && state.spectator.active && target !== hero;
    if (spectatingOther && target && target.name) {
      suffix = ` | ${String(target.name).toUpperCase()}`;
    }
    hud.skin.textContent = `${label.toUpperCase()}${suffix}`;
  }
  if (hud.health) {
    hud.health.textContent = `${Math.max(0, Math.round(target.health || 0))}`;
  }
  if (hud.shield) {
    hud.shield.textContent = `${Math.max(0, Math.round(target.shield || 0))}`;
  }
  if (hud.healthFill) {
    const maxHealth = target.maxHealth ?? hero.maxHealth;
    const health = target.health ?? 0;
    const healthRatio = maxHealth > 0 ? Math.max(0, Math.min(1, health / maxHealth)) : 0;
    hud.healthFill.style.width = `${healthRatio * 100}%`;
  }
  if (hud.shieldFill) {
    const maxShield = target.maxShield ?? hero.maxShield;
    const shield = target.shield ?? 0;
    const shieldRatio = maxShield > 0 ? Math.max(0, Math.min(1, shield / maxShield)) : 0;
    hud.shieldFill.style.width = `${shieldRatio * 100}%`;
  }
  if (hud.wood) {
    hud.wood.textContent = `WOOD ${String(Math.floor(targetMaterials.wood || 0)).padStart(3, "0")}`;
  }
  if (hud.brick) {
    hud.brick.textContent = `BRICK ${String(Math.floor(targetMaterials.brick || 0)).padStart(3, "0")}`;
  }
  if (hud.metal) {
    hud.metal.textContent = `METAL ${String(Math.floor(targetMaterials.metal || 0)).padStart(3, "0")}`;
  }
  if (hud.slots && hud.slots.length) {
    for (let i = 0; i < hud.slots.length; i++) {
      const slotLabel = hud.slots[i];
      if (!slotLabel) continue;
      const weapon = targetInventory[i];
      const slotIcon = hud.slotIcons && hud.slotIcons[i] ? hud.slotIcons[i] : null;
      const slotContainer = slotLabel.parentElement;
      if (weapon) {
        slotLabel.textContent = weapon.name.toUpperCase();
        if (slotIcon) {
          if (weapon.slotIcon) {
            slotIcon.src = `${SLOT_ICON_BASE_PATH}${weapon.slotIcon}`;
            slotIcon.alt = `${weapon.name} icon`;
            slotIcon.dataset.empty = "false";
          } else {
            slotIcon.removeAttribute("src");
            slotIcon.removeAttribute("alt");
            slotIcon.dataset.empty = "true";
          }
        }
        if (slotContainer) {
          slotContainer.dataset.rarity = weapon.rarity || "common";
        }
      } else {
        slotLabel.textContent = "EMPTY";
        if (slotIcon) {
          slotIcon.removeAttribute("src");
          slotIcon.removeAttribute("alt");
          slotIcon.dataset.empty = "true";
        }
        if (slotContainer) {
          slotContainer.dataset.rarity = "common";
        }
      }
      if (slotContainer) {
          const activeIndex = Number.isFinite(target.currentWeapon) ? target.currentWeapon : 0;
          slotContainer.dataset.active = i === activeIndex ? "true" : "false";
        if (weapon && weapon.mapIcon) {
          slotContainer.dataset.mapIcon = weapon.mapIcon;
        } else if (slotContainer.dataset.mapIcon) {
          delete slotContainer.dataset.mapIcon;
        }
        if (weapon && weapon.reloading) {
          slotContainer.dataset.reloading = "true";
        } else if (slotContainer.dataset.reloading) {
          delete slotContainer.dataset.reloading;
        }
        if (weapon && Number.isFinite(weapon.ammoInMag)) {
          slotContainer.dataset.ammo = `${Math.max(0, Math.round(weapon.ammoInMag))}`;
          if (Number.isFinite(weapon.magazineSize)) {
            slotContainer.dataset.ammoMax = `${weapon.magazineSize}`;
          } else if (slotContainer.dataset.ammoMax) {
            delete slotContainer.dataset.ammoMax;
          }
        } else {
          if (slotContainer.dataset.ammo) {
            delete slotContainer.dataset.ammo;
          }
          if (slotContainer.dataset.ammoMax) {
            delete slotContainer.dataset.ammoMax;
          }
        }
      }
    }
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

function spawnVictoryParticles(count = 140) {
  const particles = [];
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * CANVAS_WIDTH,
      y: -Math.random() * 80,
      vx: randInRange(-120, 120),
      vy: randInRange(160, 280),
      spin: randInRange(-6, 6),
      rotation: Math.random() * Math.PI * 2,
      size: randInRange(6, 12),
      life: randInRange(2.2, 4.0),
      color: VICTORY_PARTICLE_COLORS[i % VICTORY_PARTICLE_COLORS.length]
    });
  }
  return particles;
}

function updateVictoryParticles(state, dt) {
  if (!state || !state.victoryParticles || state.victoryParticles.length === 0) {
    return;
  }
  for (let i = state.victoryParticles.length - 1; i >= 0; i--) {
    const particle = state.victoryParticles[i];
    particle.vy += 360 * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.rotation += particle.spin * dt;
    particle.life -= dt;
    if (particle.y > CANVAS_HEIGHT + 60 || particle.life <= 0) {
      state.victoryParticles.splice(i, 1);
    }
  }
}

function drawVictoryParticles(ctx, state) {
  if (!state || !state.victory || !state.victoryParticles || state.victoryParticles.length === 0) {
    return;
  }
  ctx.save();
  for (const particle of state.victoryParticles) {
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rotation);
    ctx.fillStyle = particle.color;
    ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
    ctx.restore();
  }
  ctx.restore();
}

function triggerVictory(state, events) {
  state.phase = "win";
  state.victory = true;
  state.victoryParticles = spawnVictoryParticles();
  if (events && typeof events.setVictoryOverlay === "function") {
    events.setVictoryOverlay(true);
  }
}

function triggerDefeat(state, events, meta = {}) {
  if (!state) return;
  if (state.phase === "spectate" || state.phase === "win") {
    return;
  }
  if (state.hero.health > 0) {
    state.hero.health = 0;
  }
  if (meta.killerId && meta.killerId !== "hero") {
    const killerBot = state.bots.find((bot) => bot.id === meta.killerId);
    if (killerBot) {
      killerBot.elims = (killerBot.elims || 0) + 1;
    }
  }
  enterSpectatorMode(state, events, meta);
}

function setBanner(state, events, type, text, duration) {
  if (!state || !events) {
    return;
  }
  if (type === "info") {
    if (typeof events.pushActionMessage === "function") {
      events.pushActionMessage({ text, type, duration });
    }
    return;
  }
  if (typeof events.setBanner !== "function") {
    return;
  }
  state.banner = { type, text, duration, timer: duration };
  events.setBanner({ type, text });
}

function drawGame(ctx, state) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.save();
  ctx.translate(-state.camera.x, -state.camera.y);

  drawIsland(ctx, state);
  drawBattleBus(ctx, state.bus);
  drawSupplyDrops(ctx, state.supplyDrops);
  drawLoot(ctx, state.loot);
  drawStructures(ctx, state.structures);
  drawBulletsVisual(ctx, state.bullets);
  drawBots(ctx, state.bots);
  drawHeroVisual(ctx, state.hero);

  ctx.restore();
  drawStormHud(ctx, state);
  drawVictoryParticles(ctx, state);
}

function drawIsland(ctx, state) {
  drawOceanBackdrop(ctx);
  drawParallaxGrid(ctx);
  drawSatelliteGlow(ctx);
  drawSmallIslands(ctx);
  drawMainIsland(ctx);
  drawIslandContours(ctx);
  drawRiversOnIsland(ctx);
  drawRoadNetwork(ctx);
  drawMountainRanges(ctx);

  const { storm } = state;
  if (storm.active) {
    ctx.save();
    ctx.fillStyle = "rgba(52, 88, 156, 0.28)";
    ctx.beginPath();
    ctx.arc(storm.centerX, storm.centerY, storm.radius + 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(154, 196, 255, 0.55)";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }
}

function drawOceanBackdrop(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, 0, WORLD_SIZE);
  gradient.addColorStop(0, "#042c4f");
  gradient.addColorStop(0.45, "#053462");
  gradient.addColorStop(1, "#04152e");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);

  ctx.save();
  ctx.strokeStyle = "rgba(64, 174, 255, 0.08)";
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 36]);
  const waveSpacing = 160;
  for (let y = 0; y <= WORLD_SIZE; y += waveSpacing) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(WORLD_SIZE * 0.25, y - 26, WORLD_SIZE * 0.75, y + 26, WORLD_SIZE, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParallaxGrid(ctx) {
  ctx.save();
  ctx.strokeStyle = "rgba(58, 102, 146, 0.1)";
  ctx.lineWidth = 1;
  const spacing = 140;
  for (let x = 0; x <= WORLD_SIZE; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD_SIZE);
    ctx.stroke();
  }
  for (let y = 0; y <= WORLD_SIZE; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_SIZE, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSatelliteGlow(ctx) {
  ctx.save();
  const glow = ctx.createRadialGradient(WORLD_CENTER, WORLD_CENTER - 420, 120, WORLD_CENTER, WORLD_CENTER, WORLD_SIZE * 0.65);
  glow.addColorStop(0, "rgba(126, 186, 255, 0.18)");
  glow.addColorStop(0.5, "rgba(52, 124, 218, 0.12)");
  glow.addColorStop(1, "rgba(12, 26, 44, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);
  ctx.restore();
}

function drawSmallIslands(ctx) {
  for (const island of SMALL_ISLANDS) {
    ctx.save();
    const gradient = ctx.createRadialGradient(island.x, island.y, island.radius * 0.2, island.x, island.y, island.radius * 1.35);
    gradient.addColorStop(0, "rgba(122, 214, 168, 0.82)");
    gradient.addColorStop(0.6, "rgba(98, 166, 120, 0.88)");
    gradient.addColorStop(1, "rgba(16, 36, 52, 0)");
    ctx.beginPath();
    ctx.arc(island.x, island.y, island.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.lineWidth = 20;
    ctx.strokeStyle = "rgba(247, 226, 176, 0.36)";
    ctx.stroke();
    ctx.restore();
  }
}

function drawMainIsland(ctx) {
  ctx.save();
  const steps = 72;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const point = computeIslandPoint(angle, 1);
    if (i === 0) {
      ctx.moveTo(point.x, point.y);
    } else {
      ctx.lineTo(point.x, point.y);
    }
  }
  ctx.closePath();

  const gradient = ctx.createRadialGradient(WORLD_CENTER, WORLD_CENTER - 180, ISLAND_RADIUS * 0.2, WORLD_CENTER, WORLD_CENTER, ISLAND_RADIUS * 1.2);
  gradient.addColorStop(0, "rgba(138, 226, 174, 0.95)");
  gradient.addColorStop(0.45, "rgba(94, 188, 134, 0.92)");
  gradient.addColorStop(0.85, "rgba(52, 140, 112, 0.96)");
  gradient.addColorStop(1, "rgba(16, 58, 72, 0.96)");
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.lineWidth = 42;
  ctx.strokeStyle = "rgba(246, 224, 168, 0.28)";
  ctx.stroke();

  ctx.lineWidth = 18;
  ctx.strokeStyle = "rgba(102, 212, 236, 0.18)";
  ctx.stroke();
  ctx.restore();
}

function drawIslandContours(ctx) {
  ctx.save();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(58, 132, 118, 0.18)";
  for (let scale = 0.65; scale >= 0.35; scale -= 0.1) {
    ctx.beginPath();
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const point = computeIslandPoint(angle, scale);
      if (i === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawRiversOnIsland(ctx) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const river of RIVER_PATHS) {
    ctx.strokeStyle = "rgba(148, 216, 255, 0.78)";
    ctx.lineWidth = river.width;
    ctx.beginPath();
    ctx.moveTo(river.start.x, river.start.y);
    ctx.bezierCurveTo(river.control1.x, river.control1.y, river.control2.x, river.control2.y, river.end.x, river.end.y);
    ctx.stroke();

    ctx.strokeStyle = "rgba(28, 78, 160, 0.55)";
    ctx.lineWidth = Math.max(10, river.width * 0.55);
    ctx.beginPath();
    ctx.moveTo(river.start.x, river.start.y);
    ctx.bezierCurveTo(river.control1.x, river.control1.y, river.control2.x, river.control2.y, river.end.x, river.end.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRoadNetwork(ctx) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const road of ROAD_PATHS) {
    ctx.strokeStyle = "rgba(28, 36, 46, 0.68)";
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(road.start.x, road.start.y);
    ctx.bezierCurveTo(road.control1.x, road.control1.y, road.control2.x, road.control2.y, road.end.x, road.end.y);
    ctx.stroke();

    ctx.strokeStyle = "rgba(186, 198, 216, 0.18)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(road.start.x, road.start.y);
    ctx.bezierCurveTo(road.control1.x, road.control1.y, road.control2.x, road.control2.y, road.end.x, road.end.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMountainRanges(ctx) {
  ctx.save();
  for (const peak of MOUNTAIN_PEAKS) {
    const gradient = ctx.createRadialGradient(peak.x - peak.size * 0.2, peak.y - peak.size * 0.3, peak.size * 0.2, peak.x, peak.y, peak.size);
    gradient.addColorStop(0, "rgba(232, 238, 246, 0.75)");
    gradient.addColorStop(peak.height * 0.5, "rgba(154, 182, 196, 0.78)");
    gradient.addColorStop(1, "rgba(42, 68, 78, 0.88)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(peak.x, peak.y, peak.size * 0.9, peak.size * 1.1, Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(232, 244, 255, 0.22)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(peak.x - peak.size * 0.5, peak.y + peak.size * 0.2);
    ctx.quadraticCurveTo(peak.x, peak.y - peak.size * 0.65, peak.x + peak.size * 0.5, peak.y + peak.size * 0.3);
    ctx.stroke();

    ctx.strokeStyle = "rgba(24, 42, 52, 0.42)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(peak.x - peak.size * 0.4, peak.y + peak.size * 0.45);
    ctx.quadraticCurveTo(peak.x, peak.y, peak.x + peak.size * 0.3, peak.y + peak.size * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function computeIslandPoint(angle, scale = 1) {
  let radius = ISLAND_RADIUS * scale;
  for (const harmonic of ISLAND_VARIATION) {
    radius += Math.sin(angle * harmonic.freq + harmonic.phase) * harmonic.amp * scale;
  }
  return {
    x: WORLD_CENTER + Math.cos(angle) * radius,
    y: WORLD_CENTER + Math.sin(angle) * radius
  };
}

function drawBattleBus(ctx, bus) {
  if (!bus) return;
  ctx.save();
  ctx.translate(bus.x, bus.y);
  ctx.fillStyle = "#1c3f7c";
  ctx.fillRect(-70, -24, 140, 48);
  ctx.fillStyle = "#142c56";
  ctx.fillRect(-54, -40, 108, 16);
  ctx.fillStyle = "#93c4ff";
  ctx.fillRect(-36, -36, 72, 10);
  ctx.fillStyle = "#f4d35e";
  ctx.fillRect(-10, -52, 20, 12);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
  ctx.lineWidth = 2;
  ctx.strokeRect(-70, -24, 140, 48);
  ctx.restore();
}

function drawSupplyDrops(ctx, drops) {
  for (const drop of drops) {
    ctx.save();
    ctx.translate(drop.x, drop.y);
    ctx.fillStyle = "rgba(126, 188, 255, 0.45)";
    ctx.beginPath();
    ctx.arc(0, -44, 24 + Math.sin((drop.pulse || 0) * 2) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3865b7";
    ctx.fillRect(-24, -24, 48, 48);
    ctx.strokeStyle = "#fbe36b";
    ctx.lineWidth = 3;
    ctx.strokeRect(-24, -24, 48, 48);
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 32, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawStructures(ctx, structures) {
  for (const structure of structures) {
    ctx.save();
    ctx.translate(structure.x, structure.y);
    ctx.rotate(structure.angle);
    const integrity = Math.max(0, structure.health) / BUILD_CONFIG.health;
    const color = `rgba(244, ${160 + integrity * 60}, ${100 + integrity * 80}, 0.88)`;
    ctx.fillStyle = color;
    ctx.fillRect(-48, -6, 96, 12);
    ctx.fillRect(-18, -48, 12, 96);
    if (structure.hitFlash && structure.hitFlash > 0) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      ctx.fillRect(-52, -10, 104, 20);
    }
    ctx.restore();
  }
}

function drawLoot(ctx, loot) {
  for (const item of loot) {
    if (item.type === "weapon") {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.fillStyle = item.weapon.color;
      ctx.fillRect(-20, -6, 40, 12);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
      ctx.lineWidth = 2;
      ctx.strokeRect(-20, -6, 40, 12);
      if (item.weapon.mapIcon) {
        ctx.fillStyle = "rgba(240, 244, 255, 0.82)";
        ctx.font = "10px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(item.weapon.mapIcon.toUpperCase(), 0, -10);
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.fillStyle = item.heal.type === "health" ? "#6fffb0" : "#7fb8ff";
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }
}

function getEquippedWeapon(combatant) {
  if (!combatant || !Array.isArray(combatant.inventory) || combatant.inventory.length === 0) {
    return null;
  }
  const index = Number.isFinite(combatant.currentWeapon) ? combatant.currentWeapon : 0;
  const clamped = Math.min(combatant.inventory.length - 1, Math.max(0, index));
  const weapon = combatant.inventory[clamped];
  if (!weapon || !weapon.id) {
    return null;
  }
  return weapon;
}

function getWeaponVisual(weapon) {
  if (!weapon) {
    return DEFAULT_WEAPON_VISUAL;
  }
  const preset = WEAPON_VISUALS[weapon.id];
  if (preset) {
    return preset;
  }
  return {
    ...DEFAULT_WEAPON_VISUAL,
    color: weapon.color || DEFAULT_WEAPON_VISUAL.color
  };
}

function resolveWeaponName(weaponId) {
  if (!weaponId) {
    return "";
  }
  const template = WEAPON_DATA[weaponId];
  if (template && template.name) {
    return template.name.toUpperCase();
  }
  if (typeof weaponId === "string") {
    return weaponId.replace(/[^a-zA-Z0-9]+/g, " ").trim().toUpperCase();
  }
  return "";
}

function resolveKillSource(state, meta = {}) {
  const cause = meta.cause || meta.source || "weapon";
  if (meta.killerName) {
    return {
      killer: String(meta.killerName).toUpperCase(),
      weaponName: resolveWeaponName(meta.weaponId),
      cause
    };
  }

  if (cause === "storm" || meta.source === "storm") {
    return {
      killer: "STORM",
      weaponName: "",
      cause: "storm"
    };
  }

  if (meta.source === "hero" || meta.killerId === "hero") {
    return {
      killer: resolveDisplayName(state?.hero),
      weaponName: resolveWeaponName(meta.weaponId),
      cause: "weapon"
    };
  }

  if (meta.source === "bot" || typeof meta.killerId === "string") {
    const killerBot = state?.bots?.find((bot) => bot.id === meta.killerId) || null;
    if (killerBot) {
      return {
        killer: resolveDisplayName(killerBot),
        weaponName: resolveWeaponName(meta.weaponId),
        cause: "weapon"
      };
    }
  }

  if (cause === "environment") {
    return {
      killer: "ISLAND",
      weaponName: "",
      cause
    };
  }

  return {
    killer: "UNKNOWN",
    weaponName: resolveWeaponName(meta.weaponId),
    cause
  };
}

function buildKillFeedEntry(state, victimName, meta = {}) {
  const resolvedVictim = resolveDisplayName({ name: victimName });
  const source = resolveKillSource(state, meta);

  return {
    id: meta.id || `${Date.now()}-${Math.random()}`,
    killer: source.killer,
    victim: resolvedVictim,
    weapon: source.weaponName,
    cause: source.cause
  };
}

function drawCharacterSprite(ctx, skin, options) {
  const {
    x,
    y,
    angle = 0,
    size = 26,
    weapon,
    damageFlash = 0,
    trailColor = null
  } = options;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  ctx.beginPath();
  ctx.ellipse(0, size * 0.55, size * 0.9, size * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(angle);

  if (trailColor) {
    ctx.strokeStyle = trailColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = size * 0.22;
    ctx.beginPath();
    ctx.moveTo(-size * 0.9, 0);
    ctx.lineTo(-size * 1.45, 0);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (damageFlash > 0) {
    const flashAlpha = Math.min(0.55, 0.25 + damageFlash * 1.8);
    ctx.fillStyle = `rgba(255, 118, 118, ${flashAlpha})`;
    ctx.beginPath();
    ctx.ellipse(-size * 0.05, 0, size * 0.75, size, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = skin.accent;
  ctx.beginPath();
  ctx.ellipse(-size * 0.32, 0, size * 0.2, size * 0.48, Math.PI / 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = skin.primary;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.68, size * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = skin.accent;
  ctx.beginPath();
  ctx.ellipse(size * 0.05, 0, size * 0.54, size * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  if (weapon) {
    const visual = getWeaponVisual(weapon);
    const scale = size / 28;
    const length = visual.length * scale;
    const width = visual.width * scale;
    ctx.fillStyle = visual.color;
    ctx.fillRect(size * 0.28, -width / 2, length, width);
    ctx.fillStyle = visual.trim;
    ctx.fillRect(size * 0.28 + length * 0.55, -width * 0.25, length * 0.28, width * 0.5);
    ctx.fillStyle = "rgba(16, 24, 32, 0.35)";
    ctx.fillRect(size * 0.1, -width * 0.22, size * 0.18, width * 0.44);
  }

  ctx.fillStyle = skin.accent;
  ctx.beginPath();
  ctx.ellipse(size * 0.12, -size * 0.08, size * 0.22, size * 0.5, -Math.PI / 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f2f6ff";
  ctx.beginPath();
  ctx.arc(size * 0.55, -size * 0.08, size * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(10, 18, 32, 0.55)";
  ctx.beginPath();
  ctx.ellipse(size * 0.55, -size * 0.08, size * 0.2, size * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBulletsVisual(ctx, bullets) {
  for (const bullet of bullets) {
    ctx.save();
    ctx.translate(bullet.x, bullet.y);
    const angle = Math.atan2(bullet.vy, bullet.vx);
    ctx.rotate(angle);
    ctx.fillStyle = bullet.owner === "hero" ? "#fff4ac" : "#ff7f7f";
    ctx.fillRect(-12, -2, 24, 4);
    ctx.restore();

    if (bullet.explosiveRadius) {
      ctx.save();
      ctx.strokeStyle = bullet.owner === "hero" ? "rgba(255, 191, 128, 0.3)" : "rgba(255, 96, 96, 0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.explosiveRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawBots(ctx, bots) {
  for (const bot of bots) {
    const skin = SKINS[bot.skinIndex % SKINS.length];
    const weapon = getEquippedWeapon(bot);
    const facing = Number.isFinite(bot.targetAngle) ? bot.targetAngle : Math.atan2(bot.vy, bot.vx);
    drawCharacterSprite(ctx, skin, {
      x: bot.x,
      y: bot.y,
      angle: Number.isFinite(facing) ? facing : 0,
      size: 24,
      weapon,
      damageFlash: bot.damageFlash
    });
  }
}

function drawHeroVisual(ctx, hero) {
  if (!hero || hero.dropState === "eliminated") {
    return;
  }
  const skin = SKINS[hero.skinIndex % SKINS.length];
  const weapon = getEquippedWeapon(hero);
  drawCharacterSprite(ctx, skin, {
    x: hero.x,
    y: hero.y,
    angle: hero.angle || 0,
    size: 28,
    weapon,
    damageFlash: hero.damageFlash,
    trailColor: hero.emoteTimer > 0 ? skin.trail : null
  });
}

function drawStormHud(ctx, state) {
  const miniSize = 160;
  const padding = 14;
  const scale = miniSize / WORLD_SIZE;
  const { storm, hero, bots } = state;

  ctx.save();
  ctx.translate(ctx.canvas.width - miniSize - padding, padding);
  ctx.fillStyle = "rgba(10, 18, 36, 0.82)";
  ctx.fillRect(0, 0, miniSize, miniSize);
  ctx.strokeStyle = "rgba(126, 176, 255, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, miniSize, miniSize);

  if (storm.active) {
    ctx.strokeStyle = "rgba(154, 196, 255, 0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(storm.centerX * scale, storm.centerY * scale, Math.max(12, storm.radius * scale), 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = "rgba(126, 176, 255, 0.12)";
    ctx.fillRect(0, 0, miniSize, miniSize);
    const timer = Math.ceil(storm.countdown);
    const mm = String(Math.floor(timer / 60)).padStart(2, "0");
    const ss = String(timer % 60).padStart(2, "0");
    ctx.fillStyle = "rgba(204, 228, 255, 0.92)";
    ctx.font = "10px 'Press Start 2P', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("STORM IN", miniSize / 2, miniSize / 2 - 10);
    ctx.font = "12px 'Press Start 2P', monospace";
    ctx.fillText(`${mm}:${ss}`, miniSize / 2, miniSize / 2 + 10);
  }

  ctx.fillStyle = "#6ef7ff";
  ctx.fillRect(hero.x * scale - 2, hero.y * scale - 2, 4, 4);

  ctx.fillStyle = "rgba(255, 94, 120, 0.7)";
  for (const bot of bots) {
    ctx.fillRect(bot.x * scale - 1, bot.y * scale - 1, 2, 2);
  }

  const stormValue = storm.active ? Math.max(0, Math.ceil(storm.shrinkTimer)) : Math.max(0, Math.ceil(storm.countdown));
  ctx.fillStyle = "rgba(240, 248, 255, 0.92)";
  ctx.font = "12px 'Press Start 2P', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText(`⛈️ ${stormValue}`, miniSize / 2, miniSize + 8);

  ctx.restore();
}

function randomPointInRing(radius) {
  const angle = Math.random() * Math.PI * 2;
  const distance = Math.random() * radius;
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance
  };
}

function resolveBulletStructureCollision(state, bullet) {
  const { structures } = state;
  for (let i = structures.length - 1; i >= 0; i--) {
    const structure = structures[i];
    const radius = 52;
    if (distanceSquared(bullet, structure) < (radius + (bullet.hitRadius || 0)) ** 2) {
      const damage = bullet.explosiveRadius ? bullet.damage * 1.2 : bullet.damage || 20;
      structure.health -= damage;
      structure.hitFlash = 0.2;
      if (structure.health <= 0) {
        structure.ttl = 0;
      }
      return true;
    }
  }
  return false;
}

function distanceSquared(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function randInRange(min, max) {
  return Math.random() * (max - min) + min;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
