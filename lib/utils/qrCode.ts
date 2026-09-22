/**
 * TaiyariBook — Standards-Compliant QR Code Generation and Decoding Engine
 * Conforms to ISO/IEC 18004 standards using the battle-tested `qrcode` library.
 * Supported by `jsqr` for 100% accurate, zero-tolerance mobile & print QR validation.
 */

import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { TAIYARIBOOK_LOGO_DATA_URI } from '../exam-guides/logoAsset.ts';

export interface QrOptions {
  size?: number;
  margin?: number;
  fgColor?: string;
  bgColor?: string;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  branded?: boolean;
  logoDataUri?: string;
}

/**
 * Encodes text/URL into a standard QR code matrix (2D boolean array)
 * following ISO/IEC 18004 standards.
 * When branded is true, uses Error Correction Level 'H' and reserves
 * the centered 16-18% badge area for the brand logo.
 */
export function generateQrMatrix(
  text: string,
  options: { branded?: boolean; errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' } = {}
): boolean[][] {
  const ecl = options.branded ? 'H' : (options.errorCorrectionLevel || 'M');
  const qr = QRCode.create(text, { errorCorrectionLevel: ecl });
  const size = qr.modules.size;
  const matrix: boolean[][] = [];

  let badgeStart = -1;
  let badgeEnd = -1;
  if (options.branded) {
    const badgeSizeCells = Math.max(5, Math.floor(size * 0.18));
    const centerCell = size / 2;
    badgeStart = Math.floor(centerCell - badgeSizeCells / 2);
    badgeEnd = badgeStart + badgeSizeCells;
  }

  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      if (options.branded && r >= badgeStart && r < badgeEnd && c >= badgeStart && c < badgeEnd) {
        row.push(false);
      } else {
        row.push(Boolean(qr.modules.get(r, c)));
      }
    }
    matrix.push(row);
  }

  return matrix;
}

/**
 * Generates a clean, crisp SVG string representation of the QR code.
 * Defaults to 4-module quiet zone and 120px print size (~30-32mm physical width on A4).
 * When branded is true:
 * - Uses Level H error correction (30% redundancy)
 * - Embeds a pure white rounded badge and TaiyariBook logo in the center (16-18% width/height)
 * - Leaves 100% of the 3 corner finder patterns untouched
 * - Fully decodable by jsQR and mobile camera scanners.
 */
export function generateQrSvg(text: string, options: QrOptions = {}): string {
  const {
    size = 120,
    margin = 4, // Strict ISO 4-module quiet zone for reliable mobile camera scanning
    fgColor = '#0f172a',
    bgColor = '#ffffff',
    branded = false,
    logoDataUri = TAIYARIBOOK_LOGO_DATA_URI,
  } = options;

  const errorCorrectionLevel = branded ? 'H' : (options.errorCorrectionLevel || 'M');
  const qr = QRCode.create(text, { errorCorrectionLevel });
  const matrixSize = qr.modules.size;
  const totalCells = matrixSize + margin * 2;
  const cellSize = size / totalCells;

  let badgeStart = -1;
  let badgeEnd = -1;
  let badgeSizeCells = 0;

  if (branded) {
    badgeSizeCells = Math.max(5, Math.floor(matrixSize * 0.18));
    const centerCell = matrixSize / 2;
    badgeStart = Math.floor(centerCell - badgeSizeCells / 2);
    badgeEnd = badgeStart + badgeSizeCells;
  }

  let rects = '';
  for (let r = 0; r < matrixSize; r++) {
    for (let c = 0; c < matrixSize; c++) {
      if (branded && r >= badgeStart && r < badgeEnd && c >= badgeStart && c < badgeEnd) {
        continue;
      }
      if (qr.modules.get(r, c)) {
        const x = (c + margin) * cellSize;
        const y = (r + margin) * cellSize;
        rects += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${cellSize.toFixed(2)}" height="${cellSize.toFixed(2)}" fill="${fgColor}"/>`;
      }
    }
  }

  let centerBadge = '';
  if (branded) {
    const badgeX = (badgeStart + margin) * cellSize;
    const badgeY = (badgeStart + margin) * cellSize;
    const badgeDim = badgeSizeCells * cellSize;
    const pad = badgeDim * 0.12;
    const logoX = badgeX + pad;
    const logoY = badgeY + pad;
    const logoDim = badgeDim - pad * 2;
    const rx = Math.max(2, cellSize * 0.8);

    centerBadge = `
      <rect x="${badgeX.toFixed(2)}" y="${badgeY.toFixed(2)}" width="${badgeDim.toFixed(2)}" height="${badgeDim.toFixed(2)}" rx="${rx.toFixed(2)}" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.75" />
      ${logoDataUri ? `<image href="${logoDataUri}" x="${logoX.toFixed(2)}" y="${logoY.toFixed(2)}" width="${logoDim.toFixed(2)}" height="${logoDim.toFixed(2)}" preserveAspectRatio="xMidYMid meet" />` : ''}
    `.trim();
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" shape-rendering="crispEdges">
    <rect width="${size}" height="${size}" fill="${bgColor}"/>
    ${rects}
    ${centerBadge}
  </svg>`.trim();
}

/**
 * Generates a Base64 Data URI string for HTML img tags or Puppeteer print templates.
 * Default size = 120px (~30mm) with 4-module quiet zone.
 */
export function generateQrDataUri(text: string, options: QrOptions = {}): string {
  const svg = generateQrSvg(text, options);
  if (typeof Buffer !== 'undefined') {
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }
  return `data:image/svg+xml;utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Decodes a 2D boolean QR matrix using jsQR.
 */
export function decodeQrMatrix(matrix: boolean[][]): string {
  const size = matrix.length;
  const margin = 4;
  const scale = 8;
  const total = size + margin * 2;
  const w = total * scale;
  const rgba = new Uint8ClampedArray(w * w * 4).fill(255);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) {
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const idx = (((r + margin) * scale + dy) * w + ((c + margin) * scale + dx)) * 4;
            rgba[idx] = 0;
            rgba[idx + 1] = 0;
            rgba[idx + 2] = 0;
          }
        }
      }
    }
  }

  const res = jsQR(rgba, w, w);
  if (!res || !res.data) {
    throw new Error('jsQR could not decode QR matrix.');
  }
  return res.data;
}

/**
 * Decodes an SVG string QR code using jsQR.
 * Handles both plain and branded QR SVGs.
 */
export function decodeQrSvg(svgString: string): string {
  const vbMatch = svgString.match(/viewBox="0 0 ([0-9.]+) \1"/);
  const size = vbMatch ? parseFloat(vbMatch[1]) : 120;
  const renderW = 320;
  const scale = renderW / size;
  const rgba = new Uint8ClampedArray(renderW * renderW * 4).fill(255);

  const rectRegex = /<rect\s+([^>]+)>/g;
  let match: RegExpExecArray | null;

  while ((match = rectRegex.exec(svgString)) !== null) {
    const attrs = match[1];
    // Skip full background rect or white center badge rects
    if (attrs.includes('fill="#ffffff"') || attrs.includes('fill="white"')) {
      continue;
    }
    const xMatch = attrs.match(/x="([0-9.]+)"/);
    const yMatch = attrs.match(/y="([0-9.]+)"/);
    const wMatch = attrs.match(/width="([0-9.]+)"/);
    const hMatch = attrs.match(/height="([0-9.]+)"/);
    if (!xMatch || !yMatch || !wMatch || !hMatch) continue;

    const rx = parseFloat(xMatch[1]) * scale;
    const ry = parseFloat(yMatch[1]) * scale;
    const rw = parseFloat(wMatch[1]) * scale;
    const rh = parseFloat(hMatch[1]) * scale;

    const startX = Math.round(rx);
    const endX = Math.min(renderW, Math.round(rx + rw));
    const startY = Math.round(ry);
    const endY = Math.min(renderW, Math.round(ry + rh));

    for (let y = startY; y < endY; y++) {
      for (let x = startX; x < endX; x++) {
        const idx = (y * renderW + x) * 4;
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
      }
    }
  }

  const code = jsQR(rgba, renderW, renderW);
  if (!code || !code.data) {
    throw new Error('jsQR could not decode SVG QR code.');
  }
  return code.data;
}

/**
 * Decodes a QR code Data URI (SVG or PNG base64) into its underlying payload.
 */
export function decodeQrDataUri(dataUri: string): string {
  if (dataUri.startsWith('data:image/svg+xml;base64,')) {
    const b64 = dataUri.slice('data:image/svg+xml;base64,'.length);
    const svg = Buffer.from(b64, 'base64').toString('utf-8');
    return decodeQrSvg(svg);
  } else if (dataUri.startsWith('data:image/svg+xml;utf-8,')) {
    const raw = dataUri.slice('data:image/svg+xml;utf-8,'.length);
    return decodeQrSvg(decodeURIComponent(raw));
  } else if (dataUri.startsWith('data:image/png;base64,')) {
    // Handle PNG Data URI via pngjs + jsQR
    try {
      const { PNG } = eval('require')('pngjs');
      const b64 = dataUri.slice('data:image/png;base64,'.length);
      const buf = Buffer.from(b64, 'base64');
      const parsed = PNG.sync.read(buf);
      const code = jsQR(new Uint8ClampedArray(parsed.data), parsed.width, parsed.height);
      if (!code || !code.data) {
        throw new Error('jsQR could not decode PNG QR code.');
      }
      return code.data;
    } catch (e: any) {
      throw new Error(`PNG QR decode error: ${e.message || String(e)}`);
    }
  } else {
    throw new Error('Unsupported QR Data URI format for decoding.');
  }
}
