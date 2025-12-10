import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { applyPs1Material } from "./ps1Material";

const HIT_DAMAGE = 34;

export default function WeaponSystem({
  playerRef,
  playerStateRef,
  enemyRegistry,
  onRegisterFire,
  onEnemyHit,
  onHitConfirm,
  isActive
}) {
  const { camera } = useThree();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const origin = useMemo(() => new THREE.Vector3(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const flashRef = useRef();
  const flashTimer = useRef(0);
  const tempPosition = useMemo(() => new THREE.Vector3(), []);
  const tempDirection = useMemo(() => new THREE.Vector3(), []);
  const tempOffset = useMemo(() => new THREE.Vector3(), []);

  const shoot = useCallback(() => {
    const playerState = playerStateRef.current;
    if (!isActive || !playerState) {
      return { fired: false };
    }
    if (playerState.ammo <= 0) {
      return { fired: false };
    }
    playerState.ammo = Math.max(0, playerState.ammo - 1);

    if (flashRef.current) {
      flashRef.current.visible = true;
      flashTimer.current = 0.1;
    }

    const playerObject = playerRef.current;
    if (!playerObject) {
      return { fired: true, hit: false };
    }

    camera.getWorldPosition(origin);
    camera.getWorldDirection(direction).normalize();
    raycaster.set(origin, direction);
    raycaster.far = 90;

    let hitEnemyId = null;
    let minDistance = Infinity;

    enemyRegistry.current.forEach((ref, id) => {
      const object = ref?.current;
      if (!object) return;
      const intersections = raycaster.intersectObject(object, true);
      if (intersections.length > 0) {
        const distance = intersections[0].distance;
        if (distance < minDistance) {
          minDistance = distance;
          hitEnemyId = id;
        }
      }
    });

    if (hitEnemyId) {
      onEnemyHit(hitEnemyId, HIT_DAMAGE);
      onHitConfirm?.();
      return { fired: true, hit: true };
    }

    return { fired: true, hit: false };
  }, [camera, enemyRegistry, isActive, onEnemyHit, onHitConfirm, playerRef, playerStateRef, raycaster, direction, origin]);

  useEffect(() => {
    onRegisterFire(shoot);
  }, [onRegisterFire, shoot]);

  useFrame((_, delta) => {
    if (!flashRef.current) return;
    camera.getWorldPosition(tempPosition);
    camera.getWorldDirection(tempDirection).normalize();
    tempOffset.copy(tempDirection).multiplyScalar(1.5);
    tempOffset.y -= 0.2;
    flashRef.current.position.copy(tempPosition).add(tempOffset);
    flashRef.current.quaternion.copy(camera.quaternion);
    if (flashTimer.current > 0) {
      flashTimer.current -= delta;
      flashRef.current.visible = flashTimer.current > 0;
      flashRef.current.scale.setScalar(1 + Math.random() * 0.3);
      flashRef.current.rotation.z += delta * 14;
    } else {
      flashRef.current.visible = false;
    }
  });

  return (
    <mesh ref={flashRef} position={[0.35, 1.3, -1]} visible={false}>
      <coneGeometry args={[0.3, 0.8, 4]} />
      <meshBasicMaterial
        color="#ffd591"
        transparent
        opacity={0.8}
        onUpdate={(material) => applyPs1Material(material, { intensity: 0.004, speed: 7.4, quantize: 64 })}
      />
    </mesh>
  );
}
