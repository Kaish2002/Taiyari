'use client';

import React, { useState, useEffect } from 'react';
import { ArrowRight, Check, Sparkles, HelpCircle, RotateCcw } from 'lucide-react';
import { CANONICAL_FIELDS, ColumnMappingConfig, detectColumnMappings } from '@/lib/utils/bulkImporter';

interface ColumnMapperProps {
  detectedHeaders: string[];
  mapping: ColumnMappingConfig;
  onChangeMapping: (newMapping: ColumnMappingConfig) => void;
  sampleRows?: Record<string, string>[];
}

const STORAGE_KEY = 'taiyaribook_saved_column_mappings';

export const ColumnMapper: React.FC<ColumnMapperProps> = ({
  detectedHeaders,
  mapping,
  onChangeMapping,
  sampleRows = [],
}) => {
  const [savedMemoryFound, setSavedMemoryFound] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setSavedMemoryFound(true);
      }
    } catch {}
  }, []);

  const handleFieldSelect = (sourceHeader: string, targetField: string) => {
    const updated = { ...mapping };
    if (!targetField || targetField === 'ignore') {
      delete updated[sourceHeader];
    } else {
      updated[sourceHeader] = targetField;
    }
    onChangeMapping(updated);

    // Save to localStorage
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  const handleResetAutoDetect = () => {
    const auto = detectColumnMappings(detectedHeaders);
    onChangeMapping(auto);
  };

  const handleApplySavedMemory = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const merged = { ...mapping };
        detectedHeaders.forEach((h) => {
          if (parsed[h]) merged[h] = parsed[h];
        });
        onChangeMapping(merged);
      }
    } catch {}
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
            <span>Step 2: Intelligent Column Mapping</span>
            <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[10px] font-extrabold uppercase">
              {Object.keys(mapping).length} of {detectedHeaders.length} Mapped
            </span>
          </h3>
          <p className="text-xs text-slate-500">
            Map columns from your spreadsheet to TaiyariBook system fields. Mappings are automatically remembered for future uploads.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          {savedMemoryFound && (
            <button
              type="button"
              onClick={handleApplySavedMemory}
              className="px-3 py-1.5 rounded-xl border border-brand-200 bg-brand-50/50 hover:bg-brand-50 text-brand-700 text-xs font-bold transition-colors flex items-center space-x-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Load Saved Mapping</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleResetAutoDetect}
            className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold transition-colors flex items-center space-x-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Auto Detect</span>
          </button>
        </div>
      </div>

      {/* Mapping Table */}
      <div className="overflow-x-auto border border-slate-100 rounded-2xl">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase text-[10px]">
            <tr>
              <th className="py-3 px-4 w-1/4">Your CSV Column Header</th>
              <th className="py-3 px-3 w-8 text-center"></th>
              <th className="py-3 px-4 w-1/3">TaiyariBook System Field</th>
              <th className="py-3 px-4">Sample Data (Row 1)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {detectedHeaders.map((header) => {
              const currentTarget = mapping[header] || '';
              const sampleVal = sampleRows.length > 0 ? sampleRows[0][header] || '' : '';
              const matchedFieldObj = CANONICAL_FIELDS.find((f) => f.key === currentTarget);
              const isRequired = matchedFieldObj?.required;

              return (
                <tr key={header} className="hover:bg-slate-50/80 transition-colors">
                  {/* Source Header */}
                  <td className="py-3 px-4 font-bold text-slate-800 font-mono">
                    {header}
                  </td>

                  {/* Arrow Indicator */}
                  <td className="py-3 px-3 text-center text-slate-300">
                    <ArrowRight className="w-4 h-4 mx-auto text-brand-600" />
                  </td>

                  {/* Target Field Selector */}
                  <td className="py-3 px-4">
                    <select
                      value={currentTarget || 'ignore'}
                      onChange={(e) => handleFieldSelect(header, e.target.value)}
                      className={`w-full p-2 rounded-xl border text-xs font-bold transition-colors ${
                        currentTarget
                          ? isRequired
                            ? 'bg-emerald-50/60 border-emerald-300 text-emerald-950 font-black'
                            : 'bg-brand-50/50 border-brand-300 text-brand-950'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      <option value="ignore">— Ignore this column —</option>
                      <optgroup label="Required Fields">
                        {CANONICAL_FIELDS.filter((f) => f.required).map((f) => (
                          <option key={f.key} value={f.key}>
                            {f.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Optional Details">
                        {CANONICAL_FIELDS.filter((f) => !f.required).map((f) => (
                          <option key={f.key} value={f.key}>
                            {f.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </td>

                  {/* Sample Value */}
                  <td className="py-3 px-4 text-slate-500 font-mono text-[11px] truncate max-w-xs">
                    {sampleVal ? (
                      <span className="text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {sampleVal.length > 50 ? `${sampleVal.slice(0, 50)}...` : sampleVal}
                      </span>
                    ) : (
                      <span className="text-slate-300 italic">Empty in row 1</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Required Fields Checklist */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
        <div className="font-bold text-slate-700 flex items-center space-x-1.5">
          <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
          <span>Required Fields Status for Valid Question Import:</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {CANONICAL_FIELDS.filter((f) => f.required).map((rf) => {
            const isMapped = Object.values(mapping).includes(rf.key);
            return (
              <div
                key={rf.key}
                className={`p-2 rounded-xl border flex items-center space-x-2 text-[11px] font-bold ${
                  isMapped
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] ${
                    isMapped ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                  }`}
                >
                  {isMapped ? '✓' : '!'}
                </div>
                <span>{rf.label.replace(' *', '')}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ColumnMapper;
