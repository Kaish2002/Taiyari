import React from 'react';
import { PdfQuestionItem } from '@/lib/pdf/types';
import { defaultPdfTheme } from '@/lib/pdf/theme';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { PDFOption } from './PDFOption';
import { PDFAnswer } from './PDFAnswer';
import { PDFExplanation } from './PDFExplanation';

interface PDFQuestionProps {
  question: PdfQuestionItem;
  includeExplanation?: boolean;
}

export const PDFQuestion: React.FC<PDFQuestionProps> = ({
  question,
  includeExplanation = true,
}) => {
  const { colors } = defaultPdfTheme;
  const formattedQNum = `Q.${question.questionNumber.toString().padStart(2, '0')}`;

  return (
    <div
      className="pdf-question-wrapper"
      style={{
        paddingTop: '8px',
        paddingBottom: '12px',
        borderBottom: `1px solid ${colors.dividerColor}`,
        position: 'relative',
      }}
    >
      {/*
        The Prompt + Options + Answer section has break-inside: avoid so that
        a question and its 4 options never split awkwardly across a page boundary.
      */}
      <div className="pdf-question-stem-block break-inside-avoid">
        {/* Question Header: Q.Number & optional Topic/Difficulty tag */}
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '8px',
            marginBottom: '4px',
          }}
        >
          <span
            style={{
              fontSize: defaultPdfTheme.typography.questionNumberSize,
              fontWeight: 900,
              color: colors.brandPrimary,
              letterSpacing: '0.02em',
              flexShrink: 0,
            }}
          >
            {formattedQNum}
          </span>

          {question.topic && (
            <span
              style={{
                fontSize: '7pt',
                fontWeight: 700,
                color: colors.slateMuted,
                backgroundColor: '#f1f5f9',
                padding: '1px 6px',
                borderRadius: '3px',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              {question.topic}
            </span>
          )}

          {question.marks && (
            <span
              style={{
                marginLeft: 'auto',
                fontSize: '7pt',
                fontWeight: 600,
                color: colors.slateMuted,
              }}
            >
              [{question.marks}M]
            </span>
          )}
        </div>

        {/* Question Text with KaTeX Formula Support */}
        <div
          style={{
            fontSize: defaultPdfTheme.typography.questionTextSize,
            fontWeight: 600,
            color: colors.navyPrimary,
            lineHeight: 1.45,
            marginBottom: '6px',
          }}
        >
          <MathRenderer content={question.questionText} />
        </div>

        {/* Optional Question Image */}
        {question.imageUrl && (
          <div style={{ margin: '6px 0', textAlign: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={question.imageUrl}
              alt={`Question ${question.questionNumber} diagram`}
              style={{
                maxHeight: '140px',
                maxWidth: '100%',
                objectFit: 'contain',
                borderRadius: '4px',
                border: `1px solid ${colors.cardBorder}`,
              }}
            />
          </div>
        )}

        {/* 4 Options Grid/Column */}
        <PDFOption
          options={question.options}
          correctOption={question.correctOption}
          highlightCorrect={false}
        />

        {/* Answer Badge */}
        <div style={{ marginTop: '4px', marginBottom: '2px' }}>
          <PDFAnswer correctOption={question.correctOption} />
        </div>
      </div>

      {/* Verified Solution / Explanation (Allowed to break naturally if extensive) */}
      {includeExplanation && (
        <PDFExplanation
          explanation={question.explanation}
          imageUrl={question.explanationImageUrl}
        />
      )}
    </div>
  );
};
