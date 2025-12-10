import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { applyPs1Material } from "./ps1Material";

const BASE_SPEED = 10;
const DASH_MULTIPLIER = 1.6;
const GRAVITY = 32;
const JUMP_VELOCITY = 11;
const FRAME_CAP = 1 / 14;
const CAMERA_QUANTIZE = 64;
const POSITION_QUANTIZE = 72;

function quantize(value, precision) {
  return Math.round(value * precision) / precision;
}

const Player = forwardRef(function Player({
  stateRef,
  onShoot,
  onHeal,
  mapRadius,
  isActive
}, ref) {
  const groupRef = useRef();
  const bodyRef = useRef();
  const velocityRef = useRef(new THREE.Vector3());
  const cameraTarget = useRef(new THREE.Vector3());
  const yawRef = useRef(0);
  const pitchRef = useRef(-0.1);
  const shootCooldown = useRef(0);
  const frameAccumulator = useRef(0);
  const { camera, gl } = useThree();

  const input = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    dash: false,
    jump: false,
    canJump: true,
    heal: false,
    firing: false
  });

  useImperativeHandle(ref, () => ({
    position: groupRef.current?.position,
    object: groupRef.current
  }));

  useEffect(() => {
    const handleKeyDown = (event) => {
      switch (event.code) {
        case "KeyW":
          input.current.forward = true;
          break;
        case "KeyS":
          input.current.backward = true;
          break;
        case "KeyA":
          input.current.left = true;
          break;
        case "KeyD":
          input.current.right = true;
          break;
        case "ShiftLeft":
          input.current.dash = true;
          break;
        case "Space":
          if (input.current.canJump) {
            input.current.jump = true;
            input.current.canJump = false;
          }
          break;
        case "KeyH":
          input.current.heal = true;
          break;
        default:
          break;
      }
    };

    const handleKeyUp = (event) => {
      switch (event.code) {
        case "KeyW":
          input.current.forward = false;
          break;
        case "KeyS":
          input.current.backward = false;
          break;
        case "KeyA":
          input.current.left = false;
          break;
        case "KeyD":
          input.current.right = false;
          break;
        case "ShiftLeft":
          input.current.dash = false;
          break;
        case "Space":
          input.current.jump = false;
          break;
        case "KeyH":
          input.current.heal = false;
          break;
        default:
          break;
      }
    };

    const handleMouseDown = (event) => {
      if (event.button !== 0) return;
      input.current.firing = true;
      if (document.pointerLockElement !== gl.domElement) {
        gl.domElement.requestPointerLock?.();
      }
      if (!isActive) return;
      const fired = onShoot?.();
      if (fired !== false) {
        shootCooldown.current = 0.2;
      }
    };

    const handleMouseUp = (event) => {
      if (event.button !== 0) return;
      input.current.firing = false;
    };

    const handleMouseMove = (event) => {
      if (!isActive) return;
      const sensitivity = 0.0035;
      yawRef.current -= event.movementX * sensitivity;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current - event.movementY * sensitivity * 0.5,
        -0.35,
        0.4
      );
    };

    const canvas = gl.domElement;

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    canvas.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      canvas.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [gl, isActive, onShoot]);

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.position.set(0, 1, 0);
      velocityRef.current.set(0, 0, 0);
    }
  }, []);

  const forwardVector = useMemo(() => new THREE.Vector3(), []);
  const sideVector = useMemo(() => new THREE.Vector3(), []);
  const moveVector = useMemo(() => new THREE.Vector3(), []);
  const cameraOffset = useMemo(() => new THREE.Vector3(-1.2, 1.6, 5.4), []);
  const lookVector = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const player = groupRef.current;
    if (!player) return;

    frameAccumulator.current += delta;
    if (frameAccumulator.current < FRAME_CAP) {
      return;
    }
    const step = frameAccumulator.current;
    frameAccumulator.current = 0;

    if (input.current.heal && onHeal) {
      onHeal();
      input.current.heal = false;
    }

    if (isActive && input.current.firing && shootCooldown.current <= 0) {
      const fired = onShoot?.();
      if (fired !== false) {
        shootCooldown.current = 0.2;
      }
    }

    shootCooldown.current = Math.max(0, shootCooldown.current - step);

    forwardVector.set(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yawRef.current);
    sideVector.set(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yawRef.current);

    moveVector.set(0, 0, 0);
    if (input.current.forward) moveVector.add(forwardVector);
    if (input.current.backward) moveVector.sub(forwardVector);
    if (input.current.left) moveVector.sub(sideVector);
    if (input.current.right) moveVector.add(sideVector);

    if (moveVector.lengthSq() > 0) {
      moveVector.normalize();
    }

    const speed = BASE_SPEED * (input.current.dash ? DASH_MULTIPLIER : 1);
    velocityRef.current.x = moveVector.x * speed;
    velocityRef.current.z = moveVector.z * speed;

    velocityRef.current.y -= GRAVITY * step;

    if (input.current.jump) {
      velocityRef.current.y = JUMP_VELOCITY;
      input.current.jump = false;
    }

    player.position.addScaledVector(velocityRef.current, step);

    if (player.position.y <= 1) {
      player.position.y = 1;
      velocityRef.current.y = 0;
      input.current.canJump = true;
    }

    const planarDistance = Math.hypot(player.position.x, player.position.z);
    if (planarDistance > mapRadius) {
      const ratio = mapRadius / planarDistance;
      player.position.x *= ratio;
      player.position.z *= ratio;
    }

    player.position.x = quantize(player.position.x, POSITION_QUANTIZE);
    player.position.y = quantize(player.position.y, POSITION_QUANTIZE);
    player.position.z = quantize(player.position.z, POSITION_QUANTIZE);

    const targetYaw = Math.atan2(-moveVector.x, -moveVector.z);
    if (moveVector.lengthSq() > 0.001) {
      const current = player.rotation.y;
      const twoPi = Math.PI * 2;
      let delta = targetYaw - current;
      delta = ((delta + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
      player.rotation.y = current + delta * 0.35;
    }

    cameraTarget.current.copy(cameraOffset);
    cameraTarget.current.applyAxisAngle(new THREE.Vector3(0, 1, 0), yawRef.current);
    cameraTarget.current.applyAxisAngle(new THREE.Vector3(1, 0, 0), pitchRef.current * 0.4);
    cameraTarget.current.add(player.position);

    camera.position.lerp(cameraTarget.current, 0.16);
    camera.position.set(
      quantize(camera.position.x, CAMERA_QUANTIZE),
      quantize(camera.position.y, CAMERA_QUANTIZE),
      quantize(camera.position.z, CAMERA_QUANTIZE)
    );
    lookVector.set(player.position.x, player.position.y + 1.4, player.position.z);
    lookVector.set(
      quantize(lookVector.x, CAMERA_QUANTIZE),
      quantize(lookVector.y, CAMERA_QUANTIZE),
      quantize(lookVector.z, CAMERA_QUANTIZE)
    );
    camera.lookAt(lookVector);

    if (bodyRef.current) {
      bodyRef.current.rotation.y += moveVector.lengthSq() > 0 ? step * 4 : 0;
    }

    if (stateRef?.current) {
      stateRef.current.position = player.position.clone();
    }
  });

  return (
    <group ref={groupRef} position={[0, 1, 0]}>
      <mesh ref={bodyRef} castShadow receiveShadow scale={[0.9, 1.2, 0.9]}>
        <capsuleGeometry args={[0.6, 1.2, 2, 6]} />
        <meshToonMaterial
          color="#f5c16c"
          onUpdate={(material) => applyPs1Material(material, { intensity: 0.0055, speed: 6.2, quantize: 58 })}
        />
      </mesh>
      <mesh position={[0, 1.1, -0.4]} scale={[0.6, 0.4, 1.4]} castShadow>
        <boxGeometry />
        <meshToonMaterial
          color="#4f5cff"
          onUpdate={(material) => applyPs1Material(material, { intensity: 0.004, speed: 5.6, quantize: 60 })}
        />
      </mesh>
      <mesh position={[0.35, 0.7, -0.4]} rotation={[0, 0.1, 0]} scale={[0.2, 0.2, 0.8]} castShadow>
        <boxGeometry />
        <meshToonMaterial
          color="#dbe9ff"
          onUpdate={(material) => applyPs1Material(material, { intensity: 0.0045, speed: 6.8, quantize: 64 })}
        />
      </mesh>
    </group>
  );
});

export default Player;
