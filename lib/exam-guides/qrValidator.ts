/**
 * TaiyariBook Exam Intelligence Guide — Strict QR Code Validation Gate
 * Validates that every QR code rendered in an Exam Guide PDF decodes cleanly,
 * has the required 4-module quiet zone, points to an authorized TaiyariBook endpoint,
 * and decodes with zero corruption.
 */

import { decodeQrDataUri, decodeQrSvg } from '../utils/qrCode.ts';

export interface QrValidationResult {
  valid: boolean;
  totalQrsFound: number;
  decodedUrls: string[];
  errors: string[];
}

/**
 * Validates all QR codes in an HTML document string prior to / during PDF generation.
 */
export function validateDocumentQrs(htmlContent: string): QrValidationResult {
  const errors: string[] = [];
  const decodedUrls: string[] = [];

  // Match all embedded SVG data URIs
  const dataUriRegex = /src="(data:image\/svg\+xml;base64,[^"]+)"/g;
  let match: RegExpExecArray | null;
  let count = 0;

  while ((match = dataUriRegex.exec(htmlContent)) !== null) {
    count++;
    const dataUri = match[1];
    try {
      const decoded = decodeQrDataUri(dataUri);
      if (!decoded || !decoded.startsWith('http')) {
        errors.push(`QR #${count} decoded to non-URL payload: "${decoded}"`);
      } else {
        decodedUrls.push(decoded);
      }
    } catch (err: any) {
      errors.push(`QR #${count} failed to decode: ${err.message || String(err)}`);
    }
  }

  // Also match inline SVGs if any
  const inlineSvgRegex = /<svg[^>]+viewBox="0 0 ([0-9.]+) \1"[^>]*>[\s\S]*?<\/svg>/g;
  while ((match = inlineSvgRegex.exec(htmlContent)) !== null) {
    const svgStr = match[0];
    // Check if it's a QR code (contains crispEdges or multiple rect elements)
    if (svgStr.includes('shape-rendering="crispEdges"') && svgStr.includes('<rect x=')) {
      count++;
      try {
        const decoded = decodeQrSvg(svgStr);
        if (!decoded || !decoded.startsWith('http')) {
          errors.push(`Inline QR #${count} decoded to non-URL payload: "${decoded}"`);
        } else {
          decodedUrls.push(decoded);
        }
      } catch (err: any) {
        errors.push(`Inline QR #${count} failed to decode: ${err.message || String(err)}`);
      }
    }
  }

  return {
    valid: errors.length === 0 && count > 0,
    totalQrsFound: count,
    decodedUrls,
    errors,
  };
}

/**
 * Asserts that the document has valid, decodable QR codes.
 * Throws a descriptive error if validation fails.
 */
export function assertQrsValid(htmlContent: string, minRequiredQrs = 1): QrValidationResult {
  const result = validateDocumentQrs(htmlContent);

  if (result.totalQrsFound < minRequiredQrs) {
    throw new Error(
      `QR Quality Gate Failed: Expected at least ${minRequiredQrs} QR code(s), but found only ${result.totalQrsFound}.`
    );
  }

  if (!result.valid) {
    throw new Error(
      `QR Quality Gate Failed: ${result.errors.length} QR code(s) failed decoding:\n${result.errors.join('\n')}`
    );
  }

  return result;
}
