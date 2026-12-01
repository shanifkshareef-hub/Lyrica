// Text size for the lyrics, chosen with the zoom buttons and remembered on the device.

export const SCALE_KEY = 'lyrica:lyrics-scale';
export const MIN_SCALE = 0.8;
export const MAX_SCALE = 2;
export const SCALE_STEP = 0.1;

/** Keeps a size within the allowed range, rounded to one decimal (1.2, not 1.2000000002). */
export function clampScale(value: number): number {
  return Math.round(Math.min(MAX_SCALE, Math.max(MIN_SCALE, value)) * 10) / 10;
}

/**
 * Runs in <head> before the page is drawn, so lyrics appear at the saved size
 * straight away instead of jumping once React has loaded.
 */
export const applySavedScaleScript = `try {
  var scale = Number(localStorage.getItem(${JSON.stringify(SCALE_KEY)}));
  if (scale > 0) document.documentElement.style.setProperty('--lyrics-scale', String(scale));
} catch (e) {}`;
