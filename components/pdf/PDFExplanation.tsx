import React from 'react';
import { defaultPdfTheme } from '@/lib/pdf/theme';
import { MathRenderer } from '@/components/ui/MathRenderer';

interface PDFExplanationProps {
  explanation: string;
  imageUrl?: string | null;
}

export const PDFExplanation: React.FC<PDFExplanationProps> = ({
  explanation,
  imageUrl,
}) => {
  const { colors } = defaultPdfTheme;

  if (!explanation && !imageUrl) return null;

  return (
    <div
      className="pdf-explanation-block"
      style={{
        marginTop: '6px',
        padding: '6px 10px',
        backgroundColor: '#f8fafc',
        borderLeft: `2.5px solid ${colors.brandPrimary}`,
        borderRadius: '0 4px 4px 0',
        fontSize: defaultPdfTheme.typography.explanationTextSize,
        lineHeight: 1.45,
        color: colors.slateBody,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          fontSize: '7.5pt',
          fontWeight: 800,
          color: colors.brandPrimary,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          marginBottom: '3px',
        }}
      >
        <span>EXPLANATION:</span>
      </div>

      <div style={{ color: colors.slateBody }}>
        <MathRenderer content={explanation} />
      </div>

      {imageUrl && (
        <div style={{ marginTop: '6px' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="Explanation diagram"
            style={{
              maxHeight: '120px',
              maxWidth: '100%',
              objectFit: 'contain',
              borderRadius: '3px',
              border: `1px solid ${colors.cardBorder}`,
            }}
          />
        </div>
      )}
    </div>
  );
};
