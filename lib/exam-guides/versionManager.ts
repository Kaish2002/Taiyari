/**
 * TaiyariBook Exam Intelligence Guide — Version & Slug Management
 *
 * Provides deterministic semver-like versioning (v1.0 -> v1.1 -> v2.0),
 * human-readable slug generation, and idempotency checks.
 */

/**
 * Normalizes a version string into canonical format "v1.0".
 */
export function normalizeVersionString(version: string): string {
  const clean = (version || 'v1.0').trim().toLowerCase();
  const match = clean.match(/^v?(\d+)(?:\.(\d+))?$/);
  if (match) {
    const major = parseInt(match[1], 10);
    const minor = match[2] !== undefined ? parseInt(match[2], 10) : 0;
    return `v${major}.${minor}`;
  }
  return clean.startsWith('v') ? clean : `v${clean}`;
}

/**
 * Parses numeric major and minor numbers from a version string.
 */
export function parseVersionNumbers(version: string): { major: number; minor: number } {
  const match = (version || '').trim().match(/^v?(\d+)(?:\.(\d+))?$/i);
  if (match) {
    return {
      major: parseInt(match[1], 10),
      minor: match[2] !== undefined ? parseInt(match[2], 10) : 0,
    };
  }
  return { major: 1, minor: 0 };
}

/**
 * Computes canonical guide slug from exam slug, year, and version.
 * e.g. ("rrb-ntpc", 2026, "v1.0") -> "rrb-ntpc-2026-v1-0"
 */
export function buildGuideSlug(examSlug: string, examYear: number, version: string): string {
  const normExam = examSlug.toLowerCase().trim().replace(/[^a-z0-9]/g, '-');
  const normVer = normalizeVersionString(version).replace(/[^a-z0-9]/gi, '-').toLowerCase();
  return `${normExam}-${examYear}-${normVer}`;
}

/**
 * Given a list of existing version strings for an exam/year (e.g. ["v1.0", "v1.1"]),
 * computes the next minor version (e.g. "v1.2") or major version ("v2.0").
 */
export function computeNextVersion(
  existingVersions: string[],
  type: 'minor' | 'major' = 'minor'
): string {
  if (!existingVersions || existingVersions.length === 0) {
    return 'v1.0';
  }

  let maxMajor = 1;
  let maxMinor = 0;
  let hasFoundValid = false;

  for (const v of existingVersions) {
    const { major, minor } = parseVersionNumbers(v);
    if (!hasFoundValid) {
      maxMajor = major;
      maxMinor = minor;
      hasFoundValid = true;
    } else if (major > maxMajor) {
      maxMajor = major;
      maxMinor = minor;
    } else if (major === maxMajor && minor > maxMinor) {
      maxMinor = minor;
    }
  }

  if (type === 'major') {
    return `v${maxMajor + 1}.0`;
  }
  return `v${maxMajor}.${maxMinor + 1}`;
}
