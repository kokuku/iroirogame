import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { applyPs1Material } from "./ps1Material";

const ENEMY_SPEED = 5.8;
const ENEMY_CLOSE_SPEED = 2.6;
const SHOOT_DAMAGE = 11;
const FRAME_STEP = 1 / 11;
const POSITION_QUANTIZE = 60;

function quantize(value, precision) {
  return Math.round(value * precision) / precision;
}

export default function EnemyAI({ enemy, playerRef, registerEnemy, onAttack, isActive }) {
  const groupRef = useRef();
  const tempDirection = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);
  const strafeVector = useMemo(() => new THREE.Vector3(), []);
  const upVector = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const shootTimer = useRef(THREE.MathUtils.randFloat(0.8, 1.6));
  const frameAccumulator = useRef(0);
  const strafeTimer = useRef(THREE.MathUtils.randFloat(0.7, 1.4));
  const strafeDir = useRef(Math.random() > 0.5 ? 1 : -1);

  useEffect(() => {
    registerEnemy(enemy.id, groupRef);
    return () => registerEnemy(enemy.id, null);
  }, [enemy.id, registerEnemy]);

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.position.copy(enemy.position);
    }
  }, [enemy.position]);

  useFrame((state, delta) => {
    const enemyGroup = groupRef.current;
    const playerObject = playerRef.current;
    if (!enemyGroup || !playerObject) return;

    frameAccumulator.current += delta;
    if (frameAccumulator.current < FRAME_STEP) return;
    const step = frameAccumulator.current;
    frameAccumulator.current = 0;

    if (isActive) {
      lookTarget.copy(playerObject.position).sub(enemyGroup.position);
      const distance = lookTarget.length();
      if (distance > 0.001) {
        lookTarget.normalize();
      }
      const desiredRange = enemy.preferredRange ?? 18;
      const aggression = enemy.aggression ?? 1;
      const cautiousSpeed = ENEMY_CLOSE_SPEED * (enemy.cautious ?? 0.9);

      if (distance > desiredRange + 4) {
        tempDirection.copy(lookTarget).multiplyScalar(ENEMY_SPEED * aggression * step);
        enemyGroup.position.add(tempDirection);
      } else if (distance < desiredRange - 2.2) {
        tempDirection.copy(lookTarget).multiplyScalar(-cautiousSpeed * step);
        enemyGroup.position.add(tempDirection);
      } else {
        strafeTimer.current -= step;
        if (strafeTimer.current <= 0) {
          strafeDir.current *= -1;
          strafeTimer.current = THREE.MathUtils.randFloat(0.8, 1.6);
        }
        strafeVector.copy(lookTarget).cross(upVector).normalize();
        const strafeAmount = step * 3.8 * strafeDir.current * (enemy.strafe ?? 1);
        enemyGroup.position.addScaledVector(strafeVector, strafeAmount);
      }

      enemyGroup.position.x = quantize(enemyGroup.position.x, POSITION_QUANTIZE);
      enemyGroup.position.z = quantize(enemyGroup.position.z, POSITION_QUANTIZE);
      enemyGroup.position.y = 1;
      enemyGroup.rotation.y = Math.atan2(-lookTarget.x, -lookTarget.z);
      shootTimer.current -= step;
      if (shootTimer.current <= 0 && distance < 70) {
        const cadence = THREE.MathUtils.randFloat(0.9, 1.6) * (enemy.fireRate ?? 1);
        shootTimer.current = cadence;
        onAttack(SHOOT_DAMAGE);
      }
    }
  });

  return (
    <group ref={groupRef} castShadow>
      <mesh position={[0, 1.05, 0]} scale={[0.9, 1.2, 0.9]}>
        <icosahedronGeometry args={[0.9, 0]} />
        <meshToonMaterial
          color={enemy.color}
          onUpdate={(material) => applyPs1Material(material, { intensity: 0.0045, speed: 5.4, quantize: 58 })}
        />
      </mesh>
      <mesh position={[0, 0.25, 0]} scale={[1.6, 0.4, 1.6]}>
        <cylinderGeometry args={[0.6, 0.7, 0.4, 6]} />
        <meshToonMaterial
          color="#2e2a38"
          onUpdate={(material) => applyPs1Material(material, { intensity: 0.0038, speed: 4.8, quantize: 60 })}
        />
      </mesh>
      <mesh position={[0.45, 0.9, -0.7]} rotation={[0, 0.3, 0]} scale={[0.18, 0.22, 1.6]}>
        <boxGeometry />
        <meshToonMaterial
          color="#cbc7ff"
          onUpdate={(material) => applyPs1Material(material, { intensity: 0.004, speed: 6.2, quantize: 62 })}
        />
      </mesh>
    </group>
  );
}
