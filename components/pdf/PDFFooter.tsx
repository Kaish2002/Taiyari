import React from 'react';
import { defaultPdfTheme } from '@/lib/pdf/theme';

interface PDFFooterProps {
  examName?: string;
  websiteUrl?: string;
}

export const PDFFooter: React.FC<PDFFooterProps> = ({
  websiteUrl = defaultPdfTheme.websiteUrl,
}) => {
  return (
    <footer
      className="pdf-running-footer"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderTop: `1px solid ${defaultPdfTheme.colors.cardBorder}`,
        paddingTop: '6px',
        marginTop: '16px',
        fontSize: '7.5pt',
        color: defaultPdfTheme.colors.slateMuted,
        backgroundColor: '#ffffff',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontWeight: 800, color: defaultPdfTheme.colors.brandPrimary }}>
          {defaultPdfTheme.brandName}
        </span>
        <span>—</span>
        <span>{defaultPdfTheme.tagline}</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontWeight: 600, color: defaultPdfTheme.colors.brandPrimary }}>
          {websiteUrl.replace(/^https?:\/\//, '')}
        </span>
      </div>
    </footer>
  );
};
