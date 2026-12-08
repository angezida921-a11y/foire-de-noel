import * as THREE from 'three';
import { ACTIVE_PARK_THEME } from '../../themes/activeTheme';
import type { ParkTheme } from '../../themes/parkTheme.types';

export interface CartoonTextures {
  snowAlbedo: THREE.CanvasTexture;
  snowBump: THREE.CanvasTexture;
  cobbleAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  toonGradient: THREE.DataTexture;
  woodPlank: THREE.CanvasTexture;
  lightGlow: THREE.CanvasTexture;
  smokeParticle: THREE.CanvasTexture;
  festiveGarland: THREE.CanvasTexture;
  cartoonSlash: THREE.CanvasTexture;
  cartoonBurst: THREE.CanvasTexture;
  cartoonShockwave: THREE.CanvasTexture;
  getAwningTexture: (accentHex: string) => THREE.CanvasTexture;
  getRoofTexture: (accentHex: string) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createCartoonTextures(
  maxAnisotropy: number,
  theme: ParkTheme = ACTIVE_PARK_THEME,
): CartoonTextures {
  const disposables: THREE.Texture[] = [];
  const awningCache = new Map<string, THREE.CanvasTexture>();
  const roofCache = new Map<string, THREE.CanvasTexture>();
  const inkCss = theme.inkOutlineCss;

  // 1. Stylized Cartoon Ground Albedo (SRGB) driven by active theme (snow drifts or flower meadow)
  const snowCanvas = document.createElement('canvas');
  snowCanvas.width = 256;
  snowCanvas.height = 256;
  const sCtx = snowCanvas.getContext('2d')!;
  sCtx.fillStyle = theme.ground.terrainAlbedoBase;
  sCtx.fillRect(0, 0, 256, 256);

  sCtx.fillStyle = theme.ground.terrainDriftColor;
  for (let i = 0; i < 22; i++) {
    const rx = ((i * 79) % 240) + 8;
    const ry = ((i * 137) % 240) + 8;
    sCtx.beginPath();
    sCtx.ellipse(rx, ry, 34, 14, 0.22, 0, Math.PI * 2);
    sCtx.fill();
  }

  sCtx.fillStyle = theme.ground.terrainFleckColor;
  for (let i = 0; i < 36; i++) {
    const rx = ((i * 97 + 19) % 246) + 5;
    const ry = ((i * 53 + 11) % 246) + 5;
    const r = i % 3 === 0 ? 3.5 : 2;
    sCtx.beginPath();
    sCtx.arc(rx, ry, r, 0, Math.PI * 2);
    sCtx.fill();
  }

  sCtx.fillStyle = theme.ground.terrainSparkleColor;
  for (let i = 0; i < 14; i++) {
    const gx = ((i * 163 + 31) % 244) + 6;
    const gy = ((i * 89 + 17) % 244) + 6;
    sCtx.beginPath();
    sCtx.arc(gx, gy, 2.5, 0, Math.PI * 2);
    sCtx.fill();
  }

  const snowAlbedo = new THREE.CanvasTexture(snowCanvas);
  snowAlbedo.colorSpace = THREE.SRGBColorSpace;
  snowAlbedo.wrapS = THREE.RepeatWrapping;
  snowAlbedo.wrapT = THREE.RepeatWrapping;
  snowAlbedo.repeat.set(22, 16);
  snowAlbedo.anisotropy = maxAnisotropy;
  disposables.push(snowAlbedo);

  // 2. Ground Micro-Relief Bump Map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 128;
  bumpCanvas.height = 128;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) {
    bCtx.fillStyle = i % 2 === 0 ? '#9a9a9a' : '#686868';
    bCtx.beginPath();
    bCtx.ellipse((i * 41) % 128, (i * 67) % 128, 12, 6, 0.3, 0, Math.PI * 2);
    bCtx.fill();
  }
  const snowBump = new THREE.CanvasTexture(bumpCanvas);
  snowBump.wrapS = THREE.RepeatWrapping;
  snowBump.wrapT = THREE.RepeatWrapping;
  snowBump.repeat.set(22, 16);
  disposables.push(snowBump);

  // 3. Stylized Chunky Cobblestone Road Albedo (SRGB)
  const cobCanvas = document.createElement('canvas');
  cobCanvas.width = 256;
  cobCanvas.height = 256;
  const cCtx = cobCanvas.getContext('2d')!;
  cCtx.fillStyle = theme.ground.cobbleBaseColor;
  cCtx.fillRect(0, 0, 256, 256);
  const stonePalette = theme.ground.cobbleStonePalette;
  const rows = 4;
  const cols = 4;
  const cellW = 256 / cols;
  const cellH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cellW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const sx = c * cellW + offset + 4;
      const sy = r * cellH + 4;
      const sw = cellW - 8;
      const sh = cellH - 8;

      cCtx.fillStyle = stonePalette[(r * 3 + c + 8) % stonePalette.length];
      cCtx.beginPath();
      cCtx.roundRect(sx, sy, sw, sh, 10);
      cCtx.fill();

      cCtx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      cCtx.beginPath();
      cCtx.roundRect(sx + 2, sy + 2, sw - 4, (sh - 4) * 0.42, [8, 8, 4, 4]);
      cCtx.fill();

      cCtx.strokeStyle = theme.ground.cobbleInkColor;
      cCtx.lineWidth = 3.2;
      cCtx.stroke();
    }
  }
  const cobbleAlbedo = new THREE.CanvasTexture(cobCanvas);
  cobbleAlbedo.colorSpace = THREE.SRGBColorSpace;
  cobbleAlbedo.wrapS = THREE.RepeatWrapping;
  cobbleAlbedo.wrapT = THREE.RepeatWrapping;
  cobbleAlbedo.anisotropy = maxAnisotropy;
  disposables.push(cobbleAlbedo);

  // 4. Stylized Timber Wood Planks (SRGB) with crisp comic ink seams
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 128;
  woodCanvas.height = 128;
  const wCtx = woodCanvas.getContext('2d')!;
  wCtx.fillStyle = theme.architecture.woodBaseColor;
  wCtx.fillRect(0, 0, 128, 128);
  const plankH = 32;
  const plankTones = theme.architecture.woodPlankPalette;
  for (let i = 0; i < 4; i++) {
    wCtx.fillStyle = plankTones[i];
    wCtx.fillRect(0, i * plankH + 2, 128, plankH - 5);
    wCtx.fillStyle = theme.architecture.woodSeamColor;
    wCtx.fillRect(0, (i + 1) * plankH - 3, 128, 3.5);
    wCtx.strokeStyle = 'rgba(255, 244, 214, 0.24)';
    wCtx.lineWidth = 2;
    wCtx.beginPath();
    wCtx.moveTo(4, i * plankH + 8);
    wCtx.lineTo(124, i * plankH + 9);
    wCtx.stroke();
  }
  const woodPlank = new THREE.CanvasTexture(woodCanvas);
  woodPlank.colorSpace = THREE.SRGBColorSpace;
  woodPlank.wrapS = THREE.RepeatWrapping;
  woodPlank.wrapT = THREE.RepeatWrapping;
  woodPlank.anisotropy = maxAnisotropy;
  disposables.push(woodPlank);

  // 5. Radial Contact Shadow Disc
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.72)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.34)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  disposables.push(contactShadow);

  // 6. Crisp 4-Band Brawl Stars / Subway Surfers Toon Gradient Map
  const toonBands = new Uint8Array([92, 155, 215, 255]);
  const toonGradient = new THREE.DataTexture(toonBands, 4, 1, THREE.RedFormat);
  toonGradient.minFilter = THREE.NearestFilter;
  toonGradient.magFilter = THREE.NearestFilter;
  toonGradient.needsUpdate = true;
  disposables.push(toonGradient);

  // 7. Soft Radial Light Glow (for lanterns and mission beacons)
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gCtx = glowCanvas.getContext('2d')!;
  const glowGrad = gCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  glowGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  glowGrad.addColorStop(0.35, 'rgba(251, 191, 36, 0.65)');
  glowGrad.addColorStop(0.7, 'rgba(245, 158, 11, 0.22)');
  glowGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  gCtx.fillStyle = glowGrad;
  gCtx.fillRect(0, 0, 128, 128);
  const lightGlow = new THREE.CanvasTexture(glowCanvas);
  lightGlow.colorSpace = THREE.SRGBColorSpace;
  disposables.push(lightGlow);

  // 8. Cartoon Running Dust Puff Texture
  const smokeCanvas = document.createElement('canvas');
  smokeCanvas.width = 64;
  smokeCanvas.height = 64;
  const smCtx = smokeCanvas.getContext('2d')!;
  const smGrad = smCtx.createRadialGradient(32, 32, 4, 32, 32, 28);
  smGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  smGrad.addColorStop(0.65, theme.weather.dustTintCss);
  smGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
  smCtx.fillStyle = smGrad;
  smCtx.beginPath();
  smCtx.arc(32, 32, 28, 0, Math.PI * 2);
  smCtx.fill();
  const smokeParticle = new THREE.CanvasTexture(smokeCanvas);
  smokeParticle.colorSpace = THREE.SRGBColorSpace;
  disposables.push(smokeParticle);

  // 9. Festive Garland Texture (lights or blossoms driven by theme)
  const garlCanvas = document.createElement('canvas');
  garlCanvas.width = 128;
  garlCanvas.height = 32;
  const glCtx = garlCanvas.getContext('2d')!;
  glCtx.strokeStyle = '#1e3a1e';
  glCtx.lineWidth = 2.5;
  glCtx.beginPath();
  glCtx.moveTo(0, 10);
  glCtx.bezierCurveTo(32, 22, 96, 22, 128, 10);
  glCtx.stroke();
  const bulbColors = theme.architecture.garlandBulbColors;
  const bulbCount = 6;
  for (let i = 0; i < bulbCount; i++) {
    const bx = (i + 0.5) * (128 / bulbCount);
    const by = 16 + Math.sin((i / bulbCount) * Math.PI) * 4;
    glCtx.fillStyle = bulbColors[i % bulbColors.length];
    glCtx.beginPath();
    glCtx.arc(bx, by, 4.5, 0, Math.PI * 2);
    glCtx.fill();
    glCtx.fillStyle = '#ffffff';
    glCtx.beginPath();
    glCtx.arc(bx - 1.2, by - 1.2, 1.5, 0, Math.PI * 2);
    glCtx.fill();
  }
  const festiveGarland = new THREE.CanvasTexture(garlCanvas);
  festiveGarland.colorSpace = THREE.SRGBColorSpace;
  festiveGarland.wrapS = THREE.RepeatWrapping;
  festiveGarland.wrapT = THREE.ClampToEdgeWrapping;
  disposables.push(festiveGarland);

  const getAwningTexture = (accentHex: string): THREE.CanvasTexture => {
    const existing = awningCache.get(accentHex);
    if (existing) return existing;
    const awCanvas = document.createElement('canvas');
    awCanvas.width = 128;
    awCanvas.height = 64;
    const aCtx = awCanvas.getContext('2d')!;
    const stripes = 6;
    const w = 128 / stripes;
    for (let i = 0; i < stripes; i++) {
      aCtx.fillStyle = i % 2 === 0 ? accentHex : '#fffdf7';
      aCtx.fillRect(i * w, 0, w + 1, 64);
      aCtx.fillStyle = inkCss;
      aCtx.fillRect(i * w, 0, 2.5, 64);
    }
    const tex = new THREE.CanvasTexture(awCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = maxAnisotropy;
    awningCache.set(accentHex, tex);
    disposables.push(tex);
    return tex;
  };

  const getRoofTexture = (accentHex: string): THREE.CanvasTexture => {
    const existing = roofCache.get(accentHex);
    if (existing) return existing;
    const rfCanvas = document.createElement('canvas');
    rfCanvas.width = 128;
    rfCanvas.height = 128;
    const rfCtx = rfCanvas.getContext('2d')!;
    rfCtx.fillStyle = accentHex;
    rfCtx.fillRect(0, 0, 128, 128);

    const shingleRows = 4;
    const shingleCols = 4;
    const sw = 128 / shingleCols;
    const sh = 128 / shingleRows;
    for (let r = 0; r < shingleRows; r++) {
      const offsetX = r % 2 === 0 ? 0 : sw * 0.5;
      for (let c = -1; c <= shingleCols; c++) {
        const x = c * sw + offsetX;
        const y = r * sh;
        rfCtx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        rfCtx.beginPath();
        rfCtx.arc(x + sw * 0.5, y + sh * 0.85, sw * 0.44, 0, Math.PI);
        rfCtx.fill();

        rfCtx.strokeStyle = inkCss;
        rfCtx.lineWidth = 3;
        rfCtx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(rfCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.anisotropy = maxAnisotropy;
    roofCache.set(accentHex, tex);
    disposables.push(tex);
    return tex;
  };

  // 10. Comic-Style Crescent Slash
  const slCanvas = document.createElement('canvas');
  slCanvas.width = 256;
  slCanvas.height = 256;
  const slCtx = slCanvas.getContext('2d')!;
  slCtx.clearRect(0, 0, 256, 256);
  slCtx.beginPath();
  slCtx.arc(128, 128, 108, -Math.PI * 0.42, Math.PI * 0.42);
  slCtx.arc(92, 128, 86, Math.PI * 0.36, -Math.PI * 0.36, true);
  slCtx.closePath();
  slCtx.fillStyle = '#ffffff';
  slCtx.fill();
  slCtx.lineWidth = 10;
  slCtx.lineJoin = 'round';
  slCtx.strokeStyle = inkCss;
  slCtx.stroke();
  slCtx.beginPath();
  slCtx.arc(122, 128, 96, -Math.PI * 0.32, Math.PI * 0.32);
  slCtx.strokeStyle = '#fef08a';
  slCtx.lineWidth = 10;
  slCtx.lineCap = 'round';
  slCtx.stroke();
  const cartoonSlash = new THREE.CanvasTexture(slCanvas);
  cartoonSlash.colorSpace = THREE.SRGBColorSpace;
  disposables.push(cartoonSlash);

  // 11. Comic-Book Starburst Impact ("BAM!")
  const buCanvas = document.createElement('canvas');
  buCanvas.width = 192;
  buCanvas.height = 192;
  const buCtx = buCanvas.getContext('2d')!;
  const drawSpikeStar = (
    spikes: number,
    outerR: number,
    innerR: number,
    fill: string,
    stroke?: string,
    lineW = 8,
  ) => {
    buCtx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const px = 96 + Math.cos(a) * r;
      const py = 96 + Math.sin(a) * r;
      if (i === 0) buCtx.moveTo(px, py);
      else buCtx.lineTo(px, py);
    }
    buCtx.closePath();
    buCtx.fillStyle = fill;
    buCtx.fill();
    if (stroke) {
      buCtx.lineWidth = lineW;
      buCtx.lineJoin = 'round';
      buCtx.strokeStyle = stroke;
      buCtx.stroke();
    }
  };
  drawSpikeStar(9, 86, 44, '#fde047', inkCss, 10);
  drawSpikeStar(9, 58, 28, '#ffffff');
  const cartoonBurst = new THREE.CanvasTexture(buCanvas);
  cartoonBurst.colorSpace = THREE.SRGBColorSpace;
  disposables.push(cartoonBurst);

  // 12. Crisp Brawl Stars Ground Shockwave Ring
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const swCtx = swCanvas.getContext('2d')!;
  swCtx.clearRect(0, 0, 256, 256);
  swCtx.beginPath();
  swCtx.arc(128, 128, 108, 0, Math.PI * 2);
  swCtx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  swCtx.fill();
  swCtx.beginPath();
  swCtx.arc(128, 128, 110, 0, Math.PI * 2);
  swCtx.strokeStyle = inkCss;
  swCtx.lineWidth = 22;
  swCtx.stroke();
  swCtx.beginPath();
  swCtx.arc(128, 128, 110, 0, Math.PI * 2);
  swCtx.strokeStyle = '#ffffff';
  swCtx.lineWidth = 12;
  swCtx.stroke();
  swCtx.save();
  swCtx.setLineDash([18, 16]);
  swCtx.beginPath();
  swCtx.arc(128, 128, 82, 0, Math.PI * 2);
  swCtx.strokeStyle = '#ffffff';
  swCtx.lineWidth = 6;
  swCtx.stroke();
  swCtx.restore();
  const cartoonShockwave = new THREE.CanvasTexture(swCanvas);
  cartoonShockwave.colorSpace = THREE.SRGBColorSpace;
  disposables.push(cartoonShockwave);

  return {
    snowAlbedo,
    snowBump,
    cobbleAlbedo,
    contactShadow,
    toonGradient,
    woodPlank,
    lightGlow,
    smokeParticle,
    festiveGarland,
    cartoonSlash,
    cartoonBurst,
    cartoonShockwave,
    getAwningTexture,
    getRoofTexture,
    dispose: () => {
      for (const tex of disposables) {
        tex.dispose();
      }
    },
  };
}
