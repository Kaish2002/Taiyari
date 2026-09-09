import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server.edge';
import fs from 'fs';
import path from 'path';
import { PdfDocumentData, PdfRenderOptions } from './types';
import { defaultPdfTheme, getPdfGlobalCss } from './theme';
import { PDFDocument } from '@/components/pdf/PDFDocument';

/**
 * Returns base64 data URI for the Taiyari Book logo
 */
function getEmbeddedLogoDataUri(): string {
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

/**
 * Compiles a complete, self-contained, print-optimized A4 HTML document
 */
export function renderPdfHtml(data: PdfDocumentData, options: PdfRenderOptions = {}): string {
  const logoDataUri = getEmbeddedLogoDataUri();
  const katexCss = getInlineKaTexCss();
  const globalPdfCss = getPdfGlobalCss(defaultPdfTheme);

  // Render React PDF component tree into static HTML markup
  const bodyMarkup = renderToStaticMarkup(
    <PDFDocument data={data} options={options} logoSrc={logoDataUri} />
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${data.meta.examName} ${data.meta.tier || ''} ${data.meta.year} ${data.meta.shift || ''} Solved Paper — Taiyari Book</title>

  <!-- Inlined KaTeX Styling for Math Fidelity -->
  <style>
    ${katexCss}
  </style>

  <!-- Inlined A4 Commercial Print Layout Styles -->
  <style>
    ${globalPdfCss}
  </style>
</head>
<body>
  <div class="pdf-page-container">
    ${bodyMarkup}
  </div>
</body>
</html>`;
}
