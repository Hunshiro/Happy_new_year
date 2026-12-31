import * as THREE from 'three';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface BuildingTexturePair {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

export interface ProceduralTexturePack {
  residential: BuildingTexturePair[];
  skyscraper: BuildingTexturePair[];
  plazaCobble: THREE.CanvasTexture;
  clockFace: THREE.CanvasTexture;
  moonMap: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  cafeAwning: THREE.CanvasTexture;
  bakeryAwning: THREE.CanvasTexture;
  bakerySign: THREE.CanvasTexture;
  parkGrass: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createResidentialPair(
  seed: number,
  wallHex: string,
  trimHex: string,
  anisotropy: number,
): BuildingTexturePair {
  const w = 256;
  const h = 256;
  const rng = mulberry32(seed);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = w;
  emissiveCanvas.height = h;
  const ectx = emissiveCanvas.getContext('2d')!;

  // Base wall gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, wallHex);
  grad.addColorStop(1, '#181a30');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle masonry bands
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  for (let y = 0; y < h; y += 16) {
    ctx.fillRect(0, y, w, 1);
  }

  // Horizontal cornices
  ctx.fillStyle = trimHex;
  for (let row = 0; row < 4; row++) {
    ctx.fillRect(0, row * 64 + 58, w, 5);
  }

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  const warmPalettes = ['#ffda85', '#ffc663', '#ffe8b8', '#f9a8c9', '#9be7ff'];
  const cols = 4;
  const rows = 4;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + 16;
      const wy = r * cellH + 14;
      const ww = cellW - 32;
      const wh = cellH - 26;

      // Window sill & frame
      ctx.fillStyle = trimHex;
      ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      ctx.fillRect(wx - 5, wy + wh + 2, ww + 10, 4);

      const lit = rng() > 0.28;
      if (lit) {
        const winColor =
          rng() > 0.14 ? warmPalettes[Math.floor(rng() * 3)] : warmPalettes[3 + Math.floor(rng() * 2)];
        ctx.fillStyle = winColor;
        ctx.fillRect(wx, wy, ww, wh);

        // Soft interior curtain gradient
        const wg = ectx.createLinearGradient(wx, wy, wx, wy + wh);
        wg.addColorStop(0, winColor);
        wg.addColorStop(1, '#d98a36');
        ectx.fillStyle = wg;
        ectx.fillRect(wx, wy, ww, wh);

        // Mullions
        ctx.fillStyle = '#241c24';
        ctx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
        ctx.fillRect(wx, wy + wh / 2 - 1.5, ww, 3);
        ectx.fillStyle = '#18100a';
        ectx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
        ectx.fillRect(wx, wy + wh / 2 - 1.5, ww, 3);
      } else {
        ctx.fillStyle = '#0e162e';
        ctx.fillRect(wx, wy, ww, wh);
        // Subtle blue moonlight reflection
        ctx.fillStyle = 'rgba(110, 175, 255, 0.16)';
        ctx.fillRect(wx + 2, wy + 2, ww * 0.45, wh - 4);
      }
    }
  }

  return {
    map: finalizeTexture(colorCanvas, true, anisotropy),
    emissiveMap: finalizeTexture(emissiveCanvas, true, anisotropy),
  };
}

function createSkyscraperPair(
  seed: number,
  glassHex: string,
  accentA: string,
  accentB: string,
  anisotropy: number,
): BuildingTexturePair {
  const w = 256;
  const h = 512;
  const rng = mulberry32(seed);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = w;
  emissiveCanvas.height = h;
  const ectx = emissiveCanvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, glassHex);
  grad.addColorStop(1, '#090e22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 20;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    const floorBandLit = rng() > 0.35;
    for (let c = 0; c < cols; c++) {
      const x = c * cellW + 4;
      const y = r * cellH + 5;
      const ww = cellW - 8;
      const hh = cellH - 10;

      const litProb = floorBandLit ? 0.58 : 0.22;
      if (rng() < litProb) {
        const pick = rng();
        const col = pick < 0.55 ? accentA : pick < 0.85 ? accentB : '#fff2c2';
        ctx.fillStyle = col;
        ctx.fillRect(x, y, ww, hh);
        ectx.fillStyle = col;
        ectx.fillRect(x, y, ww, hh);
      } else {
        ctx.fillStyle = 'rgba(72, 118, 198, 0.14)';
        ctx.fillRect(x, y, ww, hh);
      }
    }

    // Subtle metallic floor mullion line
    ctx.fillStyle = 'rgba(6, 9, 24, 0.65)';
    ctx.fillRect(0, r * cellH, w, 2);
  }

  // Vertical glass sheen ribs
  for (let c = 0; c < cols; c++) {
    ctx.fillStyle = 'rgba(130, 195, 255, 0.08)';
    ctx.fillRect(c * cellW, 0, 2, h);
  }

  return {
    map: finalizeTexture(colorCanvas, true, anisotropy),
    emissiveMap: finalizeTexture(emissiveCanvas, true, anisotropy),
  };
}

function createPlazaCobble(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#252945';
  ctx.fillRect(0, 0, size, size);

  // Radial paving rings
  const rings = 14;
  for (let r = rings; r >= 1; r--) {
    const rad = (r / rings) * (size * 0.49);
    const isGoldRing = r === 13 || r === 9 || r === 5;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fillStyle = isGoldRing
      ? '#4b4048'
      : r % 2 === 0
      ? '#2d3254'
      : '#232846';
    ctx.fill();
    ctx.lineWidth = isGoldRing ? 4 : 2;
    ctx.strokeStyle = isGoldRing ? '#d4a656' : 'rgba(12, 16, 36, 0.65)';
    ctx.stroke();

    // Radial stone joints
    const spokes = Math.max(8, r * 4);
    ctx.strokeStyle = 'rgba(10, 14, 30, 0.45)';
    ctx.lineWidth = 1.5;
    for (let s = 0; s < spokes; s++) {
      const a = (s / spokes) * Math.PI * 2;
      const inner = ((r - 1) / rings) * (size * 0.49);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      ctx.stroke();
    }
  }

  // Eight-point golden compass star inlay at center
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#e7bb67';
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -110);
    ctx.lineTo(14, -22);
    ctx.lineTo(0, 0);
    ctx.lineTo(-14, -22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  return finalizeTexture(canvas, true, anisotropy);
}

function createClockFace(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Warm parchment illuminated dial
  const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 240);
  grad.addColorStop(0, '#fff9e6');
  grad.addColorStop(0.68, '#ffe9b0');
  grad.addColorStop(1, '#d8a556');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  // Outer brass rings
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#3b2c1a';
  ctx.beginPath();
  ctx.arc(cx, cy, 238, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.strokeStyle = '#5c411d';
  ctx.beginPath();
  ctx.arc(cx, cy, 198, 0, Math.PI * 2);
  ctx.stroke();

  // Minute ticks
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const r0 = isHour ? 202 : 216;
    const r1 = 228;
    ctx.strokeStyle = '#241a10';
    ctx.lineWidth = isHour ? 6 : 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.stroke();
  }

  // Roman numerals
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#1f160d';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * 164;
    const y = cy + Math.sin(angle) * 164;
    ctx.fillText(numerals[i], x, y);
  }

  // Filigree inner ring
  ctx.strokeStyle = 'rgba(138, 92, 24, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.stroke();

  // Center jewel cap
  ctx.fillStyle = '#2c2115';
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(canvas, true, anisotropy);
}

function createMoonMap(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const rng = mulberry32(2027);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#f4f0ff');
  grad.addColorStop(0.5, '#fff8e2');
  grad.addColorStop(1, '#dce7ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft lunar maria
  for (let i = 0; i < 24; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 18 + rng() * 52;
    const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, 'rgba(135, 148, 188, 0.22)');
    rg.addColorStop(1, 'rgba(135, 148, 188, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny craters
  for (let i = 0; i < 38; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 3 + rng() * 14;
    ctx.strokeStyle = 'rgba(165, 175, 210, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  return finalizeTexture(canvas, true, anisotropy);
}

function createGlowSprite(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.22, 'rgba(255, 248, 224, 0.8)');
  grad.addColorStop(0.55, 'rgba(255, 220, 140, 0.22)');
  grad.addColorStop(1, 'rgba(255, 210, 120, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCafeAwning(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const stripes = 8;
  const sw = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f08ca8' : '#fff2dc';
    ctx.fillRect(i * sw, 0, sw, size);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, size - 24, size, 24);
  return finalizeTexture(canvas, true, anisotropy);
}

function createBakeryAwning(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const stripes = 10;
  const sw = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ffcf6e' : '#f79ab8';
    ctx.fillRect(i * sw, 0, sw, size);
  }
  // Scalloped cream bottom border
  ctx.fillStyle = '#fff5e4';
  for (let i = 0; i < stripes; i++) {
    ctx.beginPath();
    ctx.arc(i * sw + sw / 2, size - 14, sw * 0.52, 0, Math.PI, true);
    ctx.fill();
  }
  return finalizeTexture(canvas, true, anisotropy);
}

function createBakerySign(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#5a2843');
  grad.addColorStop(0.5, '#763150');
  grad.addColorStop(1, '#54243e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Brass inner border
  ctx.strokeStyle = '#ffd985';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Tiny decorative dots
  ctx.fillStyle = '#ffe6a3';
  ctx.beginPath();
  ctx.arc(28, h / 2, 5, 0, Math.PI * 2);
  ctx.arc(w - 28, h / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff4d8';
  ctx.font = 'bold 40px Georgia, "Fraunces", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 209, 102, 0.75)';
  ctx.shadowBlur = 12;
  ctx.fillText("VAISHNAVEE'S", w / 2, 49);

  ctx.fillStyle = '#ffd67d';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.shadowBlur = 6;
  ctx.fillText('BAKERY', w / 2, 92);

  return finalizeTexture(canvas, true, anisotropy);
}

function createParkGrass(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const rng = mulberry32(884);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#183a38';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(54, 124, 102, 0.22)' : 'rgba(18, 48, 52, 0.28)';
    ctx.fillRect(x, y, 4 + rng() * 6, 4 + rng() * 6);
  }
  return finalizeTexture(canvas, true, anisotropy, 2, 2);
}

export function createProceduralTexturePack(
  maxAnisotropy: number,
): ProceduralTexturePack {
  const residential = [
    createResidentialPair(101, '#2a2e52', '#8f7d6a', maxAnisotropy),
    createResidentialPair(202, '#3a2b4f', '#9c8374', maxAnisotropy),
    createResidentialPair(303, '#263858', '#7d8fa8', maxAnisotropy),
    createResidentialPair(404, '#44304c', '#b38a7c', maxAnisotropy),
  ];

  const skyscraper = [
    createSkyscraperPair(505, '#13264d', '#58e0f5', '#ffd166', maxAnisotropy),
    createSkyscraperPair(606, '#1f1c4d', '#f59bb8', '#ffd166', maxAnisotropy),
    createSkyscraperPair(707, '#102944', '#66b3ff', '#ffe299', maxAnisotropy),
  ];

  const plazaCobble = createPlazaCobble(maxAnisotropy);
  const clockFace = createClockFace(maxAnisotropy);
  const moonMap = createMoonMap(maxAnisotropy);
  const glowSprite = createGlowSprite();
  const cafeAwning = createCafeAwning(maxAnisotropy);
  const bakeryAwning = createBakeryAwning(maxAnisotropy);
  const bakerySign = createBakerySign(maxAnisotropy);
  const parkGrass = createParkGrass(maxAnisotropy);

  return {
    residential,
    skyscraper,
    plazaCobble,
    clockFace,
    moonMap,
    glowSprite,
    cafeAwning,
    bakeryAwning,
    bakerySign,
    parkGrass,
    dispose: () => {
      residential.forEach((pair) => {
        pair.map.dispose();
        pair.emissiveMap.dispose();
      });
      skyscraper.forEach((pair) => {
        pair.map.dispose();
        pair.emissiveMap.dispose();
      });
      plazaCobble.dispose();
      clockFace.dispose();
      moonMap.dispose();
      glowSprite.dispose();
      cafeAwning.dispose();
      bakeryAwning.dispose();
      bakerySign.dispose();
      parkGrass.dispose();
    },
  };
}
