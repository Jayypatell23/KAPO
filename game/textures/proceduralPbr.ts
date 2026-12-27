import * as THREE from "three";

const cache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w = 256, h = 256): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext("2d")];
}

function finalize(
  canvas: HTMLCanvasElement,
  key: string,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

/** Weathered grey Indian rooftop concrete (chhat) with subtle stains, speckles, and hairline cracks */
export function getConcreteTexture(repeat = 2): THREE.CanvasTexture {
  const key = `concrete-${repeat}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    ctx.fillStyle = "#9D9C98";
    ctx.fillRect(0, 0, 256, 256);

    // Subtle rain & dust mottling
    for (let i = 0; i < 650; i++) {
      const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * 256;
      const y = (Math.sin(i * 78.233) * 0.5 + 0.5) * 256;
      const r = 3 + ((Math.cos(i * 4.1) * 0.5 + 0.5) * 14);
      const shade = i % 2 === 0 ? "rgba(70,68,62,0.08)" : "rgba(215,212,204,0.09)";
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine cement grit
    for (let i = 0; i < 1400; i++) {
      const x = (i * 37) % 256;
      const y = (i * 73) % 256;
      ctx.fillStyle = i % 3 === 0 ? "rgba(40,40,38,0.14)" : "rgba(235,232,226,0.12)";
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle slab expansion joints
    ctx.strokeStyle = "rgba(62,60,55,0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 256);
    ctx.stroke();

    // Hairline crack
    ctx.strokeStyle = "rgba(50,48,44,0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(22, 40);
    ctx.lineTo(54, 62);
    ctx.lineTo(76, 58);
    ctx.lineTo(98, 92);
    ctx.stroke();
  }
  return finalize(c, key, repeat, repeat, true);
}

/** Realistic painted Indian multi-story plaster wall with windows, subtle grime & ledges */
export function getBuildingFacadeTexture(baseHex: string, rows = 3, cols = 3): THREE.CanvasTexture {
  const key = `facade-${baseHex}-${rows}-${cols}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle vertical rain streaks & plaster aging
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "rgba(45,42,36,0.18)");
    grad.addColorStop(0.18, "rgba(0,0,0,0.0)");
    grad.addColorStop(0.86, "rgba(0,0,0,0.02)");
    grad.addColorStop(1, "rgba(45,40,32,0.22)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Fine surface speckle
    for (let i = 0; i < 900; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.06)";
      ctx.fillRect(x, y, 2, 2);
    }

    // Floor slab horizontal bands
    const rowH = 256 / rows;
    const colW = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const yBand = r * rowH;
      ctx.fillStyle = "rgba(50,48,44,0.16)";
      ctx.fillRect(0, yBand, 256, 5);

      for (let col = 0; col < cols; col++) {
        const wx = col * colW + colW * 0.24;
        const wy = yBand + rowH * 0.26;
        const ww = colW * 0.52;
        const wh = rowH * 0.46;

        // Concrete sun-shade chhajja ledge above window
        ctx.fillStyle = "rgba(65,62,56,0.34)";
        ctx.fillRect(wx - 4, wy - 6, ww + 8, 5);

        // Dark recessed window glass / shutter
        ctx.fillStyle = (r + col) % 3 === 0 ? "#24303B" : "#1B242E";
        ctx.fillRect(wx, wy, ww, wh);

        // Subtle glass reflection
        ctx.fillStyle = "rgba(180,210,235,0.14)";
        ctx.fillRect(wx + 2, wy + 2, ww * 0.4, wh - 4);

        // Iron grille crossbars
        ctx.strokeStyle = "rgba(20,24,28,0.85)";
        ctx.lineWidth = 2;
        ctx.strokeRect(wx, wy, ww, wh);
        ctx.beginPath();
        ctx.moveTo(wx + ww / 2, wy);
        ctx.lineTo(wx + ww / 2, wy + wh);
        ctx.moveTo(wx, wy + wh / 2);
        ctx.lineTo(wx + ww, wy + wh / 2);
        ctx.stroke();

        // Warm lit window occasionally
        if ((r * 3 + col) % 5 === 2) {
          ctx.fillStyle = "rgba(255,214,140,0.22)";
          ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
        }
      }
    }
  }
  return finalize(c, key, 1, 1, true);
}

/** Crinkled translucent paper (kagaj) bump map for authentic kite surface */
export function getPaperCrinkleBumpTexture(): THREE.CanvasTexture {
  const key = "paper-crinkle-bump";
  const hit = cache.get(key);
  if (hit) return hit;

  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const x = (Math.sin(i * 19.3) * 0.5 + 0.5) * 256;
      const y = (Math.cos(i * 31.7) * 0.5 + 0.5) * 256;
      const r = 6 + ((i * 11) % 20);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const bright = i % 2 === 0;
      g.addColorStop(0, bright ? "rgba(220,220,220,0.18)" : "rgba(50,50,50,0.18)");
      g.addColorStop(1, "rgba(128,128,128,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine diagonal kite-paper tension creases
    ctx.strokeStyle = "rgba(200,200,200,0.16)";
    ctx.lineWidth = 1.5;
    for (let j = 0; j < 8; j++) {
      ctx.beginPath();
      ctx.moveTo(128, 128);
      const a = (j / 8) * Math.PI * 2;
      ctx.lineTo(128 + Math.cos(a) * 140, 128 + Math.sin(a) * 140);
      ctx.stroke();
    }
  }
  return finalize(c, key, 1, 1, false);
}

/** Glossy black wound manjha spool texture with subtle diagonal sheen lines */
export function getManjhaSpoolTexture(): THREE.CanvasTexture {
  const key = "manjha-spool";
  const hit = cache.get(key);
  if (hit) return hit;

  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    ctx.fillStyle = "#121316";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      const sheen = ((Math.sin(y * 0.19) * 0.5 + 0.5) * 42) | 0;
      ctx.strokeStyle =
        y % 21 === 0
          ? "rgba(225,228,232,0.58)"
          : `rgb(${18 + sheen},${19 + sheen},${22 + sheen})`;
      ctx.lineWidth = y % 21 === 0 ? 1.5 : 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + ((y % 9) - 4));
      ctx.stroke();
    }
  }
  return finalize(c, key, 1, 1, true);
}

/** Black ribbed plastic Sintex rooftop water tank texture */
export function getWaterTankTexture(): THREE.CanvasTexture {
  const key = "sintex-tank";
  const hit = cache.get(key);
  if (hit) return hit;

  const [c, ctx] = makeCanvas(128, 128);
  if (ctx) {
    ctx.fillStyle = "#14181E";
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 8; y < 120; y += 10) {
      ctx.fillStyle = "#262D36";
      ctx.fillRect(0, y, 128, 3);
      ctx.fillStyle = "#0C0F13";
      ctx.fillRect(0, y + 3, 128, 2);
    }
  }
  return finalize(c, key, 1, 1, true);
}
