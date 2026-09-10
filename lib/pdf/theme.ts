import { PdfThemeTokens } from './types';

export const defaultPdfTheme: PdfThemeTokens = {
  brandName: 'Taiyari Book',
  tagline: 'Prepare Smart. Practice More. Succeed.',
  websiteUrl: 'https://www.taiyaribook.in',
  logoPath: '/logo.png',
  colors: {
    brandPrimary: '#4338ca', // Indigo 700 - vibrant, readable
    brandDark: '#312e81',    // Indigo 900
    brandLight: '#eef2ff',   // Indigo 50
    navyPrimary: '#0f172a',  // Slate 900
    navyDark: '#020617',     // Slate 950
    slateHeader: '#1e293b',  // Slate 800
    slateBody: '#1e293b',    // Slate 800 - high contrast
    slateMuted: '#64748b',   // Slate 500
    saffronAccent: '#b45309', // Deep amber/saffron
    saffronBg: '#fffbeb',    // Amber 50
    emeraldCorrect: '#047857', // Emerald 700
    emeraldBg: '#ecfdf5',    // Emerald 50
    cardBg: '#ffffff',
    cardBorder: '#e2e8f0',   // Slate 200
    dividerColor: '#e2e8f0', // Slate 200
    watermarkColor: 'rgba(15, 23, 42, 0.035)',
  },
  dimensions: {
    pageWidth: '210mm',
    pageHeight: '297mm',
    marginTop: '14mm',
    marginBottom: '14mm',
    marginLeft: '12mm',
    marginRight: '12mm',
    headerHeight: '9mm',
    footerHeight: '8mm',
  },
  typography: {
    fontFamily: "'Plus Jakarta Sans', 'Noto Sans Devanagari', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif",
    titleSize: '24pt',
    subtitleSize: '13pt',
    sectionHeadingSize: '11pt',
    questionNumberSize: '10pt',
    questionTextSize: '9.5pt',
    optionTextSize: '9pt',
    answerTextSize: '9pt',
    explanationTextSize: '8.5pt',
    metaSize: '8pt',
    footerSize: '7.5pt',
    lineHeightTight: 1.25,
    lineHeightNormal: 1.45,
    lineHeightRelaxed: 1.6,
  },
};

/**
 * Generates exact CSS print stylesheet conforming to A4 commercial booklet standards
 */
export function getPdfGlobalCss(theme: PdfThemeTokens = defaultPdfTheme): string {
  return `
    @page {
      size: A4 portrait;
      margin-top: ${theme.dimensions.marginTop};
      margin-bottom: ${theme.dimensions.marginBottom};
      margin-left: ${theme.dimensions.marginLeft};
      margin-right: ${theme.dimensions.marginRight};
    }

    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    html, body {
      margin: 0;
      padding: 0;
      background-color: #ffffff;
      color: ${theme.colors.slateBody};
      font-family: ${theme.typography.fontFamily};
      font-size: ${theme.typography.questionTextSize};
      line-height: ${theme.typography.lineHeightNormal};
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }

    .pdf-page-container {
      width: 100%;
      max-width: 100%;
      margin: 0 auto;
      background: #ffffff;
      position: relative;
    }

    /* Page Breaks */
    .page-break-before {
      page-break-before: always !important;
      break-before: page !important;
    }

    .page-break-after {
      page-break-after: always !important;
      break-after: page !important;
    }

    /* Smart avoidance of breaking elements */
    .break-inside-avoid {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }

    .pdf-question-wrapper {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      position: relative !important;
      z-index: 1 !important;
    }

    /* Anti-Circulation Attribution Watermark Layer */
    .pdf-watermark-layer {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 0;
      background-repeat: repeat;
    }

    /* Opaque Masks ensuring watermark appears ONLY behind the question/content area */
    .pdf-cover-page {
      background-color: #ffffff !important;
      position: relative !important;
      z-index: 2 !important;
      min-height: 268mm !important;
    }

    .pdf-instructions-page {
      background-color: #ffffff !important;
      position: relative !important;
      z-index: 2 !important;
      min-height: 268mm !important;
    }

    .pdf-answer-key-page {
      background-color: #ffffff !important;
      position: relative !important;
      z-index: 2 !important;
      min-height: 268mm !important;
    }

    /* Running header & footer masks */
    table.pdf-paged-table thead,
    table.pdf-paged-table thead tr,
    table.pdf-paged-table thead th,
    header.pdf-running-header {
      background-color: #ffffff !important;
      position: relative !important;
      z-index: 2 !important;
    }

    table.pdf-paged-table tfoot,
    table.pdf-paged-table tfoot tr,
    table.pdf-paged-table tfoot td,
    footer.pdf-running-footer {
      background-color: #ffffff !important;
      position: relative !important;
      z-index: 2 !important;
    }

    /* Section header bar mask */
    .pdf-section-header {
      position: relative !important;
      z-index: 2 !important;
    }

    /* Table Paged Headers & Footers */
    table.pdf-paged-table {
      width: 100%;
      border-collapse: collapse;
    }

    table.pdf-paged-table thead {
      display: table-header-group !important;
    }

    table.pdf-paged-table tfoot {
      display: table-footer-group !important;
    }

    table.pdf-paged-table tbody tr.pdf-question-row {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }

    /* Keep section header with its first question */
    .section-header-wrap {
      break-after: avoid !important;
      page-break-after: avoid !important;
    }

    /* KaTeX print rules */
    .katex {
      font-size: 1.05em !important;
      text-rendering: auto !important;
    }
    .katex-display {
      margin: 0.35em 0 !important;
      overflow-x: hidden !important;
    }

    /* Hide screen-only interactive toggles and site navigation during print */
    @media print {
      header:not(.pdf-running-header),
      footer:not(.pdf-running-footer),
      nav,
      .no-print,
      #main-content > header {
        display: none !important;
      }
    }

    /* Isolate preview page on screen */
    body:has(.pdf-preview-root) header:not(.pdf-running-header),
    body:has(.pdf-preview-root) footer:not(.pdf-running-footer),
    body:has(.pdf-preview-root) nav {
      display: none !important;
    }
  `;
}
