import React from 'react';
import { defaultPdfTheme } from '@/lib/pdf/theme';

interface PDFAnswerProps {
  correctOption: string;
}

export const PDFAnswer: React.FC<PDFAnswerProps> = ({ correctOption }) => {
  const { colors } = defaultPdfTheme;

  return (
    <div
      className="pdf-answer-badge"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        backgroundColor: colors.emeraldBg,
        border: `1px solid ${colors.emeraldCorrect}`,
        color: colors.emeraldCorrect,
        padding: '2px 8px',
        borderRadius: '3px',
        fontSize: defaultPdfTheme.typography.answerTextSize,
        fontWeight: 800,
        letterSpacing: '0.04em',
        lineHeight: 1.2,
      }}
    >
      <span style={{ fontSize: '9pt' }}>✓</span>
      <span>ANSWER: {correctOption}</span>
    </div>
  );
};
