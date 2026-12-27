"use client";

import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { DaylightMode } from "@/types/game";

interface SkyPreset {
  topColor: string;
  midColor: string;
  horizonColor: string;
  sunColor: string;
  sunPos: [number, number, number];
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambientIntensity: number;
  dirIntensity: number;
  hemiSky: string;
  hemiGround: string;
  cloudOpacity: number;
}

/**
 * Natural Indian afternoon sky palette inspired by real-world Ahmedabad / North India
 * rooftop footage: cool pastel sky blue overhead blending into soft dusty horizon haze.
 */
const SKY_PRESETS: Record<DaylightMode, SkyPreset> = {
  morning: {
    topColor: "#5C98CF",
    midColor: "#92BEE1",
    horizonColor: "#DCE4EA",
    sunColor: "#FFF3D9",
    sunPos: [120, 66, -100],
    fogColor: "#D6DFE6",
    fogNear: 58,
    fogFar: 210,
    ambientIntensity: 0.78,
    dirIntensity: 1.25,
    hemiSky: "#C4DDF0",
    hemiGround: "#9C9488",
    cloudOpacity: 0.34,
  },
  noon: {
    topColor: "#4D8EC9",
    midColor: "#7FB3DC",
    horizonColor: "#CBD8E2",
    sunColor: "#FFFBF2",
    sunPos: [45, 130, -80],
    fogColor: "#C8D5DF",
    fogNear: 60,
    fogFar: 220,
    ambientIntensity: 0.88,
    dirIntensity: 1.45,
    hemiSky: "#B8D5EA",
    hemiGround: "#8E8B84",
    cloudOpacity: 0.24,
  },
  golden: {
    topColor: "#578EC4",
    midColor: "#8DB9DB",
    horizonColor: "#D9DFE2",
    sunColor: "#FFF0CE",
    sunPos: [-110, 62, -105],
    fogColor: "#CFD8DE",
    fogNear: 56,
    fogFar: 215,
    ambientIntensity: 0.82,
    dirIntensity: 1.35,
    hemiSky: "#BBD5E8",
    hemiGround: "#968E82",
    cloudOpacity: 0.28,
  },
};

const skyVertexShader = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const skyFragmentShader = /* glsl */ `
  uniform vec3 topColor;
  uniform vec3 midColor;
  uniform vec3 horizonColor;
  uniform vec3 sunColor;
  uniform vec3 sunDirection;
  uniform float uTime;
  varying vec3 vWorldPosition;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldPosition);
    float h = clamp(dir.y, 0.0, 1.0);

    // Authentic atmospheric gradient with pale horizon haze
    vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
    col = mix(col, topColor, smoothstep(0.24, 0.88, h));

    // Soft natural diffused sunlight glow
    float sunAmount = max(dot(dir, normalize(sunDirection)), 0.0);
    col += sunColor * pow(sunAmount, 180.0) * 0.72;
    col += sunColor * pow(sunAmount, 12.0) * 0.16;

    // Subtle wispy high-altitude haze clouds (no blocky spheres!)
    if (h > 0.06) {
      vec2 uv = dir.xz / (h + 0.18);
      float c = fbm(uv * 1.45 + vec2(uTime * 0.008, uTime * 0.003));
      float wisps = smoothstep(0.54, 0.84, c) * smoothstep(0.06, 0.32, h) * 0.22;
      col = mix(col, vec3(0.95, 0.96, 0.98), wisps);
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

interface SkyEnvironmentProps {
  daylightMode?: DaylightMode;
  cloudCount?: number;
  windSpeed?: number;
  shadows?: boolean;
}

export function SkyEnvironment({
  daylightMode = "noon",
  shadows = true,
}: SkyEnvironmentProps) {
  const preset = SKY_PRESETS[daylightMode] ?? SKY_PRESETS.noon;
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const skyUniforms = useMemo(
    () => ({
      topColor: { value: new THREE.Color(preset.topColor) },
      midColor: { value: new THREE.Color(preset.midColor) },
      horizonColor: { value: new THREE.Color(preset.horizonColor) },
      sunColor: { value: new THREE.Color(preset.sunColor) },
      sunDirection: {
        value: new THREE.Vector3(...preset.sunPos).normalize(),
      },
      uTime: { value: 0 },
    }),
    [preset]
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += Math.min(delta, 0.1);
    }
  });

  return (
    <group>
      <color attach="background" args={[preset.fogColor]} />
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />

      {/* Natural hazy sky dome with procedural wispy clouds */}
      <mesh scale={[310, 310, 310]}>
        <sphereGeometry args={[1, 28, 20]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={skyVertexShader}
          fragmentShader={skyFragmentShader}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Soft diffused afternoon lighting (low-contrast authentic daylight) */}
      <ambientLight intensity={preset.ambientIntensity} color="#F7F8FA" />
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, 0.78]} />
      <directionalLight
        position={preset.sunPos}
        intensity={preset.dirIntensity}
        color={preset.sunColor}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
        shadow-camera-near={10}
        shadow-camera-far={260}
        shadow-bias={-0.0004}
      />
    </group>
  );
}
