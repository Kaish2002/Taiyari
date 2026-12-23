/** Pictures the site accepts. SVG is left out on purpose: it can carry scripts. */
const TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};

/** "images/q1.PNG" -> { extension: 'png', mimeType: 'image/png' }. Null for anything that is not a picture. */
export function rasterTypeOf(filename: string): { extension: string; mimeType: string } | null {
  const extension = filename.toLowerCase().split('.').pop() || '';
  return TYPES[extension] ? { extension, mimeType: TYPES[extension] } : null;
}

/** True when the first bytes of the file are really those of the type it claims to be. */
export function matchesRasterMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/gif') {
    const header = buf.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  if (mimeType === 'image/webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}
