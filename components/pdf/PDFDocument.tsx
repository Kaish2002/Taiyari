import React from 'react';
import { PdfDocumentData, PdfRenderOptions } from '@/lib/pdf/types';
import { defaultPdfTheme, getPdfGlobalCss } from '@/lib/pdf/theme';
import { PDFWatermark } from './PDFWatermark';
import { PDFCover } from './PDFCover';
import { PDFInstructions } from './PDFInstructions';
import { PDFSectionHeader } from './PDFSectionHeader';
import { PDFQuestion } from './PDFQuestion';
import { PDFAnswerKey } from './PDFAnswerKey';
import { PDFHeader } from './PDFHeader';
import { PDFFooter } from './PDFFooter';

interface PDFDocumentProps {
  data: PdfDocumentData;
  options?: PdfRenderOptions;
  logoSrc?: string;
}

export const PDFDocument: React.FC<PDFDocumentProps> = ({
  data,
  options = {},
  logoSrc = '/logo.png',
}) => {
  const {
    includeExplanations = true,
    includeAnswerKey = true,
    includeWatermark = true,
    watermarkText,
    watermarkOpacity,
    watermarkRotation,
    watermarkFontSize,
  } = options;

  const { meta, sections } = data;

  // Flatten questions list for Answer Key
  const allQuestions = sections.flatMap((sec) => sec.questions);

  return (
    <div className="pdf-document-root" style={{ width: '100%', position: 'relative' }}>
      {/* Global Print & A4 Rules */}
      <style dangerouslySetInnerHTML={{ __html: getPdfGlobalCss(defaultPdfTheme) }} />

      {/* Subtle Anti-Circulation Watermark */}
      {includeWatermark && (
        <PDFWatermark
          text={watermarkText}
          opacity={watermarkOpacity}
          rotation={watermarkRotation}
          fontSize={watermarkFontSize}
        />
      )}

      {/* 1. Page 1: Premium Solved Paper Cover */}
      <PDFCover meta={meta} logoSrc={logoSrc} />

      {/* 2. Page 2: Examination Instructions & Marking Scheme */}
      <PDFInstructions meta={meta} />

      {/* 3. Question Pages organized by Section */}
      <div className="pdf-content-pages">
        {sections.map((section, sIdx) => {
          const firstQNum = section.questions[0]?.questionNumber;
          const lastQNum = section.questions[section.questions.length - 1]?.questionNumber;
          const questionRange = firstQNum && lastQNum ? `${firstQNum}–${lastQNum}` : undefined;

          return (
            <section key={section.id || sIdx} className="pdf-section-container" style={{ marginBottom: '16px' }}>
              {/* Running Header at the top of Section */}
              <PDFHeader meta={meta} sectionName={section.name} />

              {/* Section Divider */}
              <PDFSectionHeader
                sectionNumber={section.sectionNumber}
                sectionName={section.name}
                totalQuestions={section.totalQuestions}
                questionRange={questionRange}
              />

              {/* Questions Stream */}
              <div className="pdf-questions-list">
                {section.questions.map((question) => (
                  <PDFQuestion
                    key={question.questionNumber}
                    question={question}
                    includeExplanation={includeExplanations}
                  />
                ))}
              </div>

              {/* Running Footer at end of Section */}
              <PDFFooter />
            </section>
          );
        })}
      </div>

      {/* 4. Final Answer Key Grid */}
      {includeAnswerKey && allQuestions.length > 0 && (
        <PDFAnswerKey meta={meta} questions={allQuestions} />
      )}
    </div>
  );
};
