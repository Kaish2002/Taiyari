import React from 'react';
import { PdfExamMeta } from '@/lib/pdf/types';
import { defaultPdfTheme } from '@/lib/pdf/theme';

interface PDFHeaderProps {
  meta: PdfExamMeta;
  sectionName?: string;
}

export const PDFHeader: React.FC<PDFHeaderProps> = ({ meta, sectionName }) => {
  return (
    <header
      className="pdf-running-header"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: `1px solid ${defaultPdfTheme.colors.cardBorder}`,
        paddingBottom: '5px',
        marginBottom: '14px',
        fontSize: '7.5pt',
        fontWeight: 600,
        color: defaultPdfTheme.colors.slateMuted,
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
        backgroundColor: '#ffffff',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ fontWeight: 800, color: defaultPdfTheme.colors.brandPrimary }}>
          {defaultPdfTheme.brandName}
        </span>
        <span>•</span>
        <span>{meta.examName} {meta.tier || ''} ({meta.year})</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        {sectionName && (
          <span style={{ color: defaultPdfTheme.colors.slateHeader, fontWeight: 700 }}>
            {sectionName}
          </span>
        )}
        {sectionName && <span>•</span>}
        <span style={{ color: defaultPdfTheme.colors.saffronAccent, fontWeight: 700 }}>
          {meta.shift || 'Solved Paper'}
        </span>
      </div>
    </header>
  );
};
