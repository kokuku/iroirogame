import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uStrength;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    float noise = hash(vUv * (uTime * 12.0)) * 2.0 - 1.0;
    noise += hash(vUv * 480.0 + uTime);
    float shade = clamp(noise * uStrength, -0.4, 0.4);
    gl_FragColor = vec4(vec3(shade), 0.12);
  }
`;

export default function Ps1GraphicsPass({ targetWidth = 320, targetHeight = 240, jitter = 0.45, fps = 14, ditherStrength = 0.22 }) {
  const { gl, size, camera } = useThree();
  const timeRef = useRef(0);
  const frameTimer = useRef(0);
  const originalPixelRatio = useRef(gl.getPixelRatio());
  const overlayScene = useMemo(() => new THREE.Scene(), []);
  const overlayCamera = useMemo(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uStrength: { value: ditherStrength }
        },
        transparent: true,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER
      }),
    [ditherStrength]
  );
  const quad = useMemo(() => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), [material]);

  useEffect(() => {
    overlayScene.add(quad);
    const widthRatio = targetWidth / size.width;
    const heightRatio = targetHeight / size.height;
    const minimal = Math.min(originalPixelRatio.current, widthRatio, heightRatio);
    const nextRatio = Math.max(0.3, minimal);
    gl.setPixelRatio(nextRatio);
    gl.domElement.style.imageRendering = "pixelated";
    return () => {
      overlayScene.remove(quad);
      gl.setPixelRatio(originalPixelRatio.current);
      gl.domElement.style.imageRendering = "";
      camera.projectionMatrix.elements[8] = 0;
      camera.projectionMatrix.elements[9] = 0;
    };
  }, [camera, gl, overlayScene, quad, size.height, size.width, targetHeight, targetWidth]);

  useFrame(({ gl }, delta) => {
    frameTimer.current += delta;
    const frameDuration = 1 / fps;
    if (frameTimer.current >= frameDuration) {
      frameTimer.current = 0;
      camera.projectionMatrix.elements[8] = (Math.random() - 0.5) * jitter * 0.008;
      camera.projectionMatrix.elements[9] = (Math.random() - 0.5) * jitter * 0.008;
    }

    timeRef.current += delta;
    material.uniforms.uTime.value = timeRef.current;

    gl.autoClear = false;
    gl.clearDepth();
    gl.render(overlayScene, overlayCamera);
    gl.autoClear = true;
  }, -1);

  return null;
}
