import * as fs from 'fs';
import * as path from 'path';
import katex from 'katex';
import { PdfDocumentData, PdfRenderOptions, PdfQuestionItem } from './types';
import { defaultPdfTheme, getPdfGlobalCss } from './theme';
import {
  getWatermarkSvgDataUri,
  DEFAULT_WATERMARK_TEXT,
  DEFAULT_WATERMARK_OPACITY,
  DEFAULT_WATERMARK_ROTATION,
  DEFAULT_WATERMARK_FONT_SIZE,
} from './watermark';

/**
 * Parses markdown bold, LaTeX math equations using KaTeX, and normalizes Indian exam typography
 */
export function formatMathAndText(rawText: string = ''): string {
  if (!rawText) return '';

  // 1. Replace literal escaped newlines with <br/>
  let text = rawText.replace(/\\n/g, '<br/>');

  // 2. Normalize OCR rupee symbols: e.g. "` 550" or "` 5" -> "₹550" or "₹5"
  text = text.replace(/`\s*(\d+)/g, '₹$1');

  // 3. Normalize \( ... \) to $ ... $ and \[ ... \] to $$ ... $$
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, '$$$$1$$$');
  text = text.replace(/\\\(([\s\S]+?)\\\)/g, '$$$1$$');

  // Split by display math $$...$$ and inline math $...$
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\$[^\$\n]+?\$)/g);

  return parts
    .map((part) => {
      // Display math: $$ ... $$
      if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
        const math = part.slice(2, -2).trim();
        try {
          return `<div class="katex-display-wrapper" style="text-align: center; margin: 3px 0;">${katex.renderToString(math, { displayMode: true, throwOnError: false })}</div>`;
        } catch {
          return `<code>${escapeHtml(part)}</code>`;
        }
      }

      // Inline math: $ ... $
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        const math = part.slice(1, -1).trim();
        try {
          return katex.renderToString(math, { displayMode: false, throwOnError: false });
        } catch {
          return `<code>${escapeHtml(part)}</code>`;
        }
      }

      // Regular text: format **bold** and *italic*
      let formatted = escapeHtml(part);
      formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong style="font-weight: 800; color: #0f172a;">$1</strong>');
      formatted = formatted.replace(/\*([^*]+)\*/g, '<em style="font-style: italic;">$1</em>');
      return formatted;
    })
    .join('');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Returns base64 data URI for the Taiyari Book logo
 */
export function getEmbeddedLogoDataUri(): string {
  try {
    const logoPath = path.join(process.cwd(), 'public', 'logo.png');
    if (fs.existsSync(logoPath)) {
      const buffer = fs.readFileSync(logoPath);
      return `data:image/png;base64,${buffer.toString('base64')}`;
    }
  } catch (err) {
    console.warn('Could not read local logo.png for base64 embedding:', err);
  }
  return '/logo.png';
}

/**
 * Returns the Puppeteer print header template with the authentic brand logo, exam title and separator
 */
export function getPdfHeaderTemplate(meta: any, logoDataUri?: string): string {
  const logo = logoDataUri || getEmbeddedLogoDataUri();
  return `
    <div style="font-family: system-ui, -apple-system, 'Plus Jakarta Sans', sans-serif; font-size: 7pt; width: 100%; margin: 0 12mm; padding: 0 0 3px 0; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; -webkit-print-color-adjust: exact; color: #64748b; box-sizing: border-box;">
      <div style="display: flex; align-items: center; gap: 6px;">
        <img src="${logo}" style="height: 14px; width: 14px; border-radius: 50%; object-fit: cover;" />
        <span style="font-weight: 900; color: #4338ca; font-size: 7.5pt; letter-spacing: -0.01em;">Taiyari<span style="color: #312e81;">Book</span></span>
        <span style="color: #cbd5e1;">•</span>
        <span style="font-weight: 700; color: #0f172a;">${escapeHtml(meta.examName)} ${meta.tier ? `· ${escapeHtml(meta.tier)}` : ''} (${meta.year})</span>
        <span style="color: #cbd5e1;">•</span>
        <span style="color: #b45309; font-weight: 700;">${escapeHtml(meta.shift || 'Shift 1')}</span>
      </div>
      <div style="font-weight: 700; color: #4338ca; font-size: 6.5pt; letter-spacing: 0.05em; text-transform: uppercase;">
        Authentic Solved PYQ
      </div>
    </div>
  `;
}

/**
 * Returns the Puppeteer print footer template with pagination
 */
export function getPdfFooterTemplate(): string {
  return `
    <div style="font-family: system-ui, -apple-system, 'Plus Jakarta Sans', sans-serif; font-size: 6.5pt; width: 100%; margin: 0 12mm; padding: 3px 0 0 0; border-top: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; -webkit-print-color-adjust: exact; color: #64748b; box-sizing: border-box;">
      <div style="display: flex; align-items: center; gap: 6px;">
        <span style="font-weight: 800; color: #4338ca;">TaiyariBook</span>
        <span style="color: #cbd5e1;">—</span>
        <span>Prepare Smart. Practice More. Succeed.</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="font-weight: 600; color: #4338ca;">www.taiyaribook.com</span>
        <span style="color: #cbd5e1;">|</span>
        <span style="font-weight: 700; color: #0f172a;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>
    </div>
  `;
}

/**
 * Reads KaTeX CSS file from node_modules for inlining
 */
function getInlineKaTexCss(): string {
  try {
    const katexCssPath = path.join(process.cwd(), 'node_modules', 'katex', 'dist', 'katex.min.css');
    if (fs.existsSync(katexCssPath)) {
      return fs.readFileSync(katexCssPath, 'utf8');
    }
  } catch (err) {
    console.warn('Could not read katex.min.css for inlining:', err);
  }
  return '';
}

let cachedDevanagariCss: string | null = null;

function getInlineDevanagariFontFace(): string {
  if (cachedDevanagariCss !== null) {
    return cachedDevanagariCss;
  }
  try {
    const regularFontPath = path.join(process.cwd(), 'fonts', 'NotoSansDevanagari-Regular.ttf');
    const boldFontPath = path.join(process.cwd(), 'fonts', 'NotoSansDevanagari-Bold.ttf');
    let css = '';

    if (fs.existsSync(regularFontPath)) {
      const regBuf = fs.readFileSync(regularFontPath);
      css += `
        @font-face {
          font-family: 'Noto Sans Devanagari';
          font-style: normal;
          font-weight: 400;
          font-display: swap;
          src: url('data:font/truetype;charset=utf-8;base64,${regBuf.toString('base64')}') format('truetype');
        }
      `;
    }

    if (fs.existsSync(boldFontPath)) {
      const boldBuf = fs.readFileSync(boldFontPath);
      css += `
        @font-face {
          font-family: 'Noto Sans Devanagari';
          font-style: normal;
          font-weight: 700;
          font-display: swap;
          src: url('data:font/truetype;charset=utf-8;base64,${boldBuf.toString('base64')}') format('truetype');
        }
      `;
    }

    cachedDevanagariCss = css;
    return css;
  } catch (err) {
    console.warn('Could not read local Devanagari fonts for inlining:', err);
    cachedDevanagariCss = '';
    return '';
  }
}

/**
 * Builds a 100% standalone, self-contained commercial A4 HTML document
 */
export function buildStandalonePdfHtml(data: PdfDocumentData, options: PdfRenderOptions = {}): string {
  const {
    includeExplanations = true,
    includeAnswerKey = true,
    includeWatermark = true,
    watermarkText = DEFAULT_WATERMARK_TEXT,
    watermarkOpacity = DEFAULT_WATERMARK_OPACITY,
    watermarkRotation = DEFAULT_WATERMARK_ROTATION,
    watermarkFontSize = DEFAULT_WATERMARK_FONT_SIZE,
  } = options;

  const { meta, sections } = data;
  const theme = defaultPdfTheme;
  const logoDataUri = getEmbeddedLogoDataUri();
  const katexCss = getInlineKaTexCss();
  const devanagariCss = getInlineDevanagariFontFace();
  const globalCss = getPdfGlobalCss(theme);

  // Flatten all questions for the Answer Key
  const allQuestions = sections.flatMap((sec) => sec.questions);

  // 1. Render Subtle Repeating Watermark Layer (Behind content)
  const watermarkSvgDataUri = includeWatermark
    ? getWatermarkSvgDataUri({
        text: watermarkText,
        opacity: watermarkOpacity,
        rotation: watermarkRotation,
        fontSize: watermarkFontSize,
      })
    : '';

  const watermarkHtml = includeWatermark
    ? `<div class="pdf-watermark-layer" aria-hidden="true" style="background-image: url('${watermarkSvgDataUri}');"></div>`
    : '';

  // 2. Render Page 1: Cover Page
  const coverHtml = `
    <div class="pdf-cover-page page-break-after" style="box-sizing: border-box; border: 2px solid ${theme.colors.brandDark}; border-radius: 4px; padding: 12mm 10mm 10mm 10mm; background-color: #ffffff; position: relative;">
      <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid ${theme.colors.brandPrimary}; padding-bottom: 10px; margin-bottom: 20px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <img src="${logoDataUri}" alt="Taiyari Book Logo" style="height: 38px; width: 38px; border-radius: 50%; object-fit: cover;" />
          <div>
            <div style="font-size: 15pt; font-weight: 900; letter-spacing: 0.02em; color: ${theme.colors.navyPrimary}; line-height: 1.1;">
              ${theme.brandName}
            </div>
            <div style="font-size: 7pt; font-weight: 700; color: ${theme.colors.brandPrimary}; letter-spacing: 0.12em; text-transform: uppercase;">
              Authentic Exam Preparation
            </div>
          </div>
        </div>

        <div style="background-color: ${theme.colors.brandLight}; border: 1.5px solid ${theme.colors.brandPrimary}; border-radius: 6px; padding: 5px 12px; text-align: center;">
          <div style="font-size: 8pt; font-weight: 900; letter-spacing: 0.12em; color: ${theme.colors.brandDark}; text-transform: uppercase;">
            ${escapeHtml(meta.paperType || 'SOLVED PAPER')}
          </div>
          <div style="font-size: 6pt; font-weight: 700; color: ${theme.colors.slateMuted}; text-transform: uppercase;">
            Official Verified Key
          </div>
        </div>
      </div>

      <!-- Center Metadata -->
      <div style="text-align: center; margin-top: 20px; margin-bottom: 20px;">
        <div style="display: inline-block; font-size: 8pt; font-weight: 800; letter-spacing: 0.15em; text-transform: uppercase; color: ${theme.colors.saffronAccent}; background-color: ${theme.colors.saffronBg}; padding: 3px 12px; border-radius: 16px; margin-bottom: 10px; border: 1px solid ${theme.colors.saffronAccent}33;">
          Previous Year Question Paper
        </div>

        <h1 style="font-size: 28pt; font-weight: 900; color: ${theme.colors.navyPrimary}; margin: 0 0 4px 0; line-height: 1.1; letter-spacing: -0.02em;">
          ${escapeHtml(meta.examName)}
        </h1>

        ${meta.tier ? `<div style="font-size: 16pt; font-weight: 800; color: ${theme.colors.brandPrimary}; margin-bottom: 8px; letter-spacing: 0.04em; text-transform: uppercase;">${escapeHtml(meta.tier)}</div>` : ''}

        <div style="font-size: 20pt; font-weight: 900; color: ${theme.colors.navyDark}; margin-bottom: 12px;">
          ${meta.year}
        </div>

        ${(meta.examDate || meta.shift) ? `
          <div style="display: inline-flex; align-items: center; gap: 8px; font-size: 10pt; font-weight: 700; color: ${theme.colors.slateHeader}; background-color: #f8fafc; border: 1px solid ${theme.colors.cardBorder}; padding: 6px 18px; border-radius: 6px;">
            ${meta.examDate ? `<span>${escapeHtml(meta.examDate)}</span>` : ''}
            ${meta.examDate && meta.shift ? `<span>•</span>` : ''}
            ${meta.shift ? `<span style="color: ${theme.colors.brandPrimary};">${escapeHtml(meta.shift)}</span>` : ''}
          </div>
        ` : ''}
      </div>

      <!-- Stats Grid -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 22px; margin-bottom: 22px;">
        <div style="background-color: #f8fafc; border: 1px solid ${theme.colors.cardBorder}; border-radius: 6px; padding: 10px; text-align: center;">
          <div style="font-size: 14pt; font-weight: 900; color: ${theme.colors.navyPrimary};">${meta.totalQuestions}</div>
          <div style="font-size: 7pt; font-weight: 700; color: ${theme.colors.slateMuted}; text-transform: uppercase;">Questions</div>
        </div>
        <div style="background-color: #f8fafc; border: 1px solid ${theme.colors.cardBorder}; border-radius: 6px; padding: 10px; text-align: center;">
          <div style="font-size: 14pt; font-weight: 900; color: ${theme.colors.navyPrimary};">${meta.durationMinutes}m</div>
          <div style="font-size: 7pt; font-weight: 700; color: ${theme.colors.slateMuted}; text-transform: uppercase;">Duration</div>
        </div>
        <div style="background-color: #f8fafc; border: 1px solid ${theme.colors.cardBorder}; border-radius: 6px; padding: 10px; text-align: center;">
          <div style="font-size: 14pt; font-weight: 900; color: ${theme.colors.navyPrimary};">${meta.totalMarks}</div>
          <div style="font-size: 7pt; font-weight: 700; color: ${theme.colors.slateMuted}; text-transform: uppercase;">Total Marks</div>
        </div>
        <div style="background-color: #f8fafc; border: 1px solid ${theme.colors.cardBorder}; border-radius: 6px; padding: 10px; text-align: center;">
          <div style="font-size: 14pt; font-weight: 900; color: ${theme.colors.saffronAccent};">-${meta.negativeMarks}</div>
          <div style="font-size: 7pt; font-weight: 700; color: ${theme.colors.slateMuted}; text-transform: uppercase;">Neg. Marking</div>
        </div>
      </div>

      <!-- Features Box -->
      <div style="background-color: #ffffff; border: 1px dashed ${theme.colors.cardBorder}; border-radius: 6px; padding: 10px 14px; font-size: 7.5pt; color: ${theme.colors.slateBody}; line-height: 1.5; margin-bottom: 22px;">
        <div style="font-weight: 800; color: ${theme.colors.brandDark}; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.05em;">Booklet Features</div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px 12px;">
          <div>✓ Section-wise Question Arrangement</div>
          <div>✓ Detailed Step-by-Step Verified Solutions</div>
          <div>✓ Full Answer Key Grid at End of Booklet</div>
          <div>✓ Official Marking Scheme & Question Formats</div>
        </div>
      </div>

      <!-- Cover Footer -->
      <div style="border-top: 1.5px solid ${theme.colors.brandPrimary}; padding-top: 8px; display: flex; align-items: center; justify-content: space-between; font-size: 7pt; color: ${theme.colors.slateMuted};">
        <div>
          <strong style="color: ${theme.colors.navyPrimary};">${theme.brandName} Editorial Board</strong> • Authentic questions compiled from official candidate question papers.
        </div>
        <div>
          <strong style="color: ${theme.colors.brandPrimary};">${theme.websiteUrl.replace(/^https?:\/\//, '')}</strong>
        </div>
      </div>
    </div>
  `;

  // 3. Render Page 2: Instructions Page
  const derivedInstructions: string[] = [
    `This test booklet contains ${meta.totalQuestions} questions. All questions are compulsory unless specified otherwise.`,
    `The total allocated duration for this examination is ${meta.durationMinutes} minutes.`,
    `Each question carries ${meta.marksPerQuestion} mark(s). Total maximum score is ${meta.totalMarks} marks.`,
    meta.negativeMarks > 0
      ? `Negative Marking: For every incorrect answer, ${meta.negativeMarks} mark(s) will be deducted.`
      : 'There is no negative marking penalty for incorrect responses.',
    meta.unattemptedRule || 'No marks will be awarded or deducted for unattempted questions.',
  ];

  if (Array.isArray(meta.instructions)) {
    meta.instructions.forEach((i) => {
      if (i && !derivedInstructions.includes(i)) derivedInstructions.push(i);
    });
  }

  const instructionsHtml = `
    <div class="pdf-instructions-page page-break-after" style="background-color: #ffffff; position: relative; box-sizing: border-box; padding-top: 4px;">
      <div style="border-bottom: 2px solid ${theme.colors.navyPrimary}; padding-bottom: 6px; margin-bottom: 14px;">
        <div style="font-size: 7pt; font-weight: 800; color: ${theme.colors.brandPrimary}; text-transform: uppercase; letter-spacing: 0.1em;">Official Guidelines</div>
        <h2 style="font-size: 13pt; font-weight: 900; color: ${theme.colors.navyPrimary}; margin: 2px 0 0 0; text-transform: uppercase; letter-spacing: 0.02em;">Examination Scheme & Instructions</h2>
      </div>

      <div style="border: 1px solid ${theme.colors.cardBorder}; border-radius: 6px; overflow: hidden; margin-bottom: 16px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 8pt;">
          <tbody>
            <tr style="border-bottom: 1px solid ${theme.colors.cardBorder}; background-color: #f8fafc;">
              <td style="padding: 6px 10px; font-weight: 700; color: ${theme.colors.slateHeader}; width: 38%;">Examination / Paper</td>
              <td style="padding: 6px 10px; font-weight: 800; color: ${theme.colors.navyPrimary};">${escapeHtml(meta.examName)} ${meta.tier ? `(${escapeHtml(meta.tier)})` : ''} — ${meta.year}</td>
            </tr>
            <tr style="border-bottom: 1px solid ${theme.colors.cardBorder};">
              <td style="padding: 6px 10px; font-weight: 700; color: ${theme.colors.slateHeader};">Shift / Session</td>
              <td style="padding: 6px 10px; color: ${theme.colors.slateBody};">${escapeHtml(meta.shift || 'Shift 1')} ${meta.examDate ? `• Held on ${escapeHtml(meta.examDate)}` : ''}</td>
            </tr>
            <tr style="border-bottom: 1px solid ${theme.colors.cardBorder}; background-color: #f8fafc;">
              <td style="padding: 6px 10px; font-weight: 700; color: ${theme.colors.slateHeader};">Total Number of Questions</td>
              <td style="padding: 6px 10px; font-weight: 800; color: ${theme.colors.navyPrimary};">${meta.totalQuestions} Questions</td>
            </tr>
            <tr style="border-bottom: 1px solid ${theme.colors.cardBorder};">
              <td style="padding: 6px 10px; font-weight: 700; color: ${theme.colors.slateHeader};">Maximum Allotted Time</td>
              <td style="padding: 6px 10px; color: ${theme.colors.slateBody};">${meta.durationMinutes} Minutes</td>
            </tr>
            <tr style="border-bottom: 1px solid ${theme.colors.cardBorder}; background-color: #f8fafc;">
              <td style="padding: 6px 10px; font-weight: 700; color: ${theme.colors.slateHeader};">Maximum Marks</td>
              <td style="padding: 6px 10px; font-weight: 800; color: ${theme.colors.navyPrimary};">${meta.totalMarks} Marks (${meta.marksPerQuestion} Marks per question)</td>
            </tr>
            <tr>
              <td style="padding: 6px 10px; font-weight: 700; color: ${theme.colors.slateHeader};">Negative Marking Scheme</td>
              <td style="padding: 6px 10px; font-weight: 800; color: ${meta.negativeMarks > 0 ? theme.colors.saffronAccent : theme.colors.slateBody};">${meta.negativeMarks > 0 ? `-${meta.negativeMarks} Marks for each incorrect attempt` : 'Nil'}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style="margin-bottom: 18px;">
        <div style="font-size: 8.5pt; font-weight: 800; color: ${theme.colors.navyPrimary}; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.04em;">Candidate Instructions & Rules</div>
        <ol style="margin: 0; padding-left: 16px; font-size: 8pt; color: ${theme.colors.slateBody}; line-height: 1.55;">
          ${derivedInstructions.map((inst) => `<li style="margin-bottom: 5px;">${escapeHtml(inst)}</li>`).join('')}
        </ol>
      </div>

      <div style="background-color: #f8fafc; border-left: 3px solid ${theme.colors.brandPrimary}; padding: 8px 12px; border-radius: 0 6px 6px 0; font-size: 7.5pt; line-height: 1.45;">
        <div style="font-weight: 800; color: ${theme.colors.navyPrimary}; margin-bottom: 2px;">Answer Key & Solution Verification Notice</div>
        <div style="color: ${theme.colors.slateMuted};">All answers and solutions in this booklet have been cross-checked with the official commission final answer key. Comprehensive step-by-step mathematical proofs and reasoning methods are provided for in-depth revision.</div>
      </div>
    </div>
  `;

  // 4. Render Exam Sections as Natural Block Flow (No Table Layout)
  const sectionsHtml = sections
    .map((section) => {
      const firstQNum = section.questions[0]?.questionNumber;
      const lastQNum = section.questions[section.questions.length - 1]?.questionNumber;
      const questionRange = firstQNum && lastQNum ? `${firstQNum}–${lastQNum}` : undefined;
      const formattedNum = section.sectionNumber.toString().padStart(2, '0');

      const questionsHtml = section.questions
        .map((q) => renderQuestionHtml(q, includeExplanations))
        .join('');

      return `
        <section class="pdf-section-container" style="margin-bottom: 8px;">
          <div class="pdf-section-header section-header-wrap" style="break-after: avoid; page-break-after: avoid; display: flex; align-items: center; justify-content: space-between; background-color: ${theme.colors.navyPrimary}; color: #ffffff; padding: 4px 10px; border-radius: 4px; margin-top: 8px; margin-bottom: 6px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="background-color: ${theme.colors.brandPrimary}; color: #ffffff; font-size: 7.5pt; font-weight: 900; padding: 1px 6px; border-radius: 3px; letter-spacing: 0.04em;">
                SECTION ${formattedNum}
              </span>
              <h2 style="margin: 0; font-size: 8.5pt; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; color: #ffffff;">
                ${escapeHtml(section.name)}
              </h2>
            </div>
            ${questionRange ? `<div style="font-size: 7pt; font-weight: 700; color: #cbd5e1; text-transform: uppercase; letter-spacing: 0.04em;">Questions ${questionRange}</div>` : ''}
          </div>
          <div class="pdf-questions-stream">
            ${questionsHtml}
          </div>
        </section>
      `;
    })
    .join('');

  // 5. Render Answer Key Page
  const answerKeyHtml = includeAnswerKey && allQuestions.length > 0
    ? renderAnswerKeyHtml(meta, allQuestions)
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(meta.examName)} ${escapeHtml(meta.tier || '')} ${meta.year} ${escapeHtml(meta.shift || '')} Solved Paper — ${theme.brandName}</title>

  <!-- Google Fonts for Hindi (Devanagari) and Commercial Typography -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">

  <!-- Inlined Devanagari Font-Face (Zero-latency offline fallback) -->
  <style>
    ${devanagariCss}
  </style>

  <!-- Inlined KaTeX Styling -->
  <style>
    ${katexCss}
  </style>

  <!-- Inlined A4 Commercial Print Layout Styles -->
  <style>
    ${globalCss}
  </style>
</head>
<body>
  <div class="pdf-page-container">
    ${watermarkHtml}
    ${coverHtml}
    ${instructionsHtml}
    ${sectionsHtml}
    ${answerKeyHtml}
  </div>
</body>
</html>`;
}

function renderQuestionHtml(q: PdfQuestionItem, includeExplanation: boolean): string {
  const theme = defaultPdfTheme;
  const formattedQNum = `Q.${q.questionNumber.toString().padStart(2, '0')}`;
  const isLongOption = q.options.some((opt) => (opt.text && opt.text.length > 50) || (opt.textHi && opt.textHi.length > 50) || opt.imageUrl);

  const optionsHtml = q.options
    .map((opt) => `
      <div style="display: flex; align-items: flex-start; gap: 4px; padding: 2px 4px; font-size: ${theme.typography.optionTextSize}; line-height: 1.3;">
        <span style="font-weight: 800; color: ${theme.colors.slateHeader}; min-width: 18px; font-size: 8pt; flex-shrink: 0;">(${opt.key})</span>
        <div style="flex: 1; color: ${theme.colors.slateBody};">
          <div>${formatMathAndText(opt.text)}</div>
          ${opt.textHi ? `<div style="color: #475569; font-size: 8pt; font-family: 'Noto Sans Devanagari', ${theme.typography.fontFamily}; margin-top: 1px;">${formatMathAndText(opt.textHi)}</div>` : ''}
          ${opt.imageUrl ? `
            <div style="margin-top: 3px;">
              <img src="${escapeHtml(opt.imageUrl)}" alt="Option ${opt.key}" style="max-width: 100%; max-height: 80px; object-fit: contain; border-radius: 3px;" />
            </div>
          ` : ''}
        </div>
      </div>
    `)
    .join('');

  const explanationHtml = includeExplanation && (q.explanation || q.explanationHi || q.explanationImageUrl)
    ? `
      <div class="pdf-explanation-block" style="margin-top: 4px; padding: 4px 8px; background-color: #f8fafc; border-left: 2.5px solid ${theme.colors.brandPrimary}; border-radius: 0 3px 3px 0; font-size: ${theme.typography.explanationTextSize}; line-height: 1.35; color: ${theme.colors.slateBody};">
        <div style="display: flex; align-items: center; gap: 4px; font-size: 7pt; font-weight: 800; color: ${theme.colors.brandPrimary}; letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 2px;">
          <span>EXPLANATION:</span>
        </div>
        ${q.explanation ? `<div>${formatMathAndText(q.explanation)}</div>` : ''}
        ${q.explanationHi ? `<div style="margin-top: 2px; color: #475569; font-family: 'Noto Sans Devanagari', ${theme.typography.fontFamily};">${formatMathAndText(q.explanationHi)}</div>` : ''}
        ${q.explanationImageUrl ? `
          <div style="margin-top: 4px;">
            <img src="${escapeHtml(q.explanationImageUrl)}" alt="Explanation diagram" style="max-width: 100%; max-height: 150px; object-fit: contain; border-radius: 3px; border: 1px solid ${theme.colors.cardBorder};" />
          </div>
        ` : ''}
      </div>
    `
    : '';

  return `
    <div class="pdf-question-card break-inside-avoid" style="padding: 6px 0 8px 0; border-bottom: 1px solid ${theme.colors.dividerColor}; position: relative; page-break-inside: avoid; break-inside: avoid;">
      <div class="pdf-question-stem-block">
        <div style="display: flex; align-items: baseline; gap: 6px; margin-bottom: 2px;">
          <span style="font-size: ${theme.typography.questionNumberSize}; font-weight: 900; color: ${theme.colors.brandPrimary}; letter-spacing: 0.02em; flex-shrink: 0;">${formattedQNum}</span>
          ${q.topic ? `<span style="font-size: 6.5pt; font-weight: 700; color: ${theme.colors.slateMuted}; background-color: #f1f5f9; padding: 1px 5px; border-radius: 3px; text-transform: uppercase; letter-spacing: 0.04em;">${escapeHtml(q.topic)}</span>` : ''}
          ${q.marks ? `<span style="margin-left: auto; font-size: 6.5pt; font-weight: 600; color: ${theme.colors.slateMuted};">[${q.marks}M]</span>` : ''}
        </div>

        <div style="font-size: ${theme.typography.questionTextSize}; font-weight: 600; color: ${theme.colors.navyPrimary}; line-height: 1.38; margin-bottom: 3px;">
          ${formatMathAndText(q.questionText)}
        </div>

        ${q.questionTextHi ? `
          <div style="font-size: 8.5pt; font-weight: 500; color: #334155; line-height: 1.4; margin-bottom: 4px; font-family: 'Noto Sans Devanagari', ${theme.typography.fontFamily};">
            ${formatMathAndText(q.questionTextHi)}
          </div>
        ` : ''}

        ${q.imageUrl ? `
          <div style="margin: 4px 0;">
            <img src="${escapeHtml(q.imageUrl)}" alt="Question diagram" style="max-width: 100%; max-height: 160px; object-fit: contain; border-radius: 3px; border: 1px solid ${theme.colors.cardBorder};" />
          </div>
        ` : ''}

        <div class="pdf-options-container" style="display: grid; grid-template-columns: ${isLongOption ? '1fr' : '1fr 1fr'}; gap: 2px 10px; margin-top: 3px; margin-bottom: 4px;">
          ${optionsHtml}
        </div>

        <div style="margin-top: 3px; margin-bottom: 2px;">
          <div class="pdf-answer-badge" style="display: inline-flex; align-items: center; gap: 4px; background-color: ${theme.colors.emeraldBg}; border: 1px solid ${theme.colors.emeraldCorrect}; color: ${theme.colors.emeraldCorrect}; padding: 1.5px 6px; border-radius: 3px; font-size: ${theme.typography.answerTextSize}; font-weight: 800; letter-spacing: 0.03em; line-height: 1.2;">
            <span style="font-size: 8pt;">✓</span>
            <span>ANSWER: ${q.correctOption}</span>
          </div>
        </div>
      </div>

      ${explanationHtml}
    </div>
  `;
}

function renderAnswerKeyHtml(meta: any, allQuestions: PdfQuestionItem[]): string {
  const theme = defaultPdfTheme;
  const sortedQuestions = [...allQuestions].sort((a, b) => a.questionNumber - b.questionNumber);
  const columnsCount = 10;
  const rows: PdfQuestionItem[][] = [];

  for (let i = 0; i < sortedQuestions.length; i += columnsCount) {
    rows.push(sortedQuestions.slice(i, i + columnsCount));
  }

  const tableRowsHtml = rows
    .map((row, rIdx) => {
      const headers = row
        .map((q) => `<th style="padding: 3px 2px; font-size: 6.5pt; font-weight: 800; color: ${theme.colors.slateHeader}; border: 1px solid ${theme.colors.cardBorder}; width: ${100 / columnsCount}%;">Q.${q.questionNumber}</th>`)
        .join('');

      const emptyHeaderCells = Array.from({ length: columnsCount - row.length })
        .map(() => `<th style="border: 1px solid ${theme.colors.cardBorder}; width: ${100 / columnsCount}%;"></th>`)
        .join('');

      const cells = row
        .map((q) => `<td style="padding: 4px 2px; font-size: 8.5pt; font-weight: 900; color: ${theme.colors.brandDark}; border: 1px solid ${theme.colors.cardBorder};"><span style="display: inline-block; width: 18px; height: 18px; line-height: 18px; border-radius: 3px; background-color: ${theme.colors.brandLight}; color: ${theme.colors.brandPrimary};">${q.correctOption}</span></td>`)
        .join('');

      const emptyCells = Array.from({ length: columnsCount - row.length })
        .map(() => `<td style="border: 1px solid ${theme.colors.cardBorder};"></td>`)
        .join('');

      return `
        <tr style="background-color: #f1f5f9; border-top: ${rIdx > 0 ? `1px solid ${theme.colors.cardBorder}` : 'none'};">
          ${headers}${emptyHeaderCells}
        </tr>
        <tr style="background-color: ${rIdx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
          ${cells}${emptyCells}
        </tr>
      `;
    })
    .join('');

  return `
    <div class="pdf-answer-key-page page-break-before" style="page-break-before: always; break-before: page; width: 100%; background-color: #ffffff; position: relative; box-sizing: border-box; padding-top: 4px;">
      <div style="border-bottom: 2px solid ${theme.colors.navyPrimary}; padding-bottom: 6px; margin-bottom: 12px; display: flex; align-items: flex-end; justify-content: space-between;">
        <div>
          <div style="font-size: 7pt; font-weight: 800; color: ${theme.colors.brandPrimary}; text-transform: uppercase; letter-spacing: 0.1em;">Quick Evaluation Sheet</div>
          <h2 style="font-size: 13pt; font-weight: 900; color: ${theme.colors.navyPrimary}; margin: 2px 0 0 0; text-transform: uppercase; letter-spacing: 0.04em;">Official Answer Key Grid</h2>
        </div>
        <div style="font-size: 7pt; color: ${theme.colors.slateMuted}; text-align: right;">Total ${sortedQuestions.length} Questions • Verified Key</div>
      </div>

      <div style="border: 1px solid ${theme.colors.cardBorder}; border-radius: 6px; overflow: hidden; margin-bottom: 14px;">
        <table style="width: 100%; border-collapse: collapse; text-align: center; font-size: 7.5pt;">
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>
      </div>

      <div style="border: 1px solid ${theme.colors.cardBorder}; border-radius: 6px; padding: 8px 12px; background-color: #f8fafc; font-size: 7pt; color: ${theme.colors.slateBody}; display: flex; align-items: center; justify-content: space-between;">
        <div>
          <span style="font-weight: 800; color: ${theme.colors.navyPrimary};">Score Formula: </span>
          <span>(Total Correct × ${meta.marksPerQuestion}) — (Total Incorrect × ${meta.negativeMarks}) = Raw Score</span>
        </div>
        <div style="color: ${theme.colors.slateMuted};">Maximum Marks: <strong>${meta.totalMarks}</strong></div>
      </div>
    </div>
  `;
}
