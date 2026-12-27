import * as THREE from "three";
import type { KiteColors, KitePatternId } from "@/types/game";

const textureCache = new Map<string, THREE.CanvasTexture>();

/**
 * Generates crisp procedural canvas textures replicating authentic
 * hand-pasted Ahmedabad kite paper (kagaj) patterns with zero external downloads.
 */
export function getPatangTexture(
  pattern: KitePatternId,
  colors: KiteColors
): THREE.CanvasTexture {
  const key = `${pattern}|${colors.primary}|${colors.secondary}|${colors.accent}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Base translucent-looking bright paper color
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
      ctx.arc(size * 0.5, size * 0.42, 22, 0, Math.PI * 2);
      ctx.fill();
    } else if (pattern === "stripe") {
      ctx.fillStyle = colors.secondary;
      ctx.fillRect(0, size * 0.3, size, size * 0.22);
      ctx.fillStyle = colors.accent;
      ctx.fillRect(0, size * 0.52, size, size * 0.12);
      ctx.fillStyle = colors.secondary;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.08);
      ctx.lineTo(size * 0.72, size * 0.3);
      ctx.lineTo(size * 0.28, size * 0.3);
      ctx.closePath();
      ctx.fill();
    } else if (pattern === "sunburst") {
      ctx.translate(size * 0.5, size * 0.44);
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.fillStyle = i % 2 === 0 ? colors.secondary : colors.accent;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-16, -size);
        ctx.lineTo(16, -size);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = colors.primary;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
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
      ctx.lineWidth = 14;
      ctx.strokeRect(18, 18, size - 36, size - 36);
    } else if (pattern === "mandala") {
      ctx.translate(size * 0.5, size * 0.45);
      ctx.fillStyle = colors.secondary;
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = colors.accent;
        ctx.beginPath();
        ctx.ellipse(0, -48, 14, 28, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = colors.primary;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = colors.secondary;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    // Subtle crisp paper crease along bamboo spine
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, 0);
    ctx.lineTo(size * 0.5, size);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

/**
 * Shared diamond sail BufferGeometry with slight aerodynamic belly camber.
 */
let sharedSailGeom: THREE.BufferGeometry | null = null;
export function getPatangSailGeometry(): THREE.BufferGeometry {
  if (sharedSailGeom) return sharedSailGeom;

  const geom = new THREE.BufferGeometry();
  // Vertices: Top, Right, Bottom, Left, Center (raised forward for wind billow)
  const vertices = new Float32Array([
    0, 1.25, 0.0, // 0 top
    1.15, 0.12, -0.14, // 1 right
    0, -1.25, -0.05, // 2 bottom
    -1.15, 0.12, -0.14, // 3 left
    0, 0.12, 0.14, // 4 center camber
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
    new THREE.Vector3(-1.14, 0.12, -0.14),
    new THREE.Vector3(0, 0.48, 0.16),
    new THREE.Vector3(1.14, 0.12, -0.14)
  );
  sharedFrameGeom = new THREE.TubeGeometry(curve, 12, 0.025, 5, false);
  return sharedFrameGeom;
}
