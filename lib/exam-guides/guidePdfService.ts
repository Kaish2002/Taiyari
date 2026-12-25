import { getChromiumLaunchConfig } from '../pdf/pdfGenerator';
import { buildExamGuidePdfHtml } from './examGuidePdfBuilder';
import { ExamGuideData } from './types';
import { getAdminStorageClient } from '../supabase/adminStorageClient';
import { assertQrsValid } from './qrValidator';
import { EXAM_GUIDE_STORAGE_BUCKET } from './storageBucket';

export interface GeneratedPdfResult {
  pdfBuffer: Buffer;
  storagePath: string;
  storageBucket: string;
  fileSize: number;
  pageCount: number;
  filename: string;
}

export { EXAM_GUIDE_STORAGE_BUCKET };

/**
 * Compiles an ExamGuideData structure into a production A4 PDF document
 * and uploads it to the secure Supabase storage bucket.
 */
export async function compileAndStoreExamGuidePdf(
  guide: ExamGuideData,
  options?: { timeoutMs?: number }
): Promise<GeneratedPdfResult> {
  const timeoutMs = options?.timeoutMs || 90000;
  const htmlContent = buildExamGuidePdfHtml(guide);

  // Phase 2.5 Mandatory Quality Gate: Zero-tolerance validation of all document QR codes
  assertQrsValid(htmlContent, 1);
  const config = await getChromiumLaunchConfig();

  const puppeteerModule = await import('puppeteer-core');
  const puppeteer = (puppeteerModule as any).default || puppeteerModule;

  const browser = await puppeteer.launch({
    executablePath: config.executablePath,
    args: [
      ...config.args,
      '--disable-crash-reporter',
      '--disable-breakpad',
      '--no-first-run',
      '--no-default-browser-check',
    ],
    headless: config.headless,
    defaultViewport: config.defaultViewport,
  });

  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(timeoutMs);
    page.setDefaultNavigationTimeout(timeoutMs);

    await page.setContent(htmlContent, {
      waitUntil: 'domcontentloaded',
      timeout: timeoutMs,
    });

    try {
      await page.evaluateHandle('document.fonts.ready');
    } catch {
      // Non-blocking
    }

    // Confirm QR images successfully rendered into Chromium DOM
    const renderedQrCount = await page.evaluate(() => {
      return document.querySelectorAll('img[src^="data:image/svg+xml"]').length;
    });
    if (renderedQrCount === 0) {
      throw new Error('Mandatory QR validation gate failed: Zero QR images found in Chromium DOM.');
    }

    const headerTemplate = `
      <div style="font-family: system-ui, -apple-system, sans-serif; font-size: 7pt; width: 100%; margin: 0 12mm; padding: 0 0 3px 0; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; -webkit-print-color-adjust: exact; color: #64748b; box-sizing: border-box;">
        <div style="display: flex; align-items: center; gap: 6px;">
          <span style="font-weight: 900; color: #4338ca;">TaiyariBook</span>
          <span style="color: #cbd5e1;">•</span>
          <span style="font-weight: 700; color: #0f172a;">${guide.examName}</span>
          <span style="color: #cbd5e1;">•</span>
          <span style="color: #64748b;">${guide.metadata.version}</span>
        </div>
        <div style="font-weight: 700; color: #4338ca; font-size: 6.5pt; text-transform: uppercase;">
          Exam Intelligence Report
        </div>
      </div>
    `;

    const footerTemplate = `
      <div style="font-family: system-ui, -apple-system, sans-serif; font-size: 6.5pt; width: 100%; margin: 0 12mm; padding: 3px 0 0 0; border-top: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; -webkit-print-color-adjust: exact; color: #64748b; box-sizing: border-box;">
        <div>
          <span style="font-weight: 800; color: #4338ca;">TaiyariBook</span>
          <span style="color: #cbd5e1;">|</span>
          <span>Prepare • Practice • Succeed</span>
          <span style="color: #cbd5e1;">•</span>
          <span>www.taiyaribook.com</span>
        </div>
        <div>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
          <span style="color: #cbd5e1;">•</span>
          <span>© 2026 TaiyariBook</span>
        </div>
      </div>
    `;

    const uint8Pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      headerTemplate,
      footerTemplate,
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
      throw new Error('PDF compiler produced empty buffer (0 bytes).');
    }

    // Rough page count or parse from PDF if needed
    // Simple estimation from buffer size or page evaluation
    let pageCount = guide.enabledSections.length > 10 ? 12 : 6;
    try {
      const pageEstimate = await page.evaluate(() => {
        const height = document.body.scrollHeight;
        return Math.max(1, Math.ceil(height / 1122)); // 1122px approx A4 height
      });
      if (pageEstimate > 0) pageCount = pageEstimate;
    } catch {
      // Non-blocking
    }

    const cleanExamSlug = guide.examSlug.replace(/[^a-z0-9_-]/g, '');
    const cleanVersion = guide.metadata.version.replace(/[^a-z0-9._-]/g, '');
    const filename = `${cleanExamSlug}-${guide.metadata.examYear}-${cleanVersion}.pdf`;
    const storagePath = `${cleanExamSlug}/${filename}`;

    // Upload to Supabase Storage
    const adminSupabase = await getAdminStorageClient();
    const { error: uploadErr } = await adminSupabase.storage
      .from(EXAM_GUIDE_STORAGE_BUCKET)
      .upload(storagePath, pdfBuffer, {
        contentType: 'application/pdf',
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadErr) {
      console.warn(`[guidePdfService] Upload to ${EXAM_GUIDE_STORAGE_BUCKET} warning: ${uploadErr.message}. Falling back to 'documents' bucket.`);
      // Fallback to documents bucket if exam-guides bucket was not initialized
      await adminSupabase.storage
        .from('documents')
        .upload(`exam-guides/${storagePath}`, pdfBuffer, {
          contentType: 'application/pdf',
          cacheControl: '3600',
          upsert: true,
        });
    }

    return {
      pdfBuffer,
      storagePath,
      storageBucket: uploadErr ? 'documents' : EXAM_GUIDE_STORAGE_BUCKET,
      fileSize: pdfBuffer.length,
      pageCount,
      filename,
    };
  } finally {
    try {
      await browser.close();
    } catch (closeErr) {
      console.warn('[guidePdfService] Warning during browser cleanup:', closeErr);
    }
  }
}
