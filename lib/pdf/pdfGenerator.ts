import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { spawn } from 'child_process';
import { randomUUID } from 'crypto';

/**
 * Discovers the Chromium or Google Chrome binary on the current system
 * Prioritizes environment variables (CHROME_PATH, CHROME_BIN, PUPPETEER_EXECUTABLE_PATH)
 * with robust platform fallbacks. Never relies on a hardcoded path.
 */
export function getChromiumExecutablePath(): string {
  // 1. Check user/production configured environment variables
  const envCandidates = [
    process.env.CHROME_PATH,
    process.env.CHROME_BIN,
    process.env.CHROMIUM_PATH,
    process.env.PUPPETEER_EXECUTABLE_PATH,
  ].filter((p): p is string => Boolean(p && p.trim()));

  for (const candidate of envCandidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  // 2. Standard system locations by platform
  const platform = os.platform();
  const systemCandidates: string[] = [];

  if (platform === 'linux') {
    systemCandidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium'
    );
  } else if (platform === 'darwin') {
    systemCandidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      `${os.homedir()}/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`
    );
  } else if (platform === 'win32') {
    systemCandidates.push(
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`
    );
  }

  for (const candidate of systemCandidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    `Chromium executable not found on host (${platform}). ` +
      `Please configure the CHROME_PATH or PUPPETEER_EXECUTABLE_PATH environment variable in your production environment.`
  );
}

export interface PdfGenerationOptions {
  timeoutMs?: number;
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
 * using managed headless Chromium.
 */
export async function generatePdfFromHtml(
  htmlContent: string,
  options: PdfGenerationOptions = {}
): Promise<Buffer> {
  const { timeoutMs = 30000 } = options;
  const chromePath = getChromiumExecutablePath();

  // Create isolated temp workspace for this generation request
  const runId = randomUUID();
  const tmpDir = path.join(os.tmpdir(), `taiyari-pdf-${runId}`);
  await fs.promises.mkdir(tmpDir, { recursive: true });

  const inputHtmlPath = path.join(tmpDir, 'input.html');
  const outputPdfPath = path.join(tmpDir, 'output.pdf');
  const profileDir = path.join(tmpDir, 'chrome-profile');
  await fs.promises.mkdir(profileDir, { recursive: true });

  // Write standalone HTML to disk
  await fs.promises.writeFile(inputHtmlPath, htmlContent, 'utf8');

  // Chromium launch arguments tailored for headless server environments
  const chromeArgs = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--no-pdf-header-footer',
    '--run-all-compositor-stages-before-draw',
    `--user-data-dir=${profileDir}`,
    `--print-to-pdf=${outputPdfPath}`,
    `file://${inputHtmlPath}`,
  ];

  try {
    await new Promise<void>((resolve, reject) => {
      let isSettled = false;
      let stderrBuffer = '';

      const proc = spawn(chromePath, chromeArgs, {
        stdio: ['ignore', 'ignore', 'pipe'],
      });

      if (proc.stderr) {
        proc.stderr.on('data', (data) => {
          stderrBuffer += data.toString();
        });
      }

      // Check periodically if PDF has already been flushed to disk
      const checkInterval = setInterval(async () => {
        try {
          if (fs.existsSync(outputPdfPath)) {
            const stat = await fs.promises.stat(outputPdfPath);
            if (stat.size > 1000) {
              // File is written and non-empty
              cleanupAndResolve();
            }
          }
        } catch {
          // Continue polling
        }
      }, 350);

      const timer = setTimeout(() => {
        if (!isSettled) {
          isSettled = true;
          clearInterval(checkInterval);
          proc.kill('SIGKILL');
          // If file was written despite timeout, succeed
          if (fs.existsSync(outputPdfPath)) {
            resolve();
          } else {
            reject(
              new Error(
                `PDF generation timed out after ${timeoutMs}ms. Chromium stderr: ${stderrBuffer.slice(-400)}`
              )
            );
          }
        }
      }, timeoutMs);

      function cleanupAndResolve() {
        if (isSettled) return;
        isSettled = true;
        clearInterval(checkInterval);
        clearTimeout(timer);
        proc.kill('SIGTERM');
        resolve();
      }

      proc.on('error', (err) => {
        if (isSettled) return;
        isSettled = true;
        clearInterval(checkInterval);
        clearTimeout(timer);
        reject(new Error(`Failed to spawn Chromium process: ${err.message}`));
      });

      proc.on('close', (code) => {
        if (isSettled) return;
        isSettled = true;
        clearInterval(checkInterval);
        clearTimeout(timer);

        if (fs.existsSync(outputPdfPath)) {
          resolve();
        } else {
          reject(
            new Error(
              `Chromium exited with code ${code} without creating PDF. Error details: ${stderrBuffer.slice(-400)}`
            )
          );
        }
      });
    });

    // Verify output PDF
    if (!fs.existsSync(outputPdfPath)) {
      throw new Error('PDF generation completed but output file was not found.');
    }

    const pdfBuffer = await fs.promises.readFile(outputPdfPath);
    if (pdfBuffer.length === 0) {
      throw new Error('Generated PDF buffer is empty (0 bytes).');
    }

    return pdfBuffer;
  } finally {
    // Clean up temporary workspace with a brief delay to ensure Chrome file locks are released
    setTimeout(async () => {
      try {
        if (fs.existsSync(tmpDir)) {
          await fs.promises.rm(tmpDir, { recursive: true, force: true });
        }
      } catch (cleanupErr) {
        // Suppress background lock warnings
      }
    }, 500);
  }
}
