import React from 'react';
import { PdfQuestionItem, PdfExamMeta } from '@/lib/pdf/types';
import { defaultPdfTheme } from '@/lib/pdf/theme';
import { PDFHeader } from './PDFHeader';
import { PDFFooter } from './PDFFooter';

interface PDFAnswerKeyProps {
  meta: PdfExamMeta;
  questions: PdfQuestionItem[];
}

export const PDFAnswerKey: React.FC<PDFAnswerKeyProps> = ({ meta, questions }) => {
  const { colors } = defaultPdfTheme;

  // Chunk questions into rows of 10 items per row for a clean commercial layout
  const columnsCount = 10;
  const rows: PdfQuestionItem[][] = [];

  for (let i = 0; i < questions.length; i += columnsCount) {
    rows.push(questions.slice(i, i + columnsCount));
  }

  return (
    <div
      className="pdf-answer-key-page page-break-before"
      style={{
        width: '100%',
        minHeight: '268mm',
        paddingTop: '0',
        backgroundColor: '#ffffff',
        position: 'relative',
        zIndex: 2,
        boxSizing: 'border-box',
      }}
    >
      <PDFHeader meta={meta} sectionName="Answer Key" />

      {/* Answer Key Header Banner */}
      <div
        style={{
          borderBottom: `2px solid ${colors.navyPrimary}`,
          paddingBottom: '8px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '7.5pt',
              fontWeight: 800,
              color: colors.brandPrimary,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
            }}
          >
            Quick Evaluation Sheet
          </div>
          <h2
            style={{
              fontSize: '14pt',
              fontWeight: 900,
              color: colors.navyPrimary,
              margin: '2px 0 0 0',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            Official Answer Key Grid
          </h2>
        </div>

        <div style={{ fontSize: '7.5pt', color: colors.slateMuted, textAlign: 'right' }}>
          Total {questions.length} Questions • Verified Key
        </div>
      </div>

      {/* High-density Tabular Grid */}
      <div
        style={{
          border: `1px solid ${colors.cardBorder}`,
          borderRadius: '6px',
          overflow: 'hidden',
          marginBottom: '20px',
        }}
      >
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            textAlign: 'center',
            fontSize: '8pt',
          }}
        >
          <tbody>
            {rows.map((row, rIdx) => (
              <React.Fragment key={rIdx}>
                {/* Question Number Row */}
                <tr
                  style={{
                    backgroundColor: '#f1f5f9',
                    borderTop: rIdx > 0 ? `1px solid ${colors.cardBorder}` : 'none',
                    borderBottom: '1px solid #e2e8f0',
                  }}
                >
                  {row.map((q) => (
                    <th
                      key={`h-${q.questionNumber}`}
                      style={{
                        padding: '4px 2px',
                        fontSize: '7pt',
                        fontWeight: 800,
                        color: colors.slateHeader,
                        borderRight: `1px solid ${colors.cardBorder}`,
                        width: `${100 / columnsCount}%`,
                      }}
                    >
                      Q.{q.questionNumber}
                    </th>
                  ))}
                  {/* Fill empty cells if last row has fewer than columnsCount items */}
                  {Array.from({ length: columnsCount - row.length }).map((_, emptyIdx) => (
                    <th
                      key={`h-empty-${emptyIdx}`}
                      style={{
                        borderRight: emptyIdx < columnsCount - row.length - 1 ? `1px solid ${colors.cardBorder}` : 'none',
                        width: `${100 / columnsCount}%`,
                      }}
                    />
                  ))}
                </tr>

                {/* Answer Key Row */}
                <tr style={{ backgroundColor: rIdx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                  {row.map((q) => (
                    <td
                      key={`a-${q.questionNumber}`}
                      style={{
                        padding: '6px 2px',
                        fontSize: '9pt',
                        fontWeight: 900,
                        color: colors.brandDark,
                        borderRight: `1px solid ${colors.cardBorder}`,
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-block',
                          width: '20px',
                          height: '20px',
                          lineHeight: '20px',
                          borderRadius: '4px',
                          backgroundColor: colors.brandLight,
                          color: colors.brandPrimary,
                        }}
                      >
                        {q.correctOption}
                      </span>
                    </td>
                  ))}
                  {Array.from({ length: columnsCount - row.length }).map((_, emptyIdx) => (
                    <td
                      key={`a-empty-${emptyIdx}`}
                      style={{
                        borderRight: emptyIdx < columnsCount - row.length - 1 ? `1px solid ${colors.cardBorder}` : 'none',
                      }}
                    />
                  ))}
                </tr>
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {/* Scoring Calculation Formula Guide */}
      <div
        style={{
          border: `1px solid ${colors.cardBorder}`,
          borderRadius: '6px',
          padding: '10px 14px',
          backgroundColor: '#f8fafc',
          fontSize: '7.5pt',
          color: colors.slateBody,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <span style={{ fontWeight: 800, color: colors.navyPrimary }}>Score Formula: </span>
          <span>
            (Total Correct × {meta.marksPerQuestion}) — (Total Incorrect × {meta.negativeMarks}) = Raw Score
          </span>
        </div>
        <div style={{ color: colors.slateMuted }}>
          Maximum Marks: <strong>{meta.totalMarks}</strong>
        </div>
      </div>

      <PDFFooter />
    </div>
  );
};
