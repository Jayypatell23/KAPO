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
  ambientIntensity: number;
  dirIntensity: number;
  hemiSky: string;
  hemiGround: string;
}

const SKY_PRESETS: Record<DaylightMode, SkyPreset> = {
  morning: {
    topColor: "#1475D0",
    midColor: "#58B9F7",
    horizonColor: "#FFE8C8",
    sunColor: "#FFF3C4",
    sunPos: [110, 62, -90],
    fogColor: "#D8EBF8",
    ambientIntensity: 0.72,
    dirIntensity: 1.55,
    hemiSky: "#A5D8FF",
    hemiGround: "#E7C49A",
  },
  noon: {
    topColor: "#0A64C2",
    midColor: "#33A6F2",
    horizonColor: "#CFEFFF",
    sunColor: "#FFFFFF",
    sunPos: [30, 140, -60],
    fogColor: "#C8EAFC",
    ambientIntensity: 0.85,
    dirIntensity: 1.85,
    hemiSky: "#99D6FF",
    hemiGround: "#DFBF9F",
  },
  golden: {
    topColor: "#0E4C9A",
    midColor: "#3FA3E6",
    horizonColor: "#FFD699",
    sunColor: "#FFDC85",
    sunPos: [-110, 48, -110],
    fogColor: "#F6DEC2",
    ambientIntensity: 0.68,
    dirIntensity: 1.9,
    hemiSky: "#7CC6FF",
    hemiGround: "#D48858",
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
  varying vec3 vWorldPosition;

  void main() {
    vec3 dir = normalize(vWorldPosition);
    float h = clamp(dir.y, 0.0, 1.0);

    vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.32, h));
    col = mix(col, topColor, smoothstep(0.28, 0.92, h));

    float sunAmount = max(dot(dir, normalize(sunDirection)), 0.0);
    col += sunColor * pow(sunAmount, 220.0) * 1.4;
    col += sunColor * pow(sunAmount, 18.0) * 0.28;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function CloudCluster({
  position,
  scale,
  speed,
  opacity,
}: {
  position: [number, number, number];
  scale: number;
  speed: number;
  opacity: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const startX = position[0];

  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.position.x += speed * Math.min(delta, 0.1);
    if (ref.current.position.x > 165) {
      ref.current.position.x = -165;
    }
    if (ref.current.position.x < -165) {
      ref.current.position.x = 165;
    }
    void startX;
  });

  return (
    <group ref={ref} position={position} scale={scale}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[6.5, 10, 8]} />
        <meshStandardMaterial color="#FFFFFF" transparent opacity={opacity} roughness={1} />
      </mesh>
      <mesh position={[5.8, -1.2, 0.5]}>
        <sphereGeometry args={[5.0, 10, 8]} />
        <meshStandardMaterial color="#FFF9F0" transparent opacity={opacity} roughness={1} />
      </mesh>
      <mesh position={[-5.4, -1.1, -0.6]}>
        <sphereGeometry args={[4.8, 10, 8]} />
        <meshStandardMaterial color="#F5FAFF" transparent opacity={opacity} roughness={1} />
      </mesh>
      <mesh position={[2.2, 2.5, -0.5]}>
        <sphereGeometry args={[4.4, 10, 8]} />
        <meshStandardMaterial color="#FFFFFF" transparent opacity={opacity} roughness={1} />
      </mesh>
    </group>
  );
}

interface SkyEnvironmentProps {
  daylightMode?: DaylightMode;
  cloudCount?: number;
  windSpeed?: number;
  shadows?: boolean;
}

export function SkyEnvironment({
  daylightMode = "golden",
  cloudCount = 16,
  windSpeed = 9,
  shadows = true,
}: SkyEnvironmentProps) {
  const preset = SKY_PRESETS[daylightMode] ?? SKY_PRESETS.golden;

  const skyUniforms = useMemo(
    () => ({
      topColor: { value: new THREE.Color(preset.topColor) },
      midColor: { value: new THREE.Color(preset.midColor) },
      horizonColor: { value: new THREE.Color(preset.horizonColor) },
      sunColor: { value: new THREE.Color(preset.sunColor) },
      sunDirection: {
        value: new THREE.Vector3(...preset.sunPos).normalize(),
      },
    }),
    [preset]
  );

  const clouds = useMemo(() => {
    const items: Array<{
      id: number;
      position: [number, number, number];
      scale: number;
      speedFactor: number;
      opacity: number;
    }> = [];
    for (let i = 0; i < cloudCount; i++) {
      const seed = (i + 1) * 13.37;
      const x = ((Math.sin(seed * 2.1) * 0.5 + 0.5) * 300) - 150;
      const y = 52 + ((Math.cos(seed * 1.3) * 0.5 + 0.5) * 34);
      const z = -140 + ((Math.sin(seed * 3.7) * 0.5 + 0.5) * 280);
      if (Math.hypot(x, z) < 35) continue;
      items.push({
        id: i,
        position: [x, y, z],
        scale: 0.9 + ((Math.sin(seed * 4.2) * 0.5 + 0.5) * 1.4),
        speedFactor: 0.4 + ((Math.cos(seed * 5.1) * 0.5 + 0.5) * 0.6),
        opacity: 0.8 + ((Math.sin(seed * 1.8) * 0.5 + 0.5) * 0.16),
      });
    }
    return items;
  }, [cloudCount]);

  return (
    <group>
      <color attach="background" args={[preset.fogColor]} />
      <fog attach="fog" args={[preset.fogColor, 95, 290]} />

      {/* Sky dome */}
      <mesh scale={[310, 310, 310]}>
        <sphereGeometry args={[1, 24, 16]} />
        <shaderMaterial
          vertexShader={skyVertexShader}
          fragmentShader={skyFragmentShader}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Sun glow orb */}
      <mesh position={preset.sunPos}>
        <sphereGeometry args={[11, 16, 16]} />
        <meshBasicMaterial color={preset.sunColor} />
      </mesh>

      {/* Atmospheric & directional lighting */}
      <ambientLight intensity={preset.ambientIntensity} color="#FFF6E5" />
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, 0.72]} />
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
      />

      {/* Dynamic drifting clouds */}
      {clouds.map((c) => (
        <CloudCluster
          key={c.id}
          position={c.position}
          scale={c.scale}
          speed={(windSpeed * 0.28 + 1.0) * c.speedFactor}
          opacity={c.opacity}
        />
      ))}
    </group>
  );
}
