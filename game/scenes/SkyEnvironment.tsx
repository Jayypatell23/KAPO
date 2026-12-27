"use client";

import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { DaylightMode } from "@/types/game";

interface SkyPreset {
  zenithLeft: string;
  zenithRight: string;
  horizonLeft: string;
  horizonRight: string;
  sunColor: string;
  sunPos: [number, number, number];
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambientIntensity: number;
  dirIntensity: number;
  hemiSky: string;
  hemiGround: string;
}

/**
 * Calibrated directly against real Ahmedabad Uttarayan rooftop photography:
 * - Default "golden": Cool pale silver-blue left/upper sky blending horizontally
 *   and vertically into glowing apricot-peach sunset haze on the right horizon.
 */
const SKY_PRESETS: Record<DaylightMode, SkyPreset> = {
  golden: {
    zenithLeft: "#C4CDD4",
    zenithRight: "#E8C9A9",
    horizonLeft: "#D9CFC5",
    horizonRight: "#F6BE84",
    sunColor: "#FFE0B5",
    sunPos: [155, 36, -95],
    fogColor: "#DCC6B0",
    fogNear: 52,
    fogFar: 205,
    ambientIntensity: 0.72,
    dirIntensity: 1.15,
    hemiSky: "#E3CFC0",
    hemiGround: "#473D38",
  },
  morning: {
    zenithLeft: "#AEC6D9",
    zenithRight: "#D8DEE3",
    horizonLeft: "#D8DFE4",
    horizonRight: "#F2E2CC",
    sunColor: "#FFF3DC",
    sunPos: [130, 52, -95],
    fogColor: "#D8DCE0",
    fogNear: 56,
    fogFar: 215,
    ambientIntensity: 0.82,
    dirIntensity: 1.25,
    hemiSky: "#C8DBE8",
    hemiGround: "#6B645C",
  },
  noon: {
    zenithLeft: "#79A7CE",
    zenithRight: "#9CC0DE",
    horizonLeft: "#CBD7E0",
    horizonRight: "#DCE4EA",
    sunColor: "#FFFDF6",
    sunPos: [60, 125, -80],
    fogColor: "#CED8E0",
    fogNear: 60,
    fogFar: 225,
    ambientIntensity: 0.9,
    dirIntensity: 1.4,
    hemiSky: "#BBD4E8",
    hemiGround: "#7B766F",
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
  uniform vec3 zenithLeft;
  uniform vec3 zenithRight;
  uniform vec3 horizonLeft;
  uniform vec3 horizonRight;
  uniform vec3 sunColor;
  uniform vec3 sunDirection;
  varying vec3 vWorldPosition;

  void main() {
    vec3 dir = normalize(vWorldPosition);
    float h = clamp(dir.y, 0.0, 1.0);

    // Horizontal warm-sunset factor from left (cool silver-blue) to right (warm apricot-peach)
    vec3 sunDirN = normalize(sunDirection);
    float side = clamp(dot(normalize(vec3(dir.x, 0.0, dir.z)), normalize(vec3(sunDirN.x, 0.0, sunDirN.z))) * 0.5 + 0.5, 0.0, 1.0);
    float sideSmooth = smoothstep(0.08, 0.96, side);

    vec3 horizonCol = mix(horizonLeft, horizonRight, sideSmooth);
    vec3 zenithCol = mix(zenithLeft, zenithRight, sideSmooth * 0.85);

    // Velvety smooth vertical atmospheric gradient matching real sunset haze
    float elevBlend = pow(h, 0.62);
    vec3 col = mix(horizonCol, zenithCol, elevBlend);

    // Soft broad Mie sunset glow near the right horizon (no hard cartoon sun orb!)
    float sunDot = max(dot(dir, sunDirN), 0.0);
    col += sunColor * pow(sunDot, 3.8) * 0.24;
    col += sunColor * pow(sunDot, 16.0) * 0.14;

    // Slight lower-horizon dusty warmth directly behind distant rooftops
    float horizonBand = exp(-h * 9.5);
    col = mix(col, horizonCol * 1.03, horizonBand * 0.35);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function seeded(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * 190 distant Uttarayan kites rendered in a single GPU-instanced draw call:
 * mostly crisp dark silhouettes against the apricot-silver sunset haze, plus
 * mid-distance translucent white, yellow-green, and saffron kites catching backlight.
 */
function DistantUttarayanKites({ windSpeed = 8 }: { windSpeed?: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1.08);
    g.rotateZ(Math.PI / 4); // Authentic diamond patang silhouette
    return g;
  }, []);

  const kites = useMemo(() => {
    const count = 190;
    const palette = [
      "#1E1D1F", // backlit silhouette speck (most common in real photos)
      "#272427",
      "#362F2D",
      "#2A2E30",
      "#F0F4F7", // translucent backlit white patang
      "#C7D453", // bright lime-yellow backlit kite
      "#E58B3B", // warm saffron speck
      "#9B3A3D", // muted crimson speck
    ];

    return Array.from({ length: count }, (_, i) => {
      const angle = seeded(i * 3.1) * Math.PI * 2;
      // Place kites across the mid-to-far sky dome at natural Uttarayan heights
      const radius = i < 20 ? 44 + seeded(i * 5.7) * 32 : 70 + seeded(i * 7.3) * 115;
      const height = 17 + seeded(i * 11.9) * 86;
      const size = i < 8 ? 1.7 + seeded(i * 13.3) * 1.6 : 0.45 + seeded(i * 17.1) * 1.1;
      const colorHex =
        i < 10
          ? i % 3 === 0
            ? "#F2F4F7"
            : i % 3 === 1
            ? "#CBD64B"
            : "#272427"
          : palette[Math.floor(seeded(i * 19.7) * palette.length * 0.72)];
      return {
        angle,
        radius,
        baseX: Math.cos(angle) * radius,
        baseY: height,
        baseZ: Math.sin(angle) * radius,
        size,
        phase: seeded(i * 23.1) * Math.PI * 2,
        speed: 0.4 + seeded(i * 29.3) * 0.7,
        rotZ: (seeded(i * 31.7) - 0.5) * 0.9,
        color: new THREE.Color(colorHex),
      };
    });
  }, []);

  useMemo(() => {
    // Colors applied on first frame once ref is mounted
  }, []);

  const coloredRef = useRef(false);

  useFrame(({ clock, camera }) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    if (!coloredRef.current) {
      kites.forEach((k, i) => mesh.setColorAt(i, k.color));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      coloredRef.current = true;
    }

    const t = clock.getElapsedTime();
    const swayScale = 0.8 + windSpeed * 0.08;

    for (let i = 0; i < kites.length; i++) {
      const k = kites[i];
      const swayX = Math.sin(t * k.speed * 0.55 + k.phase) * 2.2 * swayScale;
      const swayY = Math.cos(t * k.speed * 0.72 + k.phase) * 1.1;
      dummy.position.set(k.baseX + swayX, k.baseY + swayY, k.baseZ);
      dummy.lookAt(camera.position);
      dummy.rotateZ(k.rotZ + Math.sin(t * 1.4 + k.phase) * 0.14);
      dummy.scale.setScalar(k.size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, kites.length]} frustumCulled={false}>
      <meshBasicMaterial side={THREE.DoubleSide} transparent opacity={0.92} />
    </instancedMesh>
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
  windSpeed = 8,
  shadows = true,
}: SkyEnvironmentProps) {
  const preset = SKY_PRESETS[daylightMode] ?? SKY_PRESETS.golden;

  const skyUniforms = useMemo(
    () => ({
      zenithLeft: { value: new THREE.Color(preset.zenithLeft) },
      zenithRight: { value: new THREE.Color(preset.zenithRight) },
      horizonLeft: { value: new THREE.Color(preset.horizonLeft) },
      horizonRight: { value: new THREE.Color(preset.horizonRight) },
      sunColor: { value: new THREE.Color(preset.sunColor) },
      sunDirection: {
        value: new THREE.Vector3(...preset.sunPos).normalize(),
      },
    }),
    [preset]
  );

  return (
    <group>
      <color attach="background" args={[preset.fogColor]} />
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />

      {/* Photographic horizontal + vertical hazy sunset sky dome */}
      <mesh scale={[310, 310, 310]}>
        <sphereGeometry args={[1, 32, 24]} />
        <shaderMaterial
          vertexShader={skyVertexShader}
          fragmentShader={skyFragmentShader}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* 190 iconic tiny fluttering Ahmedabad Uttarayan kites filling the sky */}
      <DistantUttarayanKites windSpeed={windSpeed} />

      {/* Soft dusk-toned natural daylight matching backlit rooftop silhouettes */}
      <ambientLight intensity={preset.ambientIntensity} color="#F2E4D6" />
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
        shadow-bias={-0.0004}
      />
    </group>
  );
}
