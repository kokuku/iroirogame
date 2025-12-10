import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const TRACKED_MATERIALS = new Set();

function injectPs1Chunk(material, config) {
  const { intensity, speed, quantize } = config;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uPs1Intensity = { value: intensity };
    shader.uniforms.uPs1Speed = { value: speed };
    shader.uniforms.uPs1Quantize = { value: quantize };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uTime;
uniform float uPs1Intensity;
uniform float uPs1Speed;
uniform float uPs1Quantize;`
      )
      .replace(
        "#include <begin_vertex>",
        `vec3 transformed = vec3(position);
    float q = uPs1Quantize;
    vec2 wobbleXY = sin((position.zy + uTime * 0.65) * uPs1Speed) * uPs1Intensity;
    transformed.xy += wobbleXY;
    float wobbleZ = cos((position.x + position.y + uTime * 0.9) * (uPs1Speed * 0.82)) * uPs1Intensity;
    transformed.z += wobbleZ;
    #ifdef USE_UV
    transformed.xy += sin((uv.xy + uTime * 0.35) * (uPs1Speed * 0.6)) * (uPs1Intensity * 0.6);
    #endif
    transformed = floor(transformed * q) / q;`
      );
    material.userData.__ps1Shader = shader;
  };
  material.needsUpdate = true;
}

function ensureDispose(material) {
  if (material.userData.__ps1DisposeAttached) return;
  const handleDispose = () => {
    TRACKED_MATERIALS.delete(material);
    material.removeEventListener("dispose", handleDispose);
  };
  material.userData.__ps1DisposeAttached = true;
  material.addEventListener("dispose", handleDispose);
}

export function applyPs1Material(material, options = {}) {
  if (!material || material.userData.__ps1Applied) {
    return material;
  }
  const config = {
    intensity: options.intensity ?? 0.006,
    speed: options.speed ?? 5,
    quantize: options.quantize ?? 48
  };
  material.userData.__ps1Applied = config;
  injectPs1Chunk(material, config);
  TRACKED_MATERIALS.add(material);
  ensureDispose(material);
  return material;
}

export function usePs1MaterialTicker() {
  useFrame(({ clock }) => {
    TRACKED_MATERIALS.forEach((material) => {
      const shader = material.userData.__ps1Shader;
      if (!shader) return;
      const config = material.userData.__ps1Applied;
      shader.uniforms.uTime.value = clock.elapsedTime;
      shader.uniforms.uPs1Intensity.value = config.intensity;
      shader.uniforms.uPs1Speed.value = config.speed;
      shader.uniforms.uPs1Quantize.value = config.quantize;
    });
  });
}

export function Ps1MaterialTicker() {
  usePs1MaterialTicker();
  return null;
}
