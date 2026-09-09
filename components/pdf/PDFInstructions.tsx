import React from 'react';
import { PdfExamMeta } from '@/lib/pdf/types';
import { defaultPdfTheme } from '@/lib/pdf/theme';
import { PDFHeader } from './PDFHeader';
import { PDFFooter } from './PDFFooter';

interface PDFInstructionsProps {
  meta: PdfExamMeta;
}

export const PDFInstructions: React.FC<PDFInstructionsProps> = ({ meta }) => {
  const { colors } = defaultPdfTheme;

  // Build real instruction items derived from real exam metadata
  const derivedInstructions: string[] = [];

  derivedInstructions.push(
    `This test booklet contains ${meta.totalQuestions} questions. All questions are compulsory unless specified otherwise.`
  );

  derivedInstructions.push(
    `The total allocated duration for this examination is ${meta.durationMinutes} minutes.`
  );

  derivedInstructions.push(
    `Each question carries ${meta.marksPerQuestion} mark(s). Total maximum score is ${meta.totalMarks} marks.`
  );

  if (meta.negativeMarks > 0) {
    derivedInstructions.push(
      `Negative Marking: For every incorrect answer, ${meta.negativeMarks} mark(s) will be deducted.`
    );
  } else {
    derivedInstructions.push('There is no negative marking penalty for incorrect responses.');
  }

  derivedInstructions.push(
    meta.unattemptedRule || 'No marks will be awarded or deducted for unattempted questions.'
  );

  // Append any paper-specific instructions provided in the database metadata
  if (Array.isArray(meta.instructions) && meta.instructions.length > 0) {
    meta.instructions.forEach((inst) => {
      if (inst && !derivedInstructions.includes(inst)) {
        derivedInstructions.push(inst);
      }
    });
  }

  return (
    <div
      className="pdf-instructions-page page-break-after"
      style={{
        width: '100%',
        minHeight: '265mm',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '0',
        backgroundColor: '#ffffff',
        position: 'relative',
        zIndex: 2,
        boxSizing: 'border-box',
      }}
    >
      <div>
        <PDFHeader meta={meta} sectionName="General Instructions" />

        {/* Page Title */}
        <div
          style={{
            borderBottom: `2px solid ${colors.navyPrimary}`,
            paddingBottom: '8px',
            marginBottom: '18px',
          }}
        >
          <div style={{ fontSize: '7.5pt', fontWeight: 800, color: colors.brandPrimary, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Official Guidelines
          </div>
          <h2
            style={{
              fontSize: '15pt',
              fontWeight: 900,
              color: colors.navyPrimary,
              margin: '2px 0 0 0',
              textTransform: 'uppercase',
              letterSpacing: '0.02em',
            }}
          >
            Examination Scheme & Instructions
          </h2>
        </div>

        {/* Exam Parameters Table */}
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
              fontSize: '8.5pt',
            }}
          >
            <tbody>
              <tr style={{ borderBottom: `1px solid ${colors.cardBorder}`, backgroundColor: '#f8fafc' }}>
                <td style={{ padding: '8px 12px', fontWeight: 700, color: colors.slateHeader, width: '40%' }}>
                  Examination / Paper
                </td>
                <td style={{ padding: '8px 12px', fontWeight: 800, color: colors.navyPrimary }}>
                  {meta.examName} {meta.tier ? `(${meta.tier})` : ''} — {meta.year}
                </td>
              </tr>
              <tr style={{ borderBottom: `1px solid ${colors.cardBorder}` }}>
                <td style={{ padding: '8px 12px', fontWeight: 700, color: colors.slateHeader }}>
                  Shift / Session
                </td>
                <td style={{ padding: '8px 12px', color: colors.slateBody }}>
                  {meta.shift || 'Shift 1'} {meta.examDate ? `• Held on ${meta.examDate}` : ''}
                </td>
              </tr>
              <tr style={{ borderBottom: `1px solid ${colors.cardBorder}`, backgroundColor: '#f8fafc' }}>
                <td style={{ padding: '8px 12px', fontWeight: 700, color: colors.slateHeader }}>
                  Total Number of Questions
                </td>
                <td style={{ padding: '8px 12px', fontWeight: 800, color: colors.navyPrimary }}>
                  {meta.totalQuestions} Questions
                </td>
              </tr>
              <tr style={{ borderBottom: `1px solid ${colors.cardBorder}` }}>
                <td style={{ padding: '8px 12px', fontWeight: 700, color: colors.slateHeader }}>
                  Maximum Allotted Time
                </td>
                <td style={{ padding: '8px 12px', color: colors.slateBody }}>
                  {meta.durationMinutes} Minutes
                </td>
              </tr>
              <tr style={{ borderBottom: `1px solid ${colors.cardBorder}`, backgroundColor: '#f8fafc' }}>
                <td style={{ padding: '8px 12px', fontWeight: 700, color: colors.slateHeader }}>
                  Maximum Marks
                </td>
                <td style={{ padding: '8px 12px', fontWeight: 800, color: colors.navyPrimary }}>
                  {meta.totalMarks} Marks ({meta.marksPerQuestion} Marks per question)
                </td>
              </tr>
              <tr>
                <td style={{ padding: '8px 12px', fontWeight: 700, color: colors.slateHeader }}>
                  Negative Marking Scheme
                </td>
                <td style={{ padding: '8px 12px', fontWeight: 800, color: meta.negativeMarks > 0 ? colors.saffronAccent : colors.slateBody }}>
                  {meta.negativeMarks > 0 ? `-${meta.negativeMarks} Marks for each incorrect attempt` : 'Nil'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Numbered Instructions List */}
        <div style={{ marginBottom: '24px' }}>
          <div
            style={{
              fontSize: '9.5pt',
              fontWeight: 800,
              color: colors.navyPrimary,
              marginBottom: '10px',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            Candidate Instructions & Rules
          </div>

          <ol
            style={{
              margin: '0',
              paddingLeft: '18px',
              fontSize: '8.5pt',
              color: colors.slateBody,
              lineHeight: 1.7,
            }}
          >
            {derivedInstructions.map((instruction, idx) => (
              <li key={idx} style={{ marginBottom: '6px' }}>
                {instruction}
              </li>
            ))}
          </ol>
        </div>

        {/* Verification & Academic Integrity Notice */}
        <div
          style={{
            backgroundColor: '#f8fafc',
            borderLeft: `3px solid ${colors.brandPrimary}`,
            padding: '10px 14px',
            borderRadius: '0 6px 6px 0',
            fontSize: '8pt',
            lineHeight: 1.5,
          }}
        >
          <div style={{ fontWeight: 800, color: colors.navyPrimary, marginBottom: '2px' }}>
            Answer Key & Solution Verification Notice
          </div>
          <div style={{ color: colors.slateMuted }}>
            All answers and solutions in this booklet have been cross-checked with the official commission final answer key.
            Comprehensive step-by-step mathematical proofs and reasoning methods are provided for in-depth revision.
          </div>
        </div>
      </div>

      <PDFFooter />
    </div>
  );
};
