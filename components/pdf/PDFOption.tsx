import React from 'react';
import { PdfOptionItem } from '@/lib/pdf/types';
import { defaultPdfTheme } from '@/lib/pdf/theme';
import { MathRenderer } from '@/components/ui/MathRenderer';

interface PDFOptionProps {
  options: PdfOptionItem[];
  correctOption?: string;
  highlightCorrect?: boolean;
}

export const PDFOption: React.FC<PDFOptionProps> = ({
  options,
  correctOption,
  highlightCorrect = false,
}) => {
  const { colors } = defaultPdfTheme;

  // Determine if options can fit into 2 columns or need 1 column
  const isLongOption = options.some(
    (opt) => (opt.text && opt.text.length > 55) || opt.imageUrl
  );

  return (
    <div
      className="pdf-options-container"
      style={{
        display: 'grid',
        gridTemplateColumns: isLongOption ? '1fr' : '1fr 1fr',
        gap: '4px 12px',
        marginTop: '6px',
        marginBottom: '8px',
      }}
    >
      {options.map((option) => {
        const isCorrect = highlightCorrect && option.key === correctOption;

        return (
          <div
            key={option.key}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '6px',
              padding: '3px 6px',
              borderRadius: '3px',
              backgroundColor: isCorrect ? colors.emeraldBg : 'transparent',
              border: isCorrect ? `1px solid ${colors.emeraldCorrect}44` : '1px solid transparent',
              fontSize: defaultPdfTheme.typography.optionTextSize,
              lineHeight: 1.35,
            }}
          >
            <span
              style={{
                fontWeight: 800,
                color: isCorrect ? colors.emeraldCorrect : colors.slateHeader,
                minWidth: '22px',
                fontSize: '8.5pt',
                flexShrink: 0,
              }}
            >
              ({option.key})
            </span>

            <div style={{ flex: 1, color: colors.slateBody }}>
              <MathRenderer content={option.text} />
              {option.imageUrl && (
                <div style={{ marginTop: '4px' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={option.imageUrl}
                    alt={`Option ${option.key}`}
                    style={{ maxHeight: '60px', maxWidth: '100%', objectFit: 'contain' }}
                  />
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
