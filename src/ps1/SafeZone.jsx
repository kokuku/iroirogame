import React, { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { applyPs1Material } from "./ps1Material";

const DAMAGE_INTERVAL = 0.7;
const DAMAGE_AMOUNT = 8;

export default function SafeZone({
  stateRef,
  playerRef,
  enemyRegistry,
  onPlayerDamage,
  onEnemyDamage,
  onShrinkStart,
  onRadiusChange,
  onPlayerOutsideChange,
  isActive = true
}) {
  const ringRef = useRef();
  const pulseRef = useRef();
  const shrinkStarted = useRef(false);
  const damageTimer = useRef(0);
  const previousRadius = useRef(stateRef.current?.radius ?? 1);
  const playerOutsideRef = useRef(false);

  useEffect(() => {
    previousRadius.current = stateRef.current?.radius ?? 1;
  }, [stateRef]);

  useFrame((_, delta) => {
    const zone = stateRef.current;
    if (!zone) return;

    const player = playerRef.current;
    let playerOutside = false;
    if (player) {
      const distance = Math.hypot(player.position.x, player.position.z);
      playerOutside = distance > zone.radius;
    }
    if (playerOutsideRef.current !== playerOutside) {
      playerOutsideRef.current = playerOutside;
      onPlayerOutsideChange?.(playerOutside);
    }

    if (!isActive) {
      if (ringRef.current) {
        ringRef.current.scale.setScalar(zone.radius);
      }
      if (pulseRef.current) {
        pulseRef.current.scale.setScalar(zone.radius);
      }
      return;
    }

    if (zone.countdown > 0) {
      zone.countdown = Math.max(0, zone.countdown - delta);
    } else {
      if (!shrinkStarted.current) {
        shrinkStarted.current = true;
        onShrinkStart?.();
      }
      zone.radius = Math.max(zone.targetRadius, zone.radius - zone.shrinkSpeed * delta);
      if (Math.abs(zone.radius - previousRadius.current) > 0.05) {
        previousRadius.current = zone.radius;
        onRadiusChange?.(zone.radius);
      }
      if (zone.radius <= zone.targetRadius + 0.5) {
        zone.shrinkSpeed = 0;
      }
      if (pulseRef.current) {
        const pulse = 1 + Math.sin(Date.now() * 0.002) * 0.06;
        pulseRef.current.scale.setScalar(zone.radius * pulse);
      }
    }

    if (ringRef.current) {
      ringRef.current.scale.setScalar(zone.radius);
    }

    damageTimer.current += delta;
    if (damageTimer.current >= DAMAGE_INTERVAL) {
      damageTimer.current = 0;
      applyZoneDamage(
        zone.radius,
        playerRef,
        enemyRegistry,
        onPlayerDamage,
        onEnemyDamage,
        playerOutside
      );
    }
  });

  return (
    <group position={[0, 0.1, 0]}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 1, 48]} />
        <meshBasicMaterial
          color="#ffe3f7"
          transparent
          opacity={0.5}
          onUpdate={(material) => applyPs1Material(material, { intensity: 0.004, speed: 5.4, quantize: 46 })}
        />
      </mesh>
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.6, 0.62, 32]} />
        <meshBasicMaterial
          color="#ffd0ff"
          transparent
          opacity={0.18}
          onUpdate={(material) => applyPs1Material(material, { intensity: 0.005, speed: 6.2, quantize: 44 })}
        />
      </mesh>
    </group>
  );
}

function applyZoneDamage(
  radius,
  playerRef,
  enemyRegistry,
  onPlayerDamage,
  onEnemyDamage,
  playerOutside
) {
  const player = playerRef.current;
  if (player && playerOutside) {
    onPlayerDamage?.(DAMAGE_AMOUNT);
  }

  enemyRegistry.current.forEach((ref, id) => {
    const enemy = ref?.current;
    if (!enemy) return;
    const position = enemy.position;
    const dist = Math.hypot(position.x, position.z);
    if (dist > radius) {
      onEnemyDamage?.(id, DAMAGE_AMOUNT);
    }
  });
}
