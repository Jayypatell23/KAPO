import * as THREE from "three";
import type { KiteColors, KitePatternId } from "@/types/game";

const textureCache = new Map<string, THREE.CanvasTexture>();

/**
 * Generates realistic hand-pasted Indian patang paper (kagaj) textures:
 * - Subtle translucent tissue grain & diagonal paste-overlap seams
 * - Authentic multi-panel MATKA / Adadiya patch geometry with small tape reinforcements
 */
export function getPatangTexture(
  pattern: KitePatternId,
  colors: KiteColors
): THREE.CanvasTexture {
  const key = `${pattern}|${colors.primary}|${colors.secondary}|${colors.accent}|v2`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = colors.primary;
    ctx.fillRect(0, 0, size, size);

    if (pattern === "diamond") {
      ctx.fillStyle = colors.secondary;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.14);
      ctx.lineTo(size * 0.86, size * 0.5);
      ctx.lineTo(size * 0.5, size * 0.86);
      ctx.lineTo(size * 0.14, size * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 10;
      ctx.stroke();

      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(size * 0.5, size * 0.42, 34, 0, Math.PI * 2);
      ctx.fill();
    } else if (pattern === "stripe") {
      // Authentic MATKA / Adadiya multi-panel style inspired by real fighter kites
      ctx.fillStyle = colors.primary;
      ctx.fillRect(0, 0, size, size);

      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, 0);
      ctx.lineTo(size, size * 0.5);
      ctx.lineTo(size * 0.56, size * 0.5);
      ctx.lineTo(size * 0.5, size * 0.28);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = colors.secondary;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.3);
      ctx.lineTo(size * 0.5, 0);
      ctx.lineTo(size * 0.5, size * 0.32);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(0, size * 0.49, size, 6);
    } else if (pattern === "sunburst") {
      ctx.translate(size * 0.5, size * 0.44);
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.fillStyle = i % 2 === 0 ? colors.secondary : colors.accent;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-28, -size);
        ctx.lineTo(28, -size);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = colors.primary;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else if (pattern === "checker") {
      const cell = size / 4;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if ((r + c) % 2 === 0) {
            ctx.fillStyle = colors.secondary;
            ctx.fillRect(c * cell, r * cell, cell, cell);
          }
        }
      }
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 22;
      ctx.strokeRect(36, 36, size - 72, size - 72);
    } else if (pattern === "mandala") {
      ctx.translate(size * 0.5, size * 0.45);
      ctx.fillStyle = colors.secondary;
      ctx.beginPath();
      ctx.arc(0, 0, 148, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = colors.accent;
        ctx.beginPath();
        ctx.ellipse(0, -96, 26, 56, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = colors.primary;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = colors.secondary;
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    // Fine tissue-paper fiber & crinkle grain
    for (let i = 0; i < 900; i++) {
      const x = (Math.sin(i * 12.98) * 0.5 + 0.5) * size;
      const y = (Math.cos(i * 78.23) * 0.5 + 0.5) * size;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.045)";
      ctx.fillRect(x, y, 4, 2);
    }

    // Diagonal paste-overlap seams
    ctx.strokeStyle = "rgba(0,0,0,0.16)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, 0);
    ctx.lineTo(size * 0.5, size);
    ctx.moveTo(0, size * 0.46);
    ctx.quadraticCurveTo(size * 0.5, size * 0.24, size, size * 0.46);
    ctx.stroke();

    // Small diamond reinforcement paper patches along the bow & edges
    const patches = [
      [size * 0.19, size * 0.46],
      [size * 0.81, size * 0.46],
      [size * 0.5, size * 0.08],
      [size * 0.5, size * 0.9],
      [size * 0.5, size * 0.36],
    ];
    ctx.fillStyle = "rgba(20,20,22,0.22)";
    patches.forEach(([px, py]) => {
      ctx.beginPath();
      ctx.moveTo(px, py - 10);
      ctx.lineTo(px + 9, py);
      ctx.lineTo(px, py + 10);
      ctx.lineTo(px - 9, py);
      ctx.closePath();
      ctx.fill();
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

let sharedSailGeom: THREE.BufferGeometry | null = null;
export function getPatangSailGeometry(): THREE.BufferGeometry {
  if (sharedSailGeom) return sharedSailGeom;

  const geom = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    0, 1.26, 0.0,
    1.16, 0.14, -0.15,
    0, -1.26, -0.05,
    -1.16, 0.14, -0.15,
    0, 0.15, 0.16,
  ]);

  const uvs = new Float32Array([
    0.5, 1.0,
    1.0, 0.54,
    0.5, 0.0,
    0.0, 0.54,
    0.5, 0.54,
  ]);

  const indices = [
    4, 0, 1,
    4, 1, 2,
    4, 2, 3,
    4, 3, 0,
  ];

  geom.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  sharedSailGeom = geom;
  return geom;
}

let sharedFrameGeom: THREE.BufferGeometry | null = null;
export function getPatangCrossBowGeometry(): THREE.BufferGeometry {
  if (sharedFrameGeom) return sharedFrameGeom;
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-1.15, 0.14, -0.15),
    new THREE.Vector3(0, 0.52, 0.18),
    new THREE.Vector3(1.15, 0.14, -0.15)
  );
  sharedFrameGeom = new THREE.TubeGeometry(curve, 16, 0.022, 6, false);
  return sharedFrameGeom;
}
