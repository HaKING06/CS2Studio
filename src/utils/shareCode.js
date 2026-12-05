import {
  decodeCrosshairShareCode,
  encodeCrosshair as encodeLegacyCrosshair,
  crosshairToConVars,
} from 'csgo-sharecode';
import {
  crosshairCodeKind,
  decodeCrosshair as decodeCs2PixelCrosshair,
  encodeCrosshair as encodeCs2PixelCrosshair,
} from '@setposgg/cs2-crosshair';

const LEGACY_COLOR_PRESETS = {
  0: [255, 50, 50],
  1: [50, 250, 50],
  2: [250, 250, 50],
  3: [80, 120, 255],
  4: [0, 255, 255],
};

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

export function toCs2PixelStruct(ch) {
  return {
    screenHeight: clamp(Math.round(Number(ch.screenHeight ?? 1080)), 240, 65535),
    style: clamp(Math.round(Number(ch.style ?? 4)), 0, 9),
    followRecoil: Boolean(ch.followRecoil),
    dot: Boolean(ch.centerDotEnabled),
    tStyle: Boolean(ch.tStyleEnabled),
    outline: clamp(Math.round(Number(ch.outlineMode ?? 0)), 0, 2),
    gap: clamp(Math.round(Number(ch.gap ?? 1)), -3840, 3840),
    thickness: clamp(Math.round(Number(ch.thickness ?? 2)), 0, 32),
    length: clamp(Math.round(Number(ch.length ?? 2)), 0, 255),
    spreadLimit: clamp(Math.round(Number(ch.dynamicSpreadLimit ?? 227)), 0, 255),
    color: [
      clamp(Math.round(Number(ch.red ?? 0)), 0, 255),
      clamp(Math.round(Number(ch.green ?? 255)), 0, 255),
      clamp(Math.round(Number(ch.blue ?? 247)), 0, 255),
      clamp(Math.round(Number(ch.alpha ?? 255)), 0, 255),
    ],
    outlineColor: [
      clamp(Math.round(Number(ch.outlineRed ?? 0)), 0, 255),
      clamp(Math.round(Number(ch.outlineGreen ?? 0)), 0, 255),
      clamp(Math.round(Number(ch.outlineBlue ?? 0)), 0, 255),
      clamp(Math.round(Number(ch.outlineAlpha ?? 255)), 0, 255),
    ],
    splitDistance: clamp(Math.round(Number(ch.splitDistance ?? 3)), 0, 127),
    innerSplitAlpha: clamp(Number(ch.innerSplitAlpha ?? 0), 0, 1),
    outerSplitAlpha: clamp(Number(ch.outerSplitAlpha ?? 1), 0.3, 1),
    splitRatio: clamp(Number(ch.splitSizeRatio ?? 1), 0, 1),
    scopeUsesColor: false,
    scopeDotScale: clamp(Number(ch.sniperWidth ?? 1), 0.1, 2),
  };
}

export function toCs2ShareStruct(ch) {
  return {
    format: 'cs2-v1',
    style: clamp(Math.round(Number(ch.style ?? 4)), 0, 9),
    followRecoil: Boolean(ch.followRecoil),
    centerDotEnabled: Boolean(ch.centerDotEnabled),
    tStyleEnabled: Boolean(ch.tStyleEnabled),
    outlineMode: clamp(Math.round(Number(ch.outlineMode ?? 0)), 0, 2),
    red: clamp(Math.round(Number(ch.red ?? 0)), 0, 255),
    green: clamp(Math.round(Number(ch.green ?? 255)), 0, 255),
    blue: clamp(Math.round(Number(ch.blue ?? 247)), 0, 255),
    alpha: clamp(Math.round(Number(ch.alpha ?? 255)), 0, 255),
    outlineRed: clamp(Math.round(Number(ch.outlineRed ?? 0)), 0, 255),
    outlineGreen: clamp(Math.round(Number(ch.outlineGreen ?? 0)), 0, 255),
    outlineBlue: clamp(Math.round(Number(ch.outlineBlue ?? 0)), 0, 255),
    outlineAlpha: clamp(Math.round(Number(ch.outlineAlpha ?? 255)), 0, 255),
    gap: clamp(Math.round(Number(ch.gap ?? 1)), -3840, 3840),
    length: clamp(Math.round(Number(ch.length ?? 2)), 0, 255),
    thickness: clamp(Math.round(Number(ch.thickness ?? 2)), 0, 32),
    dynamicSpreadLimit: clamp(Math.round(Number(ch.dynamicSpreadLimit ?? 227)), 0, 255),
    splitDistance: clamp(Math.round(Number(ch.splitDistance ?? 3)), 0, 127),
    innerSplitAlpha: clamp(Number(ch.innerSplitAlpha ?? 0), 0, 1),
    outerSplitAlpha: clamp(Number(ch.outerSplitAlpha ?? 1), 0.3, 1),
    splitSizeRatio: clamp(Number(ch.splitSizeRatio ?? 1), 0, 1),
    screenHeight: clamp(Math.round(Number(ch.screenHeight ?? 1080)), 240, 65535),
    scopeDotScale: clamp(Number(ch.sniperWidth ?? 1), 0.1, 2),
    scopeDotUseCrosshairColor: false,
  };
}

/** Encodes the official CS2 Oct-2026 pixel share code (46-char CS... format). */
export function encodeOct2026ShareCode(ch) {
  try {
    return encodeCs2PixelCrosshair(toCs2PixelStruct(ch));
  } catch {
    return '';
  }
}

/** Encodes CSGO/CS2 share code via csgo-sharecode, or falls back to Oct 2026 CS... format. */
export function encodeCrosshairCode(ch) {
  try {
    return encodeOct2026ShareCode(ch) || encodeLegacyCrosshair(toCs2ShareStruct(ch));
  } catch {
    return '';
  }
}

export function generateCrosshairConVars(ch) {
  try {
    const struct = toCs2ShareStruct(ch);
    const rawLines = crosshairToConVars(struct)
      .trim()
      .split(/\r?\n/)
      .filter(Boolean);

    // Late-2026 pixel-based ConVars + Half-outline RGBA controls
    const hasLength = rawLines.some((l) => l.startsWith('cl_crosshair_length'));
    if (!hasLength) {
      rawLines.push(
        `cl_crosshair_screen_height "${struct.screenHeight}"`,
        `cl_crosshair_length "${struct.length}"`,
        `cl_crosshair_thickness "${struct.thickness}"`,
        `cl_crosshair_gap "${struct.gap}"`,
      );
    }
    const hasOutlineThick = rawLines.some((l) => l.startsWith('cl_crosshair_outlinethickness'));
    if (!hasOutlineThick) {
      const outlineThick =
        struct.outlineMode === 0 ? 0 : clamp(Number(ch.outlineThickness ?? 1), 0, 3);
      rawLines.push(`cl_crosshair_outlinethickness "${outlineThick.toFixed(1)}"`);
    }
    if (struct.outlineMode > 0) {
      rawLines.push(
        `cl_crosshairoutline_r "${struct.outlineRed}"`,
        `cl_crosshairoutline_g "${struct.outlineGreen}"`,
        `cl_crosshairoutline_b "${struct.outlineBlue}"`,
        `cl_crosshairoutline_a "${struct.outlineAlpha}"`,
      );
    }
    rawLines.push(`cl_crosshair_sniper_width "${clamp(Number(ch.sniperWidth ?? 1), 1, 5)}"`);
    return rawLines.join('\n');
  } catch {
    return '';
  }
}

export function decodeAnyShareCode(rawCode) {
  const cleaned = String(rawCode || '').trim();
  const kind = crosshairCodeKind(cleaned);

  if (kind === 'current') {
    const px = decodeCs2PixelCrosshair(cleaned);
    if (px) {
      return {
        style: px.style,
        length: px.length,
        thickness: px.thickness,
        gap: px.gap,
        outlineMode: px.outline,
        outlineThickness: px.outline === 2 ? 0.5 : px.outline === 1 ? 1 : 0,
        outlineRed: px.outlineColor[0],
        outlineGreen: px.outlineColor[1],
        outlineBlue: px.outlineColor[2],
        outlineAlpha: px.outlineColor[3],
        centerDotEnabled: px.dot,
        tStyleEnabled: px.tStyle,
        followRecoil: px.followRecoil,
        red: px.color[0],
        green: px.color[1],
        blue: px.color[2],
        alpha: px.color[3],
        sniperWidth: Math.max(1, Math.round(px.scopeDotScale || 1)),
        screenHeight: px.screenHeight || 1080,
        splitDistance: px.splitDistance,
        innerSplitAlpha: px.innerSplitAlpha,
        outerSplitAlpha: px.outerSplitAlpha,
        splitSizeRatio: px.splitRatio,
        dynamicSpreadLimit: px.spreadLimit,
      };
    }
  }

  const decoded = decodeCrosshairShareCode(cleaned);

  if (decoded.format === 'cs2-v1') {
    return {
      style: decoded.style,
      length: decoded.length,
      thickness: decoded.thickness,
      gap: decoded.gap,
      outlineMode: decoded.outlineMode,
      outlineThickness: decoded.outlineMode === 2 ? 0.5 : decoded.outlineMode === 1 ? 1 : 0,
      outlineRed: decoded.outlineRed ?? 0,
      outlineGreen: decoded.outlineGreen ?? 0,
      outlineBlue: decoded.outlineBlue ?? 0,
      outlineAlpha: decoded.outlineAlpha ?? 255,
      centerDotEnabled: decoded.centerDotEnabled,
      tStyleEnabled: decoded.tStyleEnabled,
      followRecoil: decoded.followRecoil,
      red: decoded.red,
      green: decoded.green,
      blue: decoded.blue,
      alpha: decoded.alpha,
      sniperWidth: decoded.scopeDotScale || 1,
      screenHeight: decoded.screenHeight || 1080,
      splitDistance: decoded.splitDistance,
      innerSplitAlpha: decoded.innerSplitAlpha,
      outerSplitAlpha: decoded.outerSplitAlpha,
      splitSizeRatio: decoded.splitSizeRatio,
      dynamicSpreadLimit: decoded.dynamicSpreadLimit,
    };
  }

  if (decoded.format === 'legacy-v1') {
    const presetRgb = LEGACY_COLOR_PRESETS[decoded.color];
    const [r, g, b] = decoded.color === 5 || !presetRgb
      ? [decoded.red, decoded.green, decoded.blue]
      : presetRgb;
    return {
      style: decoded.style,
      length: Math.max(0, Math.round(decoded.length * 2)),
      thickness: Math.max(1, Math.round(decoded.thickness * 2) || 1),
      gap: Math.round(decoded.gap + 5),
      outlineMode: decoded.outlineEnabled ? (decoded.outline >= 1 ? 1 : 2) : 0,
      outlineThickness: decoded.outlineEnabled ? decoded.outline : 0,
      outlineRed: 0,
      outlineGreen: 0,
      outlineBlue: 0,
      outlineAlpha: 255,
      centerDotEnabled: decoded.centerDotEnabled,
      tStyleEnabled: decoded.tStyleEnabled,
      followRecoil: Boolean(decoded.followRecoil),
      red: r,
      green: g,
      blue: b,
      alpha: decoded.alphaEnabled ? decoded.alpha : 255,
      sniperWidth: 1,
      screenHeight: 1080,
      splitDistance: decoded.splitDistance ?? 3,
      innerSplitAlpha: decoded.innerSplitAlpha ?? 0,
      outerSplitAlpha: decoded.outerSplitAlpha ?? 1,
      splitSizeRatio: decoded.splitSizeRatio ?? 1,
      dynamicSpreadLimit: 227,
    };
  }

  const outlineMode =
    decoded.format === 'legacy-v4'
      ? decoded.outlineMode
      : decoded.outlineEnabled
        ? 1
        : 0;

  return {
    style: decoded.style,
    length: decoded.length,
    thickness: decoded.thickness,
    gap: decoded.gap,
    outlineMode,
    outlineThickness: outlineMode === 1 ? 1 : outlineMode === 2 ? 0.5 : 0,
    outlineRed: 0,
    outlineGreen: 0,
    outlineBlue: 0,
    outlineAlpha: 255,
    centerDotEnabled: decoded.centerDotEnabled,
    tStyleEnabled: decoded.tStyleEnabled,
    followRecoil: Boolean(decoded.followRecoil),
    red: decoded.red,
    green: decoded.green,
    blue: decoded.blue,
    alpha: decoded.alpha,
    sniperWidth: 1,
    screenHeight: decoded.screenHeight || 1080,
    splitDistance: decoded.splitDistance ?? 3,
    innerSplitAlpha: decoded.innerSplitAlpha ?? 0,
    outerSplitAlpha: decoded.outerSplitAlpha ?? 1,
    splitSizeRatio: decoded.splitSizeRatio ?? 1,
    dynamicSpreadLimit: decoded.dynamicSpreadLimit ?? 227,
  };
}
