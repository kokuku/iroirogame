import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import * as THREE from "three";
import Player from "./Player";
import EnemyAI from "./EnemyAI";
import WeaponSystem from "./WeaponSystem";
import SafeZone from "./SafeZone";
import Ps1GraphicsPass from "./Ps1GraphicsPass";
import { applyPs1Material, Ps1MaterialTicker } from "./ps1Material";
import { useI18n } from "../i18n";

const MAP_RADIUS = 90;
const ENEMY_COUNT_RANGE = [6, 12];
const LOOT_COUNT = 14;
const PLAYER_BASE_AMMO = 24;
const PLAYER_MAX_HEALTH = 100;

export default function GameScene({ onExit }) {
  const { t } = useI18n();
  const [runId, setRunId] = useState(0);
  const [phase, setPhase] = useState("playing");
  const phaseRef = useRef("playing");
  phaseRef.current = phase;

  const playerStateRef = useRef({
    health: PLAYER_MAX_HEALTH,
    maxHealth: PLAYER_MAX_HEALTH,
    ammo: PLAYER_BASE_AMMO,
    position: new THREE.Vector3(0, 1, 0),
    alive: true
  });
  const playerObjectRef = useRef(null);

  const safeZoneState = useRef({
    radius: 80,
    targetRadius: 12,
    shrinkInterval: 16,
    shrinkSpeed: 12,
    countdown: 4,
    timer: 0
  });
  const [zoneRadius, setZoneRadius] = useState(safeZoneState.current.radius);

  const [enemies, setEnemies] = useState(() => spawnEnemies());
  const enemyRegistry = useRef(new Map());

  const initialLoot = useMemo(() => spawnLoot(), [runId]);
  const [loot, setLoot] = useState(initialLoot);
  const lootRef = useRef(initialLoot);
  lootRef.current = loot;

  const [notifications, setNotifications] = useState([]);
  const notificationTimers = useRef(new Map());
  const [hitMarker, setHitMarker] = useState(false);
  const hitTimerRef = useRef(null);
  const [outsideZone, setOutsideZone] = useState(false);

  useEffect(() => {
    return () => {
      notificationTimers.current.forEach((timer) => window.clearTimeout(timer));
      notificationTimers.current.clear();
      if (hitTimerRef.current) {
        window.clearTimeout(hitTimerRef.current);
        hitTimerRef.current = null;
      }
    };
  }, []);

  const [hudSnapshot, setHudSnapshot] = useState(() => ({
    survivors: enemies.length + 1,
    health: PLAYER_MAX_HEALTH,
    ammo: PLAYER_BASE_AMMO,
    zone: safeZoneState.current.radius
  }));

  const weaponFireRef = useRef(null);

  const registerEnemy = useCallback((id, ref) => {
    if (ref) {
      enemyRegistry.current.set(id, ref);
    } else {
      enemyRegistry.current.delete(id);
    }
  }, []);

  const updateHud = useCallback(
    (overrides = {}) => {
      const playerState = playerStateRef.current;
      setHudSnapshot((prev) => ({
        survivors: overrides.survivors ?? prev.survivors,
        health: overrides.health ?? playerState.health,
        ammo: overrides.ammo ?? playerState.ammo,
        zone: overrides.zone ?? zoneRadius
      }));
    },
    [zoneRadius]
  );

  const pushNotification = useCallback(
    (key, replacements, ttl = 2600) => {
      const id = `${key}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const text = t(`ps1.notifications.${key}`, replacements);
      setNotifications((prev) => [...prev.slice(-2), { id, text }]);
      const timer = window.setTimeout(() => {
        setNotifications((prev) => prev.filter((item) => item.id !== id));
        notificationTimers.current.delete(id);
      }, ttl);
      notificationTimers.current.set(id, timer);
    },
    [t]
  );

  const handleEnemyHit = useCallback(
    (id, damage) => {
      setEnemies((prev) => {
        const next = prev
          .map((enemy) => {
            if (enemy.id !== id) return enemy;
            const updated = { ...enemy, health: Math.max(0, enemy.health - damage) };
            return updated;
          })
          .filter((enemy) => enemy.health > 0);
        const survivors = next.length + (playerStateRef.current.alive ? 1 : 0);
        updateHud({ survivors });
        if (next.length === 0 && phaseRef.current === "playing") {
          setPhase("victory");
        }
        return next;
      });
    },
    [updateHud]
  );

  const handleEnemyOutsideZone = useCallback(
    (id, damage) => {
      if (phaseRef.current !== "playing") return;
      handleEnemyHit(id, damage);
    },
    [handleEnemyHit]
  );

  const handlePlayerDamage = useCallback(
    (amount) => {
      if (phaseRef.current !== "playing") return;
      playerStateRef.current.health = Math.max(0, playerStateRef.current.health - amount);
      updateHud({ health: playerStateRef.current.health });
      pushNotification("damageTaken", { value: amount });
      if (playerStateRef.current.health <= 0) {
        playerStateRef.current.alive = false;
        setPhase("defeat");
      }
    },
    [pushNotification, updateHud]
  );

  const handleHeal = useCallback(
    (value) => {
      playerStateRef.current.health = Math.min(
        playerStateRef.current.maxHealth,
        playerStateRef.current.health + value
      );
      updateHud({ health: playerStateRef.current.health });
      pushNotification("healed", { value });
    },
    [pushNotification, updateHud]
  );

  const handleLootPickup = useCallback(
    (item) => {
      if (item.type === "ammo") {
        playerStateRef.current.ammo += item.value;
        updateHud({ ammo: playerStateRef.current.ammo });
        pushNotification("itemPicked", { item: t("ps1.hud.ammo") });
      } else if (item.type === "medkit") {
        handleHeal(item.value);
        pushNotification("itemPicked", { item: t("ps1.hud.health") });
      }
      setLoot((prev) => prev.filter((entry) => entry.id !== item.id));
      lootRef.current = lootRef.current.filter((entry) => entry.id !== item.id);
    },
    [handleHeal, pushNotification, t, updateHud]
  );

  const handleRegisterFire = useCallback((fireFn) => {
    weaponFireRef.current = fireFn;
  }, []);

  const triggerHitMarker = useCallback(() => {
    setHitMarker(true);
    if (hitTimerRef.current) {
      window.clearTimeout(hitTimerRef.current);
    }
    hitTimerRef.current = window.setTimeout(() => {
      setHitMarker(false);
      hitTimerRef.current = null;
    }, 160);
  }, []);

  const handlePlayerShoot = useCallback(() => {
    if (phaseRef.current !== "playing" || !weaponFireRef.current) return;
    const outcome = weaponFireRef.current();
    if (!outcome?.fired) return;
    updateHud({ ammo: playerStateRef.current.ammo });
    if (!outcome.hit && playerStateRef.current.ammo < 5) {
      pushNotification("ammoLow");
    }
  }, [pushNotification, updateHud]);

  const resetMatch = useCallback(() => {
    notificationTimers.current.forEach((timer) => window.clearTimeout(timer));
    notificationTimers.current.clear();
    setPhase("playing");
    phaseRef.current = "playing";
    const freshEnemies = spawnEnemies();
    setEnemies(freshEnemies);
    const freshLoot = spawnLoot();
    setLoot(freshLoot);
    lootRef.current = freshLoot;
    safeZoneState.current = {
      radius: 80,
      targetRadius: 12,
      shrinkInterval: 16,
      shrinkSpeed: 12,
      countdown: 4,
      timer: 0
    };
    setZoneRadius(80);
    playerStateRef.current = {
      health: PLAYER_MAX_HEALTH,
      maxHealth: PLAYER_MAX_HEALTH,
      ammo: PLAYER_BASE_AMMO,
      position: new THREE.Vector3(0, 1, 0),
      alive: true
    };
    setHudSnapshot({
      survivors: freshEnemies.length + 1,
      health: PLAYER_MAX_HEALTH,
      ammo: PLAYER_BASE_AMMO,
      zone: 80
    });
    setNotifications([]);
    setHitMarker(false);
    setOutsideZone(false);
    setRunId((value) => value + 1);
  }, []);

  return (
    <div className="ps1-container">
      <button type="button" className="nav-back-button" onClick={onExit}>
        {t("ps1.navBack")}
      </button>
      <section className="ps1-stage" aria-label="Retro Royale island">
        <div className="ps1-canvas-wrapper">
          <Canvas
            shadows
            dpr={[0.5, 0.75]}
            camera={{ position: [0, 16, 32], fov: 58 }}
            onCreated={({ gl }) => {
              gl.setClearColor("#1a1d2a", 1);
              gl.toneMapping = THREE.NoToneMapping;
              gl.domElement.style.imageRendering = "pixelated";
            }}
          >
            <color attach="background" args={["#101217"]} />
            <fog attach="fog" args={["#d0d6e2", 35, 130]} />
            <ambientLight intensity={0.35} />
            <directionalLight
              position={[32, 46, -28]}
              intensity={1.4}
              castShadow
              shadow-mapSize={new THREE.Vector2(512, 512)}
            />
            <hemisphereLight args={["#b8c4ff", "#2a2b2e", 0.6]} />

            <Terrain />
            <Environment preset="sunset" />

            <Player
              key={runId}
              ref={playerObjectRef}
              stateRef={playerStateRef}
              onShoot={handlePlayerShoot}
              onHeal={() => handleHeal(20)}
              mapRadius={MAP_RADIUS}
              isActive={phase === "playing"}
            />

            {enemies.map((enemy) => (
              <EnemyAI
                key={enemy.id}
                enemy={enemy}
                playerRef={playerObjectRef}
                registerEnemy={registerEnemy}
                onAttack={handlePlayerDamage}
                isActive={phase === "playing"}
              />
            ))}

            <WeaponSystem
              playerRef={playerObjectRef}
              playerStateRef={playerStateRef}
              enemyRegistry={enemyRegistry}
              onRegisterFire={handleRegisterFire}
              onEnemyHit={handleEnemyHit}
              onHitConfirm={triggerHitMarker}
              isActive={phase === "playing"}
            />

            <SafeZone
              stateRef={safeZoneState}
              playerRef={playerObjectRef}
              enemyRegistry={enemyRegistry}
              onPlayerDamage={handlePlayerDamage}
              onEnemyDamage={handleEnemyOutsideZone}
              onShrinkStart={() => pushNotification("zoneShrinking")}
              onRadiusChange={(value) => {
                setZoneRadius(value);
                updateHud({ zone: value });
              }}
              onPlayerOutsideChange={setOutsideZone}
              isActive={phase === "playing"}
            />

            <LootDrops loot={loot} />
            <Ps1MaterialTicker />
            <Ps1GraphicsPass />
            <GameDirector
              phaseRef={phaseRef}
              playerRef={playerObjectRef}
              playerStateRef={playerStateRef}
              lootRef={lootRef}
              onLootPickup={handleLootPickup}
              mapRadius={MAP_RADIUS}
              onFallDamage={() => handlePlayerDamage(999)}
            />
          </Canvas>
        </div>

        <HudOverlay
          hud={hudSnapshot}
          notifications={notifications}
          t={t}
          phase={phase}
          onRetry={resetMatch}
          hitMarker={hitMarker}
          outsideZone={outsideZone}
        />
        <ControlsLegend t={t} />
      </section>
    </div>
  );
}

function Terrain() {
  const islandMaterial = useMemo(
    () =>
      new THREE.MeshToonMaterial({
        color: "#6b8064",
        gradientMap: createSimpleGradient()
      }),
    []
  );
  const cliffMaterial = useMemo(
    () =>
      new THREE.MeshToonMaterial({
        color: "#3f3c4a",
        gradientMap: createSimpleGradient()
      }),
    []
  );
  const waterMaterial = useMemo(
    () =>
      new THREE.MeshToonMaterial({
        color: "#436b9c",
        gradientMap: createSimpleGradient()
      }),
    []
  );

  useEffect(() => {
    applyPs1Material(islandMaterial, { intensity: 0.005, speed: 4.6, quantize: 56 });
    applyPs1Material(cliffMaterial, { intensity: 0.006, speed: 3.8, quantize: 52 });
    applyPs1Material(waterMaterial, { intensity: 0.009, speed: 2.6, quantize: 40 });
  }, [cliffMaterial, islandMaterial, waterMaterial]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]} receiveShadow>
        <circleGeometry args={[MAP_RADIUS * 1.4, 24]} />
        <primitive object={waterMaterial} attach="material" />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow castShadow>
        <circleGeometry args={[MAP_RADIUS, 32]} />
        <primitive object={islandMaterial} attach="material" />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]} receiveShadow castShadow>
        <ringGeometry args={[MAP_RADIUS * 0.92, MAP_RADIUS, 48]} />
        <primitive object={cliffMaterial} attach="material" />
      </mesh>

      {generateRockProps().map((props) => (
        <mesh key={props.id} position={props.position} rotation={props.rotation} scale={props.scale} castShadow>
          <icosahedronGeometry args={[props.radius, 0]} />
          <meshToonMaterial
            color={props.color}
            onUpdate={(material) => applyPs1Material(material, { intensity: 0.004, speed: 5.2, quantize: 60 })}
          />
        </mesh>
      ))}
    </group>
  );
}

function LootDrops({ loot }) {
  return (
    <group>
      {loot.map((item) => (
        <mesh
          key={item.id}
          position={[item.position.x, 0.8, item.position.z]}
          rotation={[0, item.rotation, 0]}
          scale={[0.6, 0.8, 0.6]}
        >
          <octahedronGeometry args={[item.type === "ammo" ? 1 : 1.3, 0]} />
          <meshToonMaterial
            color={item.type === "ammo" ? "#ffcf4a" : "#f15b8a"}
            onUpdate={(material) => applyPs1Material(material, { intensity: 0.003, speed: 6, quantize: 58 })}
          />
        </mesh>
      ))}
    </group>
  );
}

function HudOverlay({ hud, notifications, t, phase, onRetry, hitMarker, outsideZone }) {
  const roundedZone = Math.max(0, Math.round(hud.zone));
  return (
    <div className="ps1-hud">
      <div className="ps1-crosshair" data-hit={hitMarker ? "true" : "false"} />
      <div className="ps1-hud__row">
        <span>{t("ps1.hud.survivors")}: {hud.survivors}</span>
        <span>{t("ps1.hud.health")}: {Math.round(hud.health)}</span>
        <span>{t("ps1.hud.ammo")}: {hud.ammo}</span>
        <span>{t("ps1.hud.zone")}: {roundedZone}</span>
      </div>
      <div className="ps1-hud__notifications">
        {notifications.map((entry) => (
          <span key={entry.id}>{entry.text}</span>
        ))}
      </div>
      {outsideZone && (
        <div className="ps1-hud__warning">
          {t("ps1.hud.outside")}
        </div>
      )}
      {phase !== "playing" && (
        <div className="ps1-hud__phase">
          <h2>{phase === "victory" ? t("ps1.hud.victory") : t("ps1.hud.defeat")}</h2>
          <button type="button" onClick={onRetry}>
            {t("ps1.hud.retry")}
          </button>
        </div>
      )}
    </div>
  );
}

function ControlsLegend({ t }) {
  return (
    <div className="ps1-controls">
      <p>{t("ps1.controls.move")}</p>
      <p>{t("ps1.controls.dash")}</p>
      <p>{t("ps1.controls.jump")}</p>
      <p>{t("ps1.controls.aim")}</p>
      <p>{t("ps1.controls.fire")}</p>
      <p>{t("ps1.controls.heal")}</p>
    </div>
  );
}

function GameDirector({ phaseRef, playerRef, lootRef, onLootPickup, mapRadius, onFallDamage }) {
  const temp = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    if (phaseRef.current !== "playing") return;
    const player = playerRef.current;
    if (!player) return;
    const position = player.position;
    const distance = Math.sqrt(position.x * position.x + position.z * position.z);
    if (distance > mapRadius) {
      position.x *= 0.98;
      position.z *= 0.98;
    }
    if (position.y < -10) {
      onFallDamage();
    }

    for (const item of lootRef.current) {
      temp.set(item.position.x, 0, item.position.z);
      const dist = temp.distanceTo(position);
      if (dist < 2.6) {
        onLootPickup(item);
      }
    }
  });

  return null;
}

function spawnEnemies() {
  const count = Math.floor(
    ENEMY_COUNT_RANGE[0] + Math.random() * (ENEMY_COUNT_RANGE[1] - ENEMY_COUNT_RANGE[0])
  );
  const enemies = [];
  for (let i = 0; i < count; i++) {
    enemies.push({
      id: `enemy-${i}-${Math.random().toString(16).slice(2)}`,
      position: randomPointOnIsland(MAP_RADIUS * 0.8),
      health: 60 + Math.random() * 40,
      preferredRange: THREE.MathUtils.randFloat(16, 26),
      aggression: THREE.MathUtils.randFloat(0.85, 1.25),
      cautious: THREE.MathUtils.randFloat(0.75, 1.1),
      strafe: THREE.MathUtils.randFloat(0.8, 1.3),
      fireRate: THREE.MathUtils.randFloat(0.9, 1.2),
      color: choose([
        "#ff8276",
        "#ffc56b",
        "#67d6ff",
        "#c38dff"
      ])
    });
  }
  return enemies;
}

function spawnLoot() {
  const items = [];
  for (let i = 0; i < LOOT_COUNT; i++) {
    const type = Math.random() > 0.5 ? "ammo" : "medkit";
    items.push({
      id: `loot-${i}-${Math.random().toString(16).slice(2)}`,
      type,
      value: type === "ammo" ? 12 + Math.floor(Math.random() * 8) : 24,
      position: randomPointOnIsland(MAP_RADIUS * 0.75),
      rotation: Math.random() * Math.PI * 2
    });
  }
  return items;
}

function randomPointOnIsland(radius) {
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.sqrt(Math.random()) * radius;
  return new THREE.Vector3(
    Math.cos(angle) * dist,
    0,
    Math.sin(angle) * dist
  );
}

function choose(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function generateRockProps() {
  const rocks = [];
  for (let i = 0; i < 14; i++) {
    rocks.push({
      id: `rock-${i}`,
      position: [
        (Math.random() - 0.5) * MAP_RADIUS * 1.4,
        0.8 + Math.random() * 2,
        (Math.random() - 0.5) * MAP_RADIUS * 1.4
      ],
      rotation: [
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      ],
      scale: 1 + Math.random() * 2,
      radius: 1.6 + Math.random() * 1.4,
      color: choose(["#645c73", "#574a69", "#7a6b88"])
    });
  }
  return rocks;
}

function createSimpleGradient() {
  const size = 4;
  const data = new Uint8Array(4 * size);
  for (let i = 0; i < size; i++) {
    const shade = Math.round(255 * (i / (size - 1)));
    const base = i * 4;
    data[base] = shade;
    data[base + 1] = shade;
    data[base + 2] = shade;
    data[base + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, 1, THREE.RGBAFormat);
  texture.needsUpdate = true;
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  if ("colorSpace" in texture) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  texture.generateMipmaps = false;
  return texture;
}
