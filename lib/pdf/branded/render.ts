import { getChromiumLaunchConfig } from '../pdfGenerator.ts';

/** Lays out branded PYQ HTML into A4 pages and prints it. */
export async function renderBrandedPyqPdf(html: string): Promise<{ pdf: Buffer; pages: number }> {
  const config = await getChromiumLaunchConfig();
  const { default: puppeteer } = await import('puppeteer-core');
  const browser = await puppeteer.launch({ ...config, defaultViewport: { width: 1200, height: 1600 } });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const result = (await page.evaluate('window.layoutPages()')) as { pages: number; oversized: string[] };
    if (result.oversized.length) {
      throw new Error(`Question(s) ${result.oversized.join(', ')} are taller than one column and would be cut off.`);
    }
    const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true });
    return { pdf: Buffer.from(pdf), pages: result.pages };
  } finally {
    await browser.close();
  }
}
