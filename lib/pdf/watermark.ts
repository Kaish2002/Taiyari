/**
 * Taiyari Book — Anti-Circulation Attribution Watermark Engine
 * Generates print-resilient, subtle repeating diagonal lattice watermarks
 */

export interface WatermarkConfig {
  text?: string;
  opacity?: number;
  rotation?: number;
  fontSize?: number;
}

export const DEFAULT_WATERMARK_TEXT = 'www.taiyaribook.com';
export const DEFAULT_WATERMARK_OPACITY = 0.085;
export const DEFAULT_WATERMARK_ROTATION = -30;
export const DEFAULT_WATERMARK_FONT_SIZE = 11;

export function escapeSvgText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Builds an SVG pattern tile with a 50% staggered diagonal brick layout
 */
export function generateWatermarkSvg(config: WatermarkConfig = {}): string {
  const {
    text = DEFAULT_WATERMARK_TEXT,
    opacity = DEFAULT_WATERMARK_OPACITY,
    rotation = DEFAULT_WATERMARK_ROTATION,
    fontSize = DEFAULT_WATERMARK_FONT_SIZE,
  } = config;

  const escaped = escapeSvgText(text);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
  <style>
    .wm {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: ${fontSize}px;
      font-weight: 700;
      fill: rgba(15, 23, 42, ${opacity});
      letter-spacing: 0.14em;
    }
  </style>
  <text x="80" y="45" class="wm" text-anchor="middle" transform="rotate(${rotation} 80 45)">${escaped}</text>
  <text x="240" y="135" class="wm" text-anchor="middle" transform="rotate(${rotation} 240 135)">${escaped}</text>
</svg>`;
}

/**
 * Encodes the SVG into a Base64 Data URI compatible with SSR, Edge, and browser runtimes
 */
export function getWatermarkSvgDataUri(config: WatermarkConfig = {}): string {
  const svg = generateWatermarkSvg(config);
  if (typeof Buffer !== 'undefined') {
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }
  return `data:image/svg+xml;base64,${btoa(encodeURIComponent(svg).replace(/%([0-9A-F]{2})/g, (_, p1) => String.fromCharCode(parseInt(p1, 16))))}`;
}
