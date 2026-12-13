import {
  crosshairDrawing,
  grenadeReticle,
} from '@setposgg/cs2-crosshair';
import {
  crosshairToCanvas,
  reticleToCanvas,
} from '@setposgg/cs2-crosshair/renderers';
import { toCs2PixelStruct } from './shareCode.js';

export const CROSSHAIR_COLOR_PRESETS = [
  { id: 'cyan', label: 'Cyan', r: 0, g: 255, b: 247 },
  { id: 'green', label: 'Green', r: 0, g: 255, b: 68 },
  { id: 'yellow', label: 'Yellow', r: 255, g: 255, b: 0 },
  { id: 'white', label: 'White', r: 255, g: 255, b: 255 },
  { id: 'pink', label: 'Magenta', r: 255, g: 0, b: 200 },
  { id: 'red', label: 'Red', r: 255, g: 45, b: 45 },
];

export function rgbToHex(r, g, b) {
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return null;
  const n = parseInt(clean, 16);
  if (Number.isNaN(n)) return null;
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

/**
 * Draw any CS2 crosshair onto a 2D HTML5 Canvas.
 * Uses Valve CS2 (1.41.9.0 / Oct 2026) exact pixel shader geometry via @setposgg/cs2-crosshair
 * when rendering static/circle/quad styles, plus live dynamic spread, follow-recoil displacement,
 * Half-Outlines, Outline RGBA, and optional Grenade Lineup Reticle overlay.
 */
export function drawCrosshairOnCanvas(
  ctx,
  width,
  height,
  ch,
  dynamicSpreadPx = 0,
  recoilOffsetPx = { x: 0, y: 0 },
  displayScale = 1.65,
) {
  ctx.clearRect(0, 0, width, height);

  const offX = ch.followRecoil ? (recoilOffsetPx.x || 0) : 0;
  const offY = ch.followRecoil ? (recoilOffsetPx.y || 0) : 0;

  // Optional CS2 Official Grenade Line-Up Reticle overlay
  if (ch.grenadeReticle) {
    try {
      const ret = grenadeReticle({ width, height, fov: 90, labels: true });
      const rCol = [
        Math.round(Number(ch.red ?? 0)),
        Math.round(Number(ch.green ?? 255)),
        Math.round(Number(ch.blue ?? 247)),
        Math.round(Math.max(110, Number(ch.alpha ?? 220))),
      ];
      reticleToCanvas(ctx, ret, { color: rCol });
    } catch {
      // Ignore if viewport too narrow
    }
  }

  const styleNum = Number(ch.style ?? 4);
  const isDynamicStyle = [0, 1, 2, 3, 5, 7].includes(styleNum);
  const spreadGap = isDynamicStyle ? dynamicSpreadPx : 0;

  // Use exact Oct-2026 CS2 shader geometry cleanly (and expand gap accurately only for dynamic styles)
  if (spreadGap <= 0.1 || [1, 3, 4, 6, 7, 8, 9].includes(styleNum)) {
    try {
      const struct = toCs2PixelStruct(ch);
      if (isDynamicStyle && spreadGap > 0.1) {
        struct.gap = Math.round(struct.gap + spreadGap * 0.45);
      }
      const frameH = Math.max(240, Math.round(height));
      const effectiveScale = Math.max(0.5, Number(displayScale || 1.65));
      const virtualScreenH = Math.max(60, Math.round(frameH / effectiveScale));
      const drawing = crosshairDrawing(
        { ...struct, screenHeight: virtualScreenH },
        { width: Math.round(width), height: frameH },
      );
      ctx.save();
      if (offX !== 0 || offY !== 0) {
        ctx.translate(offX, offY);
      }
      crosshairToCanvas(ctx, drawing);
      ctx.restore();
      return;
    } catch {
      // Fallback below
    }
  }

  const cx = width / 2 + offX;
  const cy = height / 2 + offY;
  const baseAlpha = Math.max(0, Math.min(255, Number(ch.alpha ?? 255))) / 255;
  const extraGap = isDynamicStyle ? dynamicSpreadPx : 0;

  const scale = displayScale;
  const armLen = Math.max(0, Number(ch.length ?? 2) * scale);
  const thickness = Math.max(1, Number(ch.thickness ?? 2) * scale);
  const baseGap = Number(ch.gap ?? 1) * scale;
  const gap = baseGap + (styleNum === 2 ? extraGap * 0.28 : extraGap);
  const outlineMode = Number(ch.outlineMode ?? 0);
  const customOutline = Number(ch.outlineThickness ?? 1);
  const outlineW =
    outlineMode === 1
      ? Math.max(0.8, Math.min(3, customOutline))
      : outlineMode === 2
        ? Math.max(0.6, Math.min(2, customOutline) * 0.7)
        : 0;
  const oR = Number(ch.outlineRed ?? 0);
  const oG = Number(ch.outlineGreen ?? 0);
  const oB = Number(ch.outlineBlue ?? 0);
  const oA = Math.max(0, Math.min(255, Number(ch.outlineAlpha ?? 255))) / 255;

  const drawRectWithOutline = (x, y, w, h, partAlpha = 1) => {
    if (w <= 0 || h <= 0 || partAlpha <= 0.01) return;
    const rx = Math.round(x * 2) / 2;
    const ry = Math.round(y * 2) / 2;
    const finalAlpha = Math.max(0, Math.min(1, baseAlpha * partAlpha));
    if (outlineMode > 0 && outlineW > 0) {
      ctx.fillStyle = `rgba(${oR}, ${oG}, ${oB}, ${Math.min(1, finalAlpha * oA)})`;
      if (outlineMode === 2) {
        // Half-outline (top & left only — matches CS2 Sep 2026)
        ctx.fillRect(rx - outlineW, ry - outlineW, w + outlineW, h + outlineW);
      } else {
        ctx.fillRect(rx - outlineW, ry - outlineW, w + outlineW * 2, h + outlineW * 2);
      }
    }
    ctx.fillStyle = `rgba(${ch.red}, ${ch.green}, ${ch.blue}, ${finalAlpha})`;
    ctx.fillRect(rx, ry, w, h);
  };

  const halfT = thickness / 2;

  if (styleNum !== 6 && armLen > 0) {
    if (styleNum === 2) {
      const innerAlpha = Math.max(0, Math.min(1, Number(ch.innerSplitAlpha ?? 1)));
      const outerAlpha = Math.max(0, Math.min(1, Number(ch.outerSplitAlpha ?? 0.5)));
      const ratio = Math.max(0, Math.min(1, Number(ch.splitSizeRatio ?? 0.3)));
      const splitDist = Math.max(1, Number(ch.splitDistance ?? 6)) * (scale * 0.65) + extraGap;

      const innerLen = Math.max(0.5, armLen * (1 - ratio * 0.45));
      const outerLen = Math.max(1, armLen * Math.max(0.25, ratio));
      const outerStart = gap + splitDist;

      drawRectWithOutline(cx - gap - innerLen, cy - halfT, innerLen, thickness, innerAlpha);
      drawRectWithOutline(cx + gap, cy - halfT, innerLen, thickness, innerAlpha);
      drawRectWithOutline(cx - halfT, cy + gap, thickness, innerLen, innerAlpha);
      if (!ch.tStyleEnabled) {
        drawRectWithOutline(cx - halfT, cy - gap - innerLen, thickness, innerLen, innerAlpha);
      }

      drawRectWithOutline(cx - outerStart - outerLen, cy - halfT, outerLen, thickness, outerAlpha);
      drawRectWithOutline(cx + outerStart, cy - halfT, outerLen, thickness, outerAlpha);
      drawRectWithOutline(cx - halfT, cy + outerStart, thickness, outerLen, outerAlpha);
      if (!ch.tStyleEnabled) {
        drawRectWithOutline(cx - halfT, cy - outerStart - outerLen, thickness, outerLen, outerAlpha);
      }
    } else {
      drawRectWithOutline(cx - gap - armLen, cy - halfT, armLen, thickness, 1);
      drawRectWithOutline(cx + gap, cy - halfT, armLen, thickness, 1);
      drawRectWithOutline(cx - halfT, cy + gap, thickness, armLen, 1);
      if (!ch.tStyleEnabled) {
        drawRectWithOutline(cx - halfT, cy - gap - armLen, thickness, armLen, 1);
      }
    }
  }

  if (ch.centerDotEnabled || styleNum === 6) {
    const dotSize = Math.max(2, thickness);
    drawRectWithOutline(cx - dotSize / 2, cy - dotSize / 2, dotSize, dotSize, 1);
  }
}

export function buildCrosshairMiniSvg(ch = {}, pixelSize = 44) {
  const size = Number(pixelSize) || 44;
  const cx = size / 2;
  const cy = size / 2;
  const scale = 1.65 * (size / 44);
  const len = Math.max(0, Math.min(size * 0.34, (ch.length ?? 2) * scale));
  const thick = Math.max(1.2 * (size / 44), Math.min(size * 0.14, (ch.thickness ?? 2) * scale));
  const gap = Math.max(-2 * (size / 44), Math.min(size * 0.22, (ch.gap ?? 1) * scale));
  const halfT = thick / 2;
  const color = `rgba(${ch.red ?? 0}, ${ch.green ?? 255}, ${ch.blue ?? 0}, ${(ch.alpha ?? 255) / 255})`;
  const oCol = `rgba(${ch.outlineRed ?? 0}, ${ch.outlineGreen ?? 0}, ${ch.outlineBlue ?? 0}, ${(ch.outlineAlpha ?? 255) / 255})`;
  const strokeW = (0.9 * (size / 44)).toFixed(2);
  const strokeAttr = ch.outlineMode > 0 ? `stroke="${oCol}" stroke-width="${strokeW}"` : '';

  const rects = [];
  if (ch.style !== 6 && len > 0) {
    rects.push(`<rect x="${(cx - gap - len).toFixed(2)}" y="${(cy - halfT).toFixed(2)}" width="${len.toFixed(2)}" height="${thick.toFixed(2)}" fill="${color}" ${strokeAttr} />`);
    rects.push(`<rect x="${(cx + gap).toFixed(2)}" y="${(cy - halfT).toFixed(2)}" width="${len.toFixed(2)}" height="${thick.toFixed(2)}" fill="${color}" ${strokeAttr} />`);
    rects.push(`<rect x="${(cx - halfT).toFixed(2)}" y="${(cy + gap).toFixed(2)}" width="${thick.toFixed(2)}" height="${len.toFixed(2)}" fill="${color}" ${strokeAttr} />`);
    if (!ch.tStyleEnabled) {
      rects.push(`<rect x="${(cx - halfT).toFixed(2)}" y="${(cy - gap - len).toFixed(2)}" width="${thick.toFixed(2)}" height="${len.toFixed(2)}" fill="${color}" ${strokeAttr} />`);
    }
  }
  if (ch.centerDotEnabled || ch.style === 6) {
    const d = Math.max(2 * (size / 44), thick);
    rects.push(`<rect x="${(cx - d / 2).toFixed(2)}" y="${(cy - d / 2).toFixed(2)}" width="${d.toFixed(2)}" height="${d.toFixed(2)}" fill="${color}" ${strokeAttr} />`);
  }

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">${rects.join('')}</svg>`;
}
