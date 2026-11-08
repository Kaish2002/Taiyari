/**
 * Authoritative Server-Side Request Forgery (SSRF) validation helper.
 *
 * Blocks:
 * - Non-https protocols
 * - Loopback addresses (localhost, 127.0.0.0/8, 0.0.0.0)
 * - Private IPv4 ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16)
 * - Link-local / Cloud metadata service (169.254.0.0/16, metadata.google.internal)
 * - Multicast and reserved ranges (224.0.0.0/4)
 * - Local / internal domain names (.local, .internal, .lan, .corp)
 * - IPv6 loopback (::1), unspecified (::), link-local (fe80::/10), unique-local (fc00::/7)
 */

export function isSafeExternalUrl(rawUrl: string): { safe: boolean; reason?: string } {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { safe: false, reason: 'Empty or invalid URL.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { safe: false, reason: 'Invalid URL structure.' };
  }

  if (parsed.protocol !== 'https:') {
    return { safe: false, reason: `Disallowed protocol "${parsed.protocol}". Only secure HTTPS image URLs are permitted.` };
  }

  const hostname = parsed.hostname.toLowerCase().trim();

  // Rejection of localhost and internal names
  if (
    hostname === 'localhost' ||
    hostname === 'metadata.google.internal' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.lan') ||
    hostname.endsWith('.corp')
  ) {
    return { safe: false, reason: `Access to internal host "${hostname}" is blocked (SSRF guard).` };
  }

  // IPv4 Checks
  const ipv4Match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [_, a, b, c, d] = ipv4Match.map(Number);
    if ([a, b, c, d].some((octet) => octet < 0 || octet > 255)) {
      return { safe: false, reason: 'Invalid IPv4 address.' };
    }

    // 127.0.0.0/8 (Loopback)
    if (a === 127) return { safe: false, reason: 'Loopback IP addresses (127.x.x.x) are blocked.' };
    // 0.0.0.0 (Broadcast/Default)
    if (a === 0) return { safe: false, reason: 'Zero/unspecified network addresses are blocked.' };
    // 10.0.0.0/8 (Private)
    if (a === 10) return { safe: false, reason: 'Private IP space (10.x.x.x) is blocked.' };
    // 172.16.0.0/12 (Private)
    if (a === 172 && b >= 16 && b <= 31) return { safe: false, reason: 'Private IP space (172.16-31.x.x) is blocked.' };
    // 192.168.0.0/16 (Private)
    if (a === 192 && b === 168) return { safe: false, reason: 'Private IP space (192.168.x.x) is blocked.' };
    // 169.254.0.0/16 (Link-local / cloud metadata)
    if (a === 169 && b === 254) return { safe: false, reason: 'Cloud metadata / Link-local address (169.254.x.x) is blocked.' };
    // 224.0.0.0/4 (Multicast)
    if (a >= 224) return { safe: false, reason: 'Multicast or reserved IP range is blocked.' };
  }

  // IPv6 Checks
  if (hostname.startsWith('[') && hostname.endsWith(']')) {
    const v6 = hostname.slice(1, -1).toLowerCase();
    if (v6 === '::1' || v6 === '0:0:0:0:0:0:0:1' || v6 === '::') {
      return { safe: false, reason: 'IPv6 loopback/unspecified addresses are blocked.' };
    }
    if (v6.startsWith('fe80:') || v6.startsWith('fe9') || v6.startsWith('fea') || v6.startsWith('feb')) {
      return { safe: false, reason: 'IPv6 link-local addresses are blocked.' };
    }
    if (v6.startsWith('fc') || v6.startsWith('fd')) {
      return { safe: false, reason: 'IPv6 unique-local addresses are blocked.' };
    }
  }

  return { safe: true };
}
