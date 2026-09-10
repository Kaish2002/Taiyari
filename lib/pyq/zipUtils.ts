import * as zlib from 'zlib';

export interface ZipEntry {
  path: string;
  data: Buffer;
  size: number;
}

export interface ZipOptions {
  maxArchiveSize?: number; // default 25MB
  maxUncompressedTotal?: number; // default 50MB
  maxSingleFileSize?: number; // default 10MB
  maxFileCount?: number; // default 200
  allowedExtensions?: string[];
}

const DEFAULT_OPTIONS: Required<ZipOptions> = {
  maxArchiveSize: 25 * 1024 * 1024, // 25 MB
  maxUncompressedTotal: 50 * 1024 * 1024, // 50 MB
  maxSingleFileSize: 10 * 1024 * 1024, // 10 MB
  maxFileCount: 200,
  // SVG removed for security: safe raster formats only
  allowedExtensions: [
    '.json',
    '.csv',
    '.png',
    '.jpg',
    '.jpeg',
    '.webp',
    '.gif',
    '.txt',
  ],
};

/**
 * Validates a file path against path traversal attacks.
 * Rejects:
 * - directory traversal (..)
 * - absolute paths (/ or \)
 * - Windows drive letters (C:)
 * - null bytes or control characters
 */
export function sanitizeZipEntryPath(rawPath: string): string {
  if (!rawPath || typeof rawPath !== 'string') {
    throw new Error('Invalid or empty filename in ZIP archive.');
  }

  // Reject null bytes or control characters
  if (/[\x00-\x1f]/.test(rawPath)) {
    throw new Error(`Suspicious control characters detected in path: "${rawPath}"`);
  }

  // Normalize backslashes to forward slashes
  let clean = rawPath.replace(/\\/g, '/').trim();

  // Reject drive letters like C:
  if (/^[a-zA-Z]:/.test(clean)) {
    throw new Error(`Absolute drive path detected in ZIP entry: "${rawPath}". Path traversal blocked.`);
  }

  // Reject absolute paths
  if (clean.startsWith('/') || rawPath.startsWith('/') || rawPath.startsWith('\\')) {
    throw new Error(`Absolute path detected in ZIP entry: "${rawPath}". Path traversal blocked.`);
  }

  // Strip leading ./
  clean = clean.replace(/^\.\//, '');

  // Split parts and verify no '..' or empty/dot segments escaping root
  const parts = clean.split('/');
  for (const part of parts) {
    if (part === '..') {
      throw new Error(`Directory traversal attempt ("..") detected in ZIP entry: "${rawPath}". Path traversal blocked.`);
    }
  }

  return clean;
}

/**
 * Checks if the entry has an allowed file extension.
 */
export function isAllowedExtension(filePath: string, allowedExtensions: string[]): boolean {
  const lower = filePath.toLowerCase();
  // Directories ending in slash are ignored elsewhere
  if (lower.endsWith('/')) return true;
  return allowedExtensions.some((ext) => lower.endsWith(ext));
}

/**
 * Safely parses a ZIP archive buffer.
 * Enforces strict zip-bomb limits, traversal guards, bounds checks,
 * encryption checks, ZIP64 rejection, and allowed raster extensions.
 */
export function parseZipArchive(
  buf: Buffer,
  options?: ZipOptions
): Map<string, Buffer> {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  if (!buf || !Buffer.isBuffer(buf)) {
    throw new Error('Invalid ZIP buffer provided.');
  }

  if (buf.length < 22) {
    throw new Error('Buffer is too small to be a valid ZIP archive.');
  }

  if (buf.length > opts.maxArchiveSize) {
    throw new Error(
      `ZIP file size (${(buf.length / (1024 * 1024)).toFixed(1)}MB) exceeds maximum allowed upload size (${opts.maxArchiveSize / (1024 * 1024)}MB).`
    );
  }

  // 1. Locate End of Central Directory (EOCD) signature (0x06054b50) searching backwards
  let eocdOffset = -1;
  const minSearch = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minSearch; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    throw new Error('Not a valid ZIP archive: End of Central Directory record not found.');
  }

  // Check for ZIP64 signatures (0x07064b50 or 0x06064b50) in the vicinity of EOCD
  for (let i = Math.max(0, eocdOffset - 100); i < eocdOffset; i++) {
    const sig = buf.readUInt32LE(i);
    if (sig === 0x07064b50 || sig === 0x06064b50) {
      throw new Error('ZIP64 format is not supported. Standard ZIP archives only.');
    }
  }

  const diskNumber = buf.readUInt16LE(eocdOffset + 4);
  const cdStartDisk = buf.readUInt16LE(eocdOffset + 6);
  if (diskNumber !== 0 || cdStartDisk !== 0) {
    throw new Error('Multi-disk spanned ZIP archives are not supported.');
  }

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdSize = buf.readUInt32LE(eocdOffset + 12);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);

  // Check for ZIP64 overflow markers (0xffff or 0xffffffff)
  if (totalEntries === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    throw new Error('ZIP64 format is not supported. Standard ZIP archives only.');
  }

  if (totalEntries > opts.maxFileCount) {
    throw new Error(
      `ZIP archive contains ${totalEntries} files, exceeding limit of ${opts.maxFileCount} entries.`
    );
  }

  if (cdOffset + cdSize > eocdOffset || cdOffset > buf.length) {
    throw new Error('Corrupted ZIP archive: Central directory extends beyond archive boundary.');
  }

  const extracted = new Map<string, Buffer>();
  let totalDecompressedBytes = 0;
  let curr = cdOffset;

  for (let i = 0; i < totalEntries; i++) {
    if (curr + 46 > buf.length || buf.readUInt32LE(curr) !== 0x02014b50) {
      throw new Error(`Corrupted Central Directory header at entry ${i + 1}.`);
    }

    const flags = buf.readUInt16LE(curr + 8);
    const method = buf.readUInt16LE(curr + 10);
    const crc = buf.readUInt32LE(curr + 16);
    const compSize = buf.readUInt32LE(curr + 20);
    const uncompSize = buf.readUInt32LE(curr + 24);
    const nameLen = buf.readUInt16LE(curr + 28);
    const extraLen = buf.readUInt16LE(curr + 30);
    const commentLen = buf.readUInt16LE(curr + 32);
    const localOffset = buf.readUInt32LE(curr + 42);

    // 1. Encrypted ZIP rejection (Bit 0 of general purpose flags)
    if ((flags & 0x0001) !== 0) {
      throw new Error('Encrypted ZIP archives are not supported for security reasons.');
    }

    // 2. Unsupported compression method rejection
    if (method !== 0 && method !== 8) {
      throw new Error(
        `Unsupported compression method (${method}). Only Stored (0) and Deflate (8) are supported.`
      );
    }

    // 3. Central directory entry bounds
    if (curr + 46 + nameLen + extraLen + commentLen > buf.length) {
      throw new Error(`Truncated Central Directory header at entry ${i + 1}.`);
    }

    const rawName = buf.toString('utf-8', curr + 46, curr + 46 + nameLen);
    curr += 46 + nameLen + extraLen + commentLen;

    // Skip directories
    if (rawName.endsWith('/') || rawName.endsWith('\\')) {
      continue;
    }

    // Path traversal sanitize
    const sanitizedName = sanitizeZipEntryPath(rawName);

    // 4. Duplicate filename rejection
    if (extracted.has(sanitizedName)) {
      throw new Error(`Duplicate file entry detected in ZIP: "${sanitizedName}". Duplicate files are blocked.`);
    }

    // Extension check (Safe raster only)
    if (!isAllowedExtension(sanitizedName, opts.allowedExtensions)) {
      throw new Error(
        `Unsupported file type in ZIP: "${sanitizedName}". Only ${opts.allowedExtensions.join(', ')} are permitted.`
      );
    }

    // Single file limit check
    if (uncompSize > opts.maxSingleFileSize) {
      throw new Error(
        `File "${sanitizedName}" uncompressed size (${(uncompSize / (1024 * 1024)).toFixed(1)}MB) exceeds limit of ${opts.maxSingleFileSize / (1024 * 1024)}MB.`
      );
    }

    // Pre-check cumulative size to prevent zip bombs
    if (totalDecompressedBytes + uncompSize > opts.maxUncompressedTotal) {
      throw new Error(
        `ZIP total uncompressed size exceeds limit of ${opts.maxUncompressedTotal / (1024 * 1024)}MB. Possible ZIP bomb blocked.`
      );
    }

    // 5. Compression ratio check (Ratio > 100:1 for large files indicates a zip bomb)
    if (compSize > 0 && uncompSize / compSize > 100 && uncompSize > 1024 * 1024) {
      throw new Error(
        `Excessive compression ratio (${Math.round(uncompSize / compSize)}:1) detected in "${sanitizedName}". Potential ZIP bomb blocked.`
      );
    }

    // 6. Local Header Bounds & Offset Validation
    if (localOffset < 0 || localOffset + 30 > buf.length) {
      throw new Error(`Malformed local header offset for entry "${sanitizedName}".`);
    }

    if (buf.readUInt32LE(localOffset) !== 0x04034b50) {
      throw new Error(`Corrupted Local File Header signature for entry "${sanitizedName}".`);
    }

    const localFlags = buf.readUInt16LE(localOffset + 6);
    if ((localFlags & 0x0001) !== 0) {
      throw new Error('Encrypted local header detected. Encrypted files are not supported.');
    }

    const localNameLen = buf.readUInt16LE(localOffset + 26);
    const localExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;

    if (dataStart + compSize > buf.length) {
      throw new Error(`Compressed stream for "${sanitizedName}" extends beyond archive boundary.`);
    }

    const compData = buf.subarray(dataStart, dataStart + compSize);
    let uncompData: Buffer;

    if (method === 0) {
      // Stored (no compression)
      uncompData = Buffer.from(compData);
    } else if (method === 8) {
      // Deflate
      try {
        uncompData = zlib.inflateRawSync(compData);
      } catch (err: any) {
        throw new Error(`Failed to decompress file "${sanitizedName}": ${err.message}`);
      }
    } else {
      throw new Error(`Unsupported compression method (${method}) for file "${sanitizedName}".`);
    }

    // Verify uncompressed size matches header
    if (uncompData.length !== uncompSize) {
      throw new Error(
        `Size mismatch for "${sanitizedName}": expected ${uncompSize} bytes, decompressed ${uncompData.length} bytes.`
      );
    }

    // Verify CRC32 if provided
    if (crc !== 0) {
      const computedCrc = zlib.crc32(uncompData);
      if (computedCrc !== crc) {
        throw new Error(`CRC32 checksum mismatch for "${sanitizedName}". File may be corrupted.`);
      }
    }

    totalDecompressedBytes += uncompData.length;
    extracted.set(sanitizedName, uncompData);
  }

  return extracted;
}

/**
 * Creates a valid ZIP archive buffer from a list of files.
 */
export function createZipArchive(files: { path: string; data: Buffer | string }[]): Buffer {
  const localHeaders: Buffer[] = [];
  const centralHeaders: Buffer[] = [];
  let offset = 0;

  for (const f of files) {
    const dataBuf = Buffer.isBuffer(f.data) ? f.data : Buffer.from(f.data, 'utf-8');
    const pathBuf = Buffer.from(f.path.replace(/\\/g, '/'));
    const crc = zlib.crc32(dataBuf);
    const compressed = zlib.deflateRawSync(dataBuf);
    const compSize = compressed.length;
    const uncompSize = dataBuf.length;

    // Local file header (30 bytes + filename)
    const lh = Buffer.alloc(30 + pathBuf.length);
    lh.writeUInt32LE(0x04034b50, 0); // signature
    lh.writeUInt16LE(20, 4); // version needed (2.0)
    lh.writeUInt16LE(0, 6); // flags
    lh.writeUInt16LE(8, 8); // method (deflate)
    lh.writeUInt16LE(0, 10); // mod time
    lh.writeUInt16LE(0, 12); // mod date
    lh.writeUInt32LE(crc, 14); // crc32
    lh.writeUInt32LE(compSize, 18); // comp size
    lh.writeUInt32LE(uncompSize, 22); // uncomp size
    lh.writeUInt16LE(pathBuf.length, 26); // name length
    lh.writeUInt16LE(0, 28); // extra length
    pathBuf.copy(lh, 30);

    localHeaders.push(lh, compressed);

    // Central directory header (46 bytes + filename)
    const ch = Buffer.alloc(46 + pathBuf.length);
    ch.writeUInt32LE(0x02014b50, 0); // signature
    ch.writeUInt16LE(20, 4); // version made by
    ch.writeUInt16LE(20, 6); // version needed
    ch.writeUInt16LE(0, 8); // flags
    ch.writeUInt16LE(8, 10); // method (deflate)
    ch.writeUInt16LE(0, 12); // mod time
    ch.writeUInt16LE(0, 14); // mod date
    ch.writeUInt32LE(crc, 16); // crc32
    ch.writeUInt32LE(compSize, 20); // comp size
    ch.writeUInt32LE(uncompSize, 24); // uncomp size
    ch.writeUInt16LE(pathBuf.length, 28); // name length
    ch.writeUInt16LE(0, 30); // extra length
    ch.writeUInt16LE(0, 32); // comment length
    ch.writeUInt16LE(0, 34); // disk num
    ch.writeUInt16LE(0, 36); // int attr
    ch.writeUInt32LE(0, 38); // ext attr
    ch.writeUInt32LE(offset, 42); // local header offset
    pathBuf.copy(ch, 46);

    centralHeaders.push(ch);
    offset += lh.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralHeaders);
  const cdSize = centralDir.length;
  const cdOffset = offset;

  // End of Central Directory record (22 bytes)
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // signature
  eocd.writeUInt16LE(0, 4); // disk number
  eocd.writeUInt16LE(0, 6); // cd start disk
  eocd.writeUInt16LE(files.length, 8); // entries on this disk
  eocd.writeUInt16LE(files.length, 10); // total entries
  eocd.writeUInt32LE(cdSize, 12); // cd size
  eocd.writeUInt32LE(cdOffset, 16); // cd offset
  eocd.writeUInt16LE(0, 20); // comment length

  return Buffer.concat([...localHeaders, centralDir, eocd]);
}

// 1x1 transparent PNG buffer for safe sample images
const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/**
 * Generates a valid sample ZIP package for testing and admin download.
 */
export function createSampleZip(): Buffer {
  const sampleJson = {
    paper: {
      exam: 'BPSC',
      year: 2024,
      tier: 'Tier 1',
      shift: 'Shift 1',
      exam_date: '9 September 2024',
    },
    questions: [
      {
        question_number: 1,
        question_text: 'Who is known as the Father of the Indian Constitution?',
        question_text_hi: 'भारतीय संविधान के जनक के रूप में किसे जाना जाता है?',
        question_image: 'images/q001.png',
        options: [
          {
            label: 'A',
            text: 'Mahatma Gandhi',
            text_hi: 'महात्मा गांधी',
            option_image: 'images/q001-a.png',
          },
          {
            label: 'B',
            text: 'B. R. Ambedkar',
            text_hi: 'बी. आर. अम्बेडकर',
            option_image: null,
          },
          {
            label: 'C',
            text: 'Jawaharlal Nehru',
            text_hi: 'जवाहरलाल नेहरू',
            option_image: null,
          },
          {
            label: 'D',
            text: 'Rajendra Prasad',
            text_hi: 'राजेंद्र प्रसाद',
            option_image: null,
          },
        ],
        correct_answer: 'B',
        explanation: 'Dr. B. R. Ambedkar chaired the Drafting Committee of the Constituent Assembly.',
        explanation_hi: 'डॉ. बी. आर. अम्बेडकर ने संविधान सभा की प्रारूप समिति की अध्यक्षता की थी।',
        explanation_image: 'images/q001-explanation.png',
        topic: 'Indian Polity',
        difficulty: 'easy',
      },
    ],
  };

  const samplePng = Buffer.from(SAMPLE_PNG_BASE64, 'base64');

  return createZipArchive([
    { path: 'questions.json', data: JSON.stringify(sampleJson, null, 2) },
    { path: 'images/q001.png', data: samplePng },
    { path: 'images/q001-a.png', data: samplePng },
    { path: 'images/q001-explanation.png', data: samplePng },
  ]);
}
