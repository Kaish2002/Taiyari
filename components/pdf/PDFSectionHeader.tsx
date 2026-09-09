import React from 'react';
import { defaultPdfTheme } from '@/lib/pdf/theme';

interface PDFSectionHeaderProps {
  sectionNumber: number;
  sectionName: string;
  totalQuestions?: number;
  questionRange?: string;
}

export const PDFSectionHeader: React.FC<PDFSectionHeaderProps> = ({
  sectionNumber,
  sectionName,
  totalQuestions,
  questionRange,
}) => {
  const { colors } = defaultPdfTheme;
  const formattedNumber = sectionNumber.toString().padStart(2, '0');

  return (
    <div
      className="pdf-section-header section-header-wrap"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.navyPrimary,
        color: '#ffffff',
        padding: '6px 12px',
        borderRadius: '4px',
        marginTop: '16px',
        marginBottom: '12px',
        breakAfter: 'avoid',
        pageBreakAfter: 'avoid',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span
          style={{
            backgroundColor: colors.brandPrimary,
            color: '#ffffff',
            fontSize: '8pt',
            fontWeight: 900,
            padding: '2px 7px',
            borderRadius: '3px',
            letterSpacing: '0.04em',
          }}
        >
          SECTION {formattedNumber}
        </span>
        <h2
          style={{
            margin: 0,
            fontSize: '9.5pt',
            fontWeight: 800,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            color: '#ffffff',
          }}
        >
          {sectionName}
        </h2>
      </div>

      {(questionRange || totalQuestions) && (
        <div
          style={{
            fontSize: '7.5pt',
            fontWeight: 700,
            color: '#cbd5e1',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {questionRange ? `Questions ${questionRange}` : `${totalQuestions} Questions`}
        </div>
      )}
    </div>
  );
};
