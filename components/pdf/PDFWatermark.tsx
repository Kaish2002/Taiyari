import React from 'react';
import {
  getWatermarkSvgDataUri,
  WatermarkConfig,
  DEFAULT_WATERMARK_TEXT,
  DEFAULT_WATERMARK_OPACITY,
  DEFAULT_WATERMARK_ROTATION,
  DEFAULT_WATERMARK_FONT_SIZE,
  generateWatermarkSvg,
  escapeSvgText,
} from '@/lib/pdf/watermark';

export {
  getWatermarkSvgDataUri,
  DEFAULT_WATERMARK_TEXT,
  DEFAULT_WATERMARK_OPACITY,
  DEFAULT_WATERMARK_ROTATION,
  DEFAULT_WATERMARK_FONT_SIZE,
  generateWatermarkSvg,
  escapeSvgText,
};
export type { WatermarkConfig };

export interface PDFWatermarkProps extends WatermarkConfig {}

export const PDFWatermark: React.FC<PDFWatermarkProps> = (props) => {
  const svgDataUri = getWatermarkSvgDataUri(props);

  return (
    <div
      className="pdf-watermark-layer"
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
        backgroundImage: `url("${svgDataUri}")`,
        backgroundRepeat: 'repeat',
      }}
    />
  );
};
