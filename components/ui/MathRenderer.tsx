'use client';

import React from 'react';
import katex from 'katex';

interface MathRendererProps {
  content?: string;
  text?: string;
  className?: string;
}

export const MathRenderer: React.FC<MathRendererProps> = ({ content, text, className = '' }) => {
  const raw = content || text || '';
  if (!raw) return null;

  // Process text: unescape literal \n, parse bold, italic, and KaTeX math
  const renderFormattedText = (rawText: string) => {
    // Split by display math $$...$$ and inline math $...$
    const mathParts = rawText.split(/(\$\$[\s\S]+?\$\$|\$[^\$\n]+?\$)/g);

    return mathParts.map((part, partIdx) => {
      // 1. Display math: $$ ... $$
      if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
        const math = part.slice(2, -2).trim();
        try {
          const html = katex.renderToString(math, { displayMode: true, throwOnError: false });
          return (
            <span
              key={partIdx}
              dangerouslySetInnerHTML={{ __html: html }}
              className="my-3 block text-center overflow-x-auto text-current font-medium"
            />
          );
        } catch {
          return <span key={partIdx} className="font-mono text-current">{part}</span>;
        }
      }

      // 2. Inline math: $ ... $
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        const math = part.slice(1, -1).trim();
        try {
          const html = katex.renderToString(math, { displayMode: false, throwOnError: false });
          return (
            <span
              key={partIdx}
              dangerouslySetInnerHTML={{ __html: html }}
              // Fractions are taller than a line: without room they touch the line above and below
              className={`inline-block px-1 text-current font-medium ${/\\[dt]?frac/.test(math) ? 'py-1' : ''}`}
            />
          );
        } catch {
          return <span key={partIdx} className="font-mono text-current">{part}</span>;
        }
      }

      // 3. Regular text: Parse Markdown bold (**text**) and italic (*text*)
      // A typed-out "\n" is a line break, but only here: in maths it starts \nu, \neq and \nabla
      return renderMarkdownSegments(part.replace(/\\n/g, '\n'), partIdx);
    });
  };

  const renderMarkdownSegments = (textSegment: string, parentIdx: number) => {
    // Split by bold (**text**)
    const boldParts = textSegment.split(/(\*\*[^\*]+\*\*)/g);

    return boldParts.map((boldChunk, boldIdx) => {
      if (boldChunk.startsWith('**') && boldChunk.endsWith('**') && boldChunk.length > 4) {
        const boldText = boldChunk.slice(2, -2);
        return (
          <strong key={`${parentIdx}-${boldIdx}`} className="font-black text-current">
            {boldText}
          </strong>
        );
      }

      // Split by italic (*text*)
      const italicParts = boldChunk.split(/(\*[^\*]+\*)/g);
      return italicParts.map((italicChunk, italicIdx) => {
        if (italicChunk.startsWith('*') && italicChunk.endsWith('*') && italicChunk.length > 2) {
          const italicText = italicChunk.slice(1, -1);
          return (
            <em key={`${parentIdx}-${boldIdx}-${italicIdx}`} className="italic font-semibold text-current">
              {italicText}
            </em>
          );
        }

        return (
          <span key={`${parentIdx}-${boldIdx}-${italicIdx}`} className="whitespace-pre-line text-current font-medium">
            {italicChunk}
          </span>
        );
      });
    });
  };

  return (
    <div className={`leading-relaxed text-current font-medium ${className}`}>
      {renderFormattedText(raw)}
    </div>
  );
};

export default MathRenderer;
