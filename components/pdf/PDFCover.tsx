import React from 'react';
import { PdfExamMeta } from '@/lib/pdf/types';
import { defaultPdfTheme } from '@/lib/pdf/theme';

interface PDFCoverProps {
  meta: PdfExamMeta;
  logoSrc?: string;
}

export const PDFCover: React.FC<PDFCoverProps> = ({
  meta,
  logoSrc = '/logo.png',
}) => {
  const { colors, dimensions } = defaultPdfTheme;

  return (
    <div
      className="pdf-cover-page page-break-after"
      style={{
        width: '100%',
        minHeight: '265mm', // fits snugly within A4 with margins
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '16mm 14mm 12mm 14mm',
        backgroundColor: '#ffffff',
        border: `2px solid ${colors.brandDark}`,
        borderRadius: '4px',
        position: 'relative',
        zIndex: 2,
        boxSizing: 'border-box',
      }}
    >
      {/* Decorative Inner Border Accent */}
      <div
        style={{
          position: 'absolute',
          top: '3mm',
          left: '3mm',
          right: '3mm',
          bottom: '3mm',
          border: `1px solid ${colors.cardBorder}`,
          pointerEvents: 'none',
        }}
      />

      {/* Top: Header Branding & Badges */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `2px solid ${colors.brandPrimary}`,
            paddingBottom: '12px',
            marginBottom: '24px',
          }}
        >
          {/* Logo & Brand Identity */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoSrc}
              alt="Taiyari Book Logo"
              style={{
                height: '42px',
                width: 'auto',
                objectFit: 'contain',
              }}
            />
            <div>
              <div
                style={{
                  fontSize: '16pt',
                  fontWeight: 900,
                  letterSpacing: '0.02em',
                  color: colors.navyPrimary,
                  lineHeight: 1.1,
                }}
              >
                {defaultPdfTheme.brandName}
              </div>
              <div
                style={{
                  fontSize: '7pt',
                  fontWeight: 700,
                  color: colors.brandPrimary,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                }}
              >
                Authentic Exam Preparation
              </div>
            </div>
          </div>

          {/* Solved Paper Badge */}
          <div
            style={{
              backgroundColor: colors.brandLight,
              border: `1.5px solid ${colors.brandPrimary}`,
              borderRadius: '6px',
              padding: '6px 14px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: '8pt',
                fontWeight: 900,
                letterSpacing: '0.15em',
                color: colors.brandDark,
                textTransform: 'uppercase',
              }}
            >
              {meta.paperType || 'SOLVED PAPER'}
            </div>
            <div
              style={{
                fontSize: '6.5pt',
                fontWeight: 700,
                color: colors.slateMuted,
                textTransform: 'uppercase',
              }}
            >
              Official Verified Key
            </div>
          </div>
        </div>

        {/* Center Title Block: Exam Name, Tier, Year, Date/Shift */}
        <div style={{ textAlign: 'center', marginTop: '30px', marginBottom: '25px' }}>
          <div
            style={{
              display: 'inline-block',
              fontSize: '8.5pt',
              fontWeight: 800,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: colors.saffronAccent,
              backgroundColor: colors.saffronBg,
              padding: '4px 14px',
              borderRadius: '20px',
              marginBottom: '14px',
              border: `1px solid ${colors.saffronAccent}33`,
            }}
          >
            Previous Year Question Paper
          </div>

          <h1
            style={{
              fontSize: '32pt',
              fontWeight: 900,
              color: colors.navyPrimary,
              margin: '0 0 6px 0',
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
            }}
          >
            {meta.examName}
          </h1>

          {meta.tier && (
            <div
              style={{
                fontSize: '18pt',
                fontWeight: 800,
                color: colors.brandPrimary,
                marginBottom: '10px',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              {meta.tier}
            </div>
          )}

          <div
            style={{
              fontSize: '22pt',
              fontWeight: 900,
              color: colors.navyDark,
              marginBottom: '16px',
            }}
          >
            {meta.year}
          </div>

          {(meta.examDate || meta.shift) && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '10.5pt',
                fontWeight: 700,
                color: colors.slateHeader,
                backgroundColor: '#f8fafc',
                border: `1px solid ${colors.cardBorder}`,
                padding: '8px 22px',
                borderRadius: '8px',
              }}
            >
              {meta.examDate && <span>{meta.examDate}</span>}
              {meta.examDate && meta.shift && <span>•</span>}
              {meta.shift && <span style={{ color: colors.brandPrimary }}>{meta.shift}</span>}
            </div>
          )}
        </div>

        {/* Paper Statistics Grid (4 Key Metrics) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '12px',
            marginTop: '36px',
            marginBottom: '32px',
          }}
        >
          <div
            style={{
              backgroundColor: '#f8fafc',
              border: `1px solid ${colors.cardBorder}`,
              borderRadius: '6px',
              padding: '12px 10px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '15pt', fontWeight: 900, color: colors.navyPrimary }}>
              {meta.totalQuestions}
            </div>
            <div style={{ fontSize: '7.5pt', fontWeight: 700, color: colors.slateMuted, textTransform: 'uppercase' }}>
              Questions
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#f8fafc',
              border: `1px solid ${colors.cardBorder}`,
              borderRadius: '6px',
              padding: '12px 10px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '15pt', fontWeight: 900, color: colors.navyPrimary }}>
              {meta.durationMinutes}m
            </div>
            <div style={{ fontSize: '7.5pt', fontWeight: 700, color: colors.slateMuted, textTransform: 'uppercase' }}>
              Duration
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#f8fafc',
              border: `1px solid ${colors.cardBorder}`,
              borderRadius: '6px',
              padding: '12px 10px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '15pt', fontWeight: 900, color: colors.navyPrimary }}>
              {meta.totalMarks}
            </div>
            <div style={{ fontSize: '7.5pt', fontWeight: 700, color: colors.slateMuted, textTransform: 'uppercase' }}>
              Total Marks
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#f8fafc',
              border: `1px solid ${colors.cardBorder}`,
              borderRadius: '6px',
              padding: '12px 10px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '15pt', fontWeight: 900, color: colors.saffronAccent }}>
              -{meta.negativeMarks}
            </div>
            <div style={{ fontSize: '7.5pt', fontWeight: 700, color: colors.slateMuted, textTransform: 'uppercase' }}>
              Neg. Marking
            </div>
          </div>
        </div>

        {/* Highlight Banner / Features List */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: `1px dashed ${colors.cardBorder}`,
            borderRadius: '6px',
            padding: '12px 16px',
            fontSize: '8pt',
            color: colors.slateBody,
            lineHeight: 1.6,
          }}
        >
          <div style={{ fontWeight: 800, color: colors.brandDark, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Booklet Features
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 16px' }}>
            <div>✓ Section-wise Question Arrangement</div>
            <div>✓ Detailed Step-by-Step Verified Solutions</div>
            <div>✓ Full Answer Key Grid at End of Booklet</div>
            <div>✓ Official Marking Scheme & Question Formats</div>
          </div>
        </div>
      </div>

      {/* Bottom Footer: Authority, Website & Disclaimer */}
      <div
        style={{
          borderTop: `1.5px solid ${colors.brandPrimary}`,
          paddingTop: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ fontSize: '8pt', fontWeight: 800, color: colors.navyPrimary }}>
            {defaultPdfTheme.brandName} Editorial Board
          </div>
          <div style={{ fontSize: '7pt', color: colors.slateMuted }}>
            Authentic questions compiled from official candidate question papers.
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '8.5pt', fontWeight: 800, color: colors.brandPrimary }}>
            {defaultPdfTheme.websiteUrl.replace(/^https?:\/\//, '')}
          </div>
          <div style={{ fontSize: '6.5pt', color: colors.slateMuted, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Online Mock Tests • Shift PYQs • Current Affairs
          </div>
        </div>
      </div>
    </div>
  );
};
