import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

import { getEmbeddedLogoDataUri, getPdfHeaderTemplate, getPdfFooterTemplate } from './htmlBuilder';

export interface PdfGenerationOptions {
  timeoutMs?: number;
  displayHeaderFooter?: boolean;
  headerTemplate?: string;
  footerTemplate?: string;
  meta?: {
    examName?: string;
    tier?: string;
    year?: number | string;
    shift?: string;
  };
}

export interface ChromiumLaunchConfig {
  executablePath: string;
  args: string[];
  headless: boolean | 'shell';
  defaultViewport?: { width: number; height: number; deviceScaleFactor?: number };
}

/**
 * Discovers the local Chromium/Chrome binary for development environments (macOS, Windows, Linux host).
 * Prioritizes environment variables, then common system install locations.
 */
export function getLocalChromiumExecutablePath(): string {
  const envCandidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    process.env.CHROME_PATH,
    process.env.CHROME_BIN,
    process.env.CHROMIUM_PATH,
  ].filter((p): p is string => Boolean(p && p.trim()));

  for (const candidate of envCandidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  const platform = os.platform();
  const systemCandidates: string[] = [];

  if (platform === 'darwin') {
    systemCandidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      `${os.homedir()}/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`
    );
  } else if (platform === 'win32') {
    systemCandidates.push(
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
    );
  } else if (platform === 'linux') {
    systemCandidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium'
    );
  }

  for (const candidate of systemCandidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    `Local Chromium executable not found on host (${platform}). ` +
      `Please configure the CHROME_PATH or PUPPETEER_EXECUTABLE_PATH environment variable for local development.`
  );
}

// Backward compatibility alias for any existing code
export const getChromiumExecutablePath = getLocalChromiumExecutablePath;

/**
 * Discovers and prepares the Chromium launch configuration.
 * - In Vercel / serverless / Linux containers: uses bundled @sparticuz/chromium
 * - In local dev (macOS/Windows): uses local browser executable
 */
export async function getChromiumLaunchConfig(): Promise<ChromiumLaunchConfig> {
  // 1. Explicit valid executable path override (if provided and file exists)
  const envPath = process.env.PUPPETEER_EXECUTABLE_PATH || process.env.CHROME_PATH || process.env.CHROME_BIN;
  if (envPath && fs.existsSync(envPath)) {
    return {
      executablePath: envPath,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--font-render-hinting=none',
      ],
      headless: true,
      defaultViewport: { width: 1200, height: 800 },
    };
  }

  // 2. Serverless / Linux / Production (e.g. Vercel, AWS Lambda, Linux containers)
  const isServerlessOrLinux = Boolean(
    process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT ||
    os.platform() === 'linux'
  );

  if (isServerlessOrLinux) {
    const chromiumModule = await import('@sparticuz/chromium');
    const chromium = (chromiumModule as any).default || chromiumModule;

    // Register bundled Devanagari font if present in /fonts
    try {
      const fontPath = path.join(process.cwd(), 'fonts', 'NotoSansDevanagari-Regular.ttf');
      if (fs.existsSync(fontPath)) {
        await chromium.font(fontPath);
      }
    } catch (fontErr) {
      console.warn('[pdfGenerator] Non-blocking font registration warning:', fontErr);
    }

    const execPath = await chromium.executablePath();
    return {
      executablePath: execPath,
      args: chromium.args,
      headless: chromium.headless,
      defaultViewport: chromium.defaultViewport,
    };
  }

  // 3. Local Development (macOS / Windows / developer host)
  const localExecPath = getLocalChromiumExecutablePath();
  return {
    executablePath: localExecPath,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--font-render-hinting=none',
    ],
    headless: true,
    defaultViewport: { width: 1200, height: 800 },
  };
}

/**
 * Generates a clean, filesystem-safe filename from exam metadata
 */
export function generatePdfFilename(meta: {
  examName: string;
  tier?: string;
  year?: number | string;
  examDate?: string;
  shift?: string;
  paperType?: string;
}): string {
  const sanitize = (str: string = '') =>
    str
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const parts = [
    sanitize(meta.examName),
    meta.tier ? sanitize(meta.tier) : '',
    meta.year ? String(meta.year) : '',
    meta.examDate ? sanitize(meta.examDate) : '',
    meta.shift ? sanitize(meta.shift) : '',
    sanitize(meta.paperType || 'Solved Paper'),
  ].filter(Boolean);

  const base = parts.join('-').replace(/-+/g, '-');
  return `${base || 'Taiyari-Solved-Paper'}.pdf`;
}

/**
 * Compiles a self-contained HTML document string into a production A4 PDF buffer
 * using puppeteer-core and serverless @sparticuz/chromium.
 */
export async function generatePdfFromHtml(
  htmlContent: string,
  options: PdfGenerationOptions = {}
): Promise<Buffer> {
  const { timeoutMs = 60000, displayHeaderFooter = true } = options;
  const config = await getChromiumLaunchConfig();

  const puppeteerModule = await import('puppeteer-core');
  const puppeteer = (puppeteerModule as any).default || puppeteerModule;

  const browser = await puppeteer.launch({
    executablePath: config.executablePath,
    args: config.args,
    headless: config.headless,
    defaultViewport: config.defaultViewport,
  });

  try {
    const page = await browser.newPage();

    // Configure timeouts
    page.setDefaultTimeout(timeoutMs);
    page.setDefaultNavigationTimeout(timeoutMs);

    // Load HTML document string and wait for DOM layout and fonts
    await page.setContent(htmlContent, {
      waitUntil: 'domcontentloaded',
      timeout: timeoutMs,
    });

    // Ensure document fonts have completed layout
    try {
      await page.evaluateHandle('document.fonts.ready');
    } catch {
      // Non-blocking if fonts.ready is unsupported in specific test mock
    }

    // Build Header/Footer templates
    let headerTemplate = options.headerTemplate;
    let footerTemplate = options.footerTemplate;

    if (!headerTemplate && displayHeaderFooter) {
      let meta = options.meta;
      if (!meta) {
        // Extract title from HTML title tag if available
        const titleMatch = htmlContent.match(/<title>([^<]+)<\/title>/i);
        const titleText = titleMatch ? titleMatch[1].split('—')[0].trim() : 'Previous Year Paper';
        meta = { examName: titleText };
      }
      headerTemplate = getPdfHeaderTemplate(meta);
    }

    if (!footerTemplate && displayHeaderFooter) {
      footerTemplate = getPdfFooterTemplate();
    }

    // Generate commercial-grade A4 PDF buffer with native header/footer pagination
    const uint8Pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: Boolean(displayHeaderFooter),
      headerTemplate: headerTemplate || '<div></div>',
      footerTemplate: footerTemplate || '<div></div>',
      margin: {
        top: '16mm',
        right: '12mm',
        bottom: '14mm',
        left: '12mm',
      },
      timeout: timeoutMs,
    });

    const pdfBuffer = Buffer.from(uint8Pdf);

    if (!pdfBuffer || pdfBuffer.length === 0) {
      throw new Error('PDF generator produced an empty buffer (0 bytes).');
    }

    return pdfBuffer;
  } finally {
    try {
      await browser.close();
    } catch (closeErr) {
      console.warn('[pdfGenerator] Warning during browser cleanup:', closeErr);
    }
  }
}
