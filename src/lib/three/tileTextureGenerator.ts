import * as THREE from 'three';
import {
  BookmatchMode,
  GroutSettings,
  ProceduralTextureStyle,
  TileArrangement,
  TileDimensionsMm,
  TileProduct,
} from '@/types/scene';

export interface GeneratedTileTextures {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

// Deterministic pseudo-random helper so tile textures don't flicker on re-render
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function drawTileFace(
  ctx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  roughCtx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: TileProduct,
  variantIndex: number,
  mirrorX = false,
  mirrorY = false,
  customImage?: HTMLImageElement | null
) {
  const rand = mulberry32(hashString(tile.id) + variantIndex * 997);

  ctx.save();
  bumpCtx.save();
  roughCtx.save();

  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  bumpCtx.beginPath();
  bumpCtx.rect(x, y, w, h);
  bumpCtx.clip();

  roughCtx.beginPath();
  roughCtx.rect(x, y, w, h);
  roughCtx.clip();

  if (mirrorX || mirrorY) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.translate(cx, cy);
    ctx.scale(mirrorX ? -1 : 1, mirrorY ? -1 : 1);
    ctx.translate(-cx, -cy);

    bumpCtx.translate(cx, cy);
    bumpCtx.scale(mirrorX ? -1 : 1, mirrorY ? -1 : 1);
    bumpCtx.translate(-cx, -cy);
  }

  // Slight per-tile shade variation for realism
  const shadeShift = (rand() - 0.5) * 0.04;
  ctx.fillStyle = tile.swatchHex;
  ctx.fillRect(x, y, w, h);

  if (shadeShift !== 0) {
    ctx.fillStyle =
      shadeShift > 0
        ? `rgba(255,255,255,${Math.abs(shadeShift)})`
        : `rgba(0,0,0,${Math.abs(shadeShift)})`;
    ctx.fillRect(x, y, w, h);
  }

  // Base bump & roughness for tile face (high = raised, dark = smooth/glossy)
  bumpCtx.fillStyle = '#d8d8d8';
  bumpCtx.fillRect(x, y, w, h);
  roughCtx.fillStyle = '#555555';
  roughCtx.fillRect(x, y, w, h);

  if (customImage && customImage.complete && customImage.naturalWidth > 0) {
    ctx.drawImage(customImage, x, y, w, h);
    ctx.restore();
    bumpCtx.restore();
    roughCtx.restore();
    return;
  }

  const style: ProceduralTextureStyle = tile.textureStyle;

  if (style === 'calacatta_marble' || style === 'statuario_veined' || style === 'pietra_grey_stone') {
    // Soft clouds
    for (let i = 0; i < 6; i++) {
      const gx = x + rand() * w;
      const gy = y + rand() * h;
      const gr = Math.max(w, h) * (0.25 + rand() * 0.4);
      const grad = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      grad.addColorStop(0, tile.secondaryHex + '66');
      grad.addColorStop(1, tile.secondaryHex + '00');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
    }

    // Organic mineral veins
    const veinCount = style === 'pietra_grey_stone' ? 5 : 4;
    for (let v = 0; v < veinCount; v++) {
      ctx.beginPath();
      let vx = x + rand() * w;
      let vy = y + rand() * h;
      ctx.moveTo(vx, vy);
      const steps = 8;
      for (let s = 0; s < steps; s++) {
        vx += (rand() - 0.35) * (w * 0.35);
        vy += (rand() - 0.35) * (h * 0.35);
        ctx.lineTo(vx, vy);
      }
      ctx.strokeStyle = tile.veinHex + (style === 'pietra_grey_stone' ? '88' : '70');
      ctx.lineWidth = Math.max(1, (w / 256) * (0.8 + rand() * 2.4));
      ctx.lineCap = 'round';
      ctx.stroke();

      // Secondary hairlines
      ctx.lineWidth = Math.max(0.5, ctx.lineWidth * 0.35);
      ctx.strokeStyle = tile.veinHex + '40';
      ctx.stroke();
    }
  } else if (style === 'warm_travertine') {
    // Linear mineral strata
    for (let i = 0; i < 36; i++) {
      const ly = y + rand() * h;
      const lh = Math.max(1, h * (0.008 + rand() * 0.025));
      ctx.fillStyle = i % 2 === 0 ? tile.secondaryHex + '55' : tile.veinHex + '30';
      ctx.fillRect(x, ly, w, lh);

      bumpCtx.fillStyle = i % 3 === 0 ? '#bcbcbc' : '#dcdcdc';
      bumpCtx.fillRect(x, ly, w, lh * 0.7);
    }
  } else if (style === 'terrazzo_speckle') {
    const chipColors = ['#ffffff', '#8c867c', '#4a4845', '#c8a986', '#2c2d30'];
    const chipCount = 75;
    for (let c = 0; c < chipCount; c++) {
      const cx = x + rand() * w;
      const cy = y + rand() * h;
      const radius = Math.max(2, (w / 180) * (2 + rand() * 7));
      ctx.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
      ctx.beginPath();
      const sides = 4 + Math.floor(rand() * 3);
      for (let s = 0; s < sides; s++) {
        const angle = (s / sides) * Math.PI * 2 + rand() * 0.5;
        const r = radius * (0.6 + rand() * 0.6);
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else if (style === 'architectural_concrete') {
    for (let i = 0; i < 120; i++) {
      const px = x + rand() * w;
      const py = y + rand() * h;
      const r = Math.max(2, (w / 100) * (3 + rand() * 14));
      ctx.fillStyle = rand() > 0.5 ? tile.secondaryHex + '28' : tile.veinHex + '1e';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      bumpCtx.fillStyle = rand() > 0.5 ? '#cfcfcf' : '#e0e0e0';
      bumpCtx.beginPath();
      bumpCtx.arc(px, py, r * 0.5, 0, Math.PI * 2);
      bumpCtx.fill();
    }
  } else if (style === 'nordic_oak_wood') {
    for (let i = 0; i < 45; i++) {
      const gx = x + (i / 45) * w;
      ctx.strokeStyle = i % 3 === 0 ? tile.veinHex + '55' : tile.secondaryHex + '45';
      ctx.lineWidth = Math.max(1, w / 90);
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.bezierCurveTo(
        gx + (rand() - 0.5) * 12,
        y + h * 0.33,
        gx + (rand() - 0.5) * 12,
        y + h * 0.66,
        gx + (rand() - 0.5) * 8,
        y + h
      );
      ctx.stroke();

      bumpCtx.strokeStyle = i % 2 === 0 ? '#c2c2c2' : '#e2e2e2';
      bumpCtx.lineWidth = Math.max(1, w / 110);
      bumpCtx.stroke();
    }
  } else if (style === 'fluted_ribbed') {
    const ribs = 10;
    const ribW = w / ribs;
    for (let r = 0; r < ribs; r++) {
      const rx = x + r * ribW;
      const grad = ctx.createLinearGradient(rx, y, rx + ribW, y);
      grad.addColorStop(0, tile.veinHex);
      grad.addColorStop(0.35, tile.swatchHex);
      grad.addColorStop(0.7, tile.secondaryHex);
      grad.addColorStop(1, tile.veinHex);
      ctx.fillStyle = grad;
      ctx.fillRect(rx, y, ribW + 0.5, h);

      const bGrad = bumpCtx.createLinearGradient(rx, y, rx + ribW, y);
      bGrad.addColorStop(0, '#888888');
      bGrad.addColorStop(0.5, '#ffffff');
      bGrad.addColorStop(1, '#888888');
      bumpCtx.fillStyle = bGrad;
      bumpCtx.fillRect(rx, y, ribW + 0.5, h);
    }
  }

  // Subtle edge bevel highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, Math.max(0, w - 2), Math.max(0, h - 2));

  ctx.restore();
  bumpCtx.restore();
  roughCtx.restore();
}

export function generateTileTextures(
  tile: TileProduct,
  dimensionsMm: TileDimensionsMm,
  arrangement: TileArrangement,
  grout: GroutSettings,
  bookmatchMode: BookmatchMode = 'quad'
): GeneratedTileTextures {
  const size = 512;

  const diffuseCanvas = document.createElement('canvas');
  diffuseCanvas.width = size;
  diffuseCanvas.height = size;
  const ctx = diffuseCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bumpCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;

  const renderAll = (customImage?: HTMLImageElement | null) => {
    // Fill background with grout color (or tile base if grout hidden)
    ctx.fillStyle = grout.visible ? grout.color : tile.swatchHex;
    ctx.fillRect(0, 0, size, size);

    bumpCtx.fillStyle = grout.visible ? '#3a3a3a' : '#d8d8d8';
    bumpCtx.fillRect(0, 0, size, size);

    roughCtx.fillStyle = grout.visible ? '#ececec' : '#555555';
    roughCtx.fillRect(0, 0, size, size);

    const avgTileMm = Math.max(300, (dimensionsMm.width + dimensionsMm.height) / 2);
    const groutRatio = grout.visible ? Math.min(0.06, grout.thicknessMm / avgTileMm) : 0;

    if (arrangement === 'straight' || arrangement === 'diagonal') {
      const gap = Math.max(grout.visible ? 2 : 0, Math.round(size * groutRatio));
      drawTileFace(
        ctx,
        bumpCtx,
        roughCtx,
        gap / 2,
        gap / 2,
        size - gap,
        size - gap,
        tile,
        0,
        false,
        false,
        customImage
      );
    } else if (arrangement === 'brick' || arrangement === 'staggered') {
      const cols = 2;
      const rows = 2;
      const cellW = size / cols;
      const cellH = size / rows;
      const gap = Math.max(grout.visible ? 2 : 0, Math.round(cellW * groutRatio));
      const offsetFraction = arrangement === 'brick' ? 0.5 : 0.33;

      let idx = 0;
      for (let r = 0; r < rows; r++) {
        const xOffset = r % 2 === 1 ? cellW * offsetFraction : 0;
        for (let c = -1; c <= cols; c++) {
          const tx = c * cellW + xOffset + gap / 2;
          const ty = r * cellH + gap / 2;
          drawTileFace(ctx, bumpCtx, roughCtx, tx, ty, cellW - gap, cellH - gap, tile, idx++, false, false, customImage);
        }
      }
    } else if (arrangement === 'bookmatch') {
      const cellW = size / 2;
      const cellH = size / 2;
      const gap = Math.max(grout.visible ? 2 : 0, Math.round(cellW * groutRatio));
      const mirrorRight = bookmatchMode === 'quad' || bookmatchMode === 'horizontal';
      const mirrorBottom = bookmatchMode === 'quad' || bookmatchMode === 'vertical';
      drawTileFace(ctx, bumpCtx, roughCtx, gap / 2, gap / 2, cellW - gap, cellH - gap, tile, 0, false, false, customImage);
      drawTileFace(ctx, bumpCtx, roughCtx, cellW + gap / 2, gap / 2, cellW - gap, cellH - gap, tile, 0, mirrorRight, false, customImage);
      drawTileFace(ctx, bumpCtx, roughCtx, gap / 2, cellH + gap / 2, cellW - gap, cellH - gap, tile, 0, false, mirrorBottom, customImage);
      drawTileFace(ctx, bumpCtx, roughCtx, cellW + gap / 2, cellH + gap / 2, cellW - gap, cellH - gap, tile, 0, mirrorRight, mirrorBottom, customImage);
    } else if (arrangement === 'herringbone') {
      const grid = 4;
      const step = size / grid;
      const gap = Math.max(grout.visible ? 1.5 : 0, Math.round(step * groutRatio));
      let idx = 0;
      for (let r = 0; r < grid; r++) {
        for (let c = 0; c < grid; c++) {
          const isHorizontal = (r + c) % 2 === 0;
          const tx = c * step + gap / 2;
          const ty = r * step + gap / 2;
          if (isHorizontal) {
            drawTileFace(ctx, bumpCtx, roughCtx, tx, ty, step * 1.5 - gap, step - gap, tile, idx++, false, false, customImage);
          } else {
            drawTileFace(ctx, bumpCtx, roughCtx, tx, ty, step - gap, step * 1.5 - gap, tile, idx++, false, false, customImage);
          }
        }
      }
    } else if (arrangement === 'chevron') {
      const cols = 2;
      const rows = 4;
      const cellW = size / cols;
      const cellH = size / rows;
      const gap = Math.max(grout.visible ? 2 : 0, Math.round(cellW * groutRatio));
      const slant = cellH * 0.65;
      let idx = 0;
      for (let r = -1; r <= rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x0 = c * cellW;
          const y0 = r * cellH;
          const dir = c % 2 === 0 ? 1 : -1;
          ctx.save();
          ctx.beginPath();
          if (dir === 1) {
            ctx.moveTo(x0 + gap / 2, y0 + gap / 2);
            ctx.lineTo(x0 + cellW - gap / 2, y0 + slant + gap / 2);
            ctx.lineTo(x0 + cellW - gap / 2, y0 + cellH + slant - gap / 2);
            ctx.lineTo(x0 + gap / 2, y0 + cellH - gap / 2);
          } else {
            ctx.moveTo(x0 + gap / 2, y0 + slant + gap / 2);
            ctx.lineTo(x0 + cellW - gap / 2, y0 + gap / 2);
            ctx.lineTo(x0 + cellW - gap / 2, y0 + cellH - gap / 2);
            ctx.lineTo(x0 + gap / 2, y0 + cellH + slant - gap / 2);
          }
          ctx.closePath();
          ctx.clip();
          drawTileFace(ctx, bumpCtx, roughCtx, x0, y0, cellW, cellH + slant, tile, idx++, c % 2 === 1, false, customImage);
          ctx.restore();
        }
      }
    }
  };

  renderAll(null);

  const configureTexture = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  };

  const map = configureTexture(diffuseCanvas, true);
  const bumpMap = configureTexture(bumpCanvas, false);
  const roughnessMap = configureTexture(roughCanvas, false);

  if (tile.customTextureUrl && typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      renderAll(img);
      map.needsUpdate = true;
      bumpMap.needsUpdate = true;
      roughnessMap.needsUpdate = true;
    };
    img.src = tile.customTextureUrl;
  }

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}
