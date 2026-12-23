'use client';

import React, { useState } from 'react';
import { 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle, 
  Trash2, 
  Eye, 
  ChevronLeft, 
  ChevronRight,
  Sparkles,
  HelpCircle,
  X
} from 'lucide-react';
import { ImportQuestionRow } from '@/lib/utils/bulkImporter';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { isPictureFileName } from '@/lib/questions/zipPictures';

interface QuestionPreviewTableProps {
  rows: ImportQuestionRow[];
  selectedIndices: Set<number>;
  onToggleSelect: (index: number) => void;
  onToggleSelectAll: (select: boolean) => void;
  onRowChange: (index: number, field: keyof ImportQuestionRow, value: any) => void;
  onDeleteRow: (index: number) => void;
  totalFilteredCount: number;
  /** Subjects and topics to choose from. Without them the two columns are not shown. */
  subjectChoices?: Array<{ id: string; label: string }>;
  topicChoices?: Array<{ id: string; section_id: string; label: string }>;
}

const MISSING = 'border-rose-400 bg-rose-50 ring-1 ring-rose-300';
const PLAIN = 'border-slate-200 bg-white';

function Picture({ src, alt, large = false }: { src?: string | null; alt: string; large?: boolean }) {
  if (!src || isPictureFileName(src)) return null;
  return <img src={src} alt={alt} className={`mt-1.5 rounded-lg border border-slate-200 bg-white object-contain ${large ? 'max-h-64 max-w-full' : 'max-h-16'}`} />;
}

export const QuestionPreviewTable: React.FC<QuestionPreviewTableProps> = ({
  rows,
  selectedIndices,
  onToggleSelect,
  onToggleSelectAll,
  onRowChange,
  onDeleteRow,
  totalFilteredCount,
  subjectChoices = [],
  topicChoices = [],
}) => {
  const [pageSize, setPageSize] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [previewModalRow, setPreviewModalRow] = useState<ImportQuestionRow | null>(null);

  const totalPages = Math.ceil(rows.length / pageSize) || 1;
  const startIdx = (currentPage - 1) * pageSize;
  const pageRows = rows.slice(startIdx, startIdx + pageSize);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const isAllPageSelected = pageRows.length > 0 && pageRows.every((r) => selectedIndices.has(r.row_number - 1));

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-3">
      
      {/* Table Sub-header with pagination info */}
      <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2 font-bold text-slate-700">
          <span>Showing rows {rows.length === 0 ? 0 : startIdx + 1}–{Math.min(startIdx + pageSize, rows.length)} of {rows.length}</span>
          {rows.length !== totalFilteredCount && (
            <span className="text-slate-400 font-normal">({totalFilteredCount} total)</span>
          )}
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 text-slate-500 font-semibold">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="p-1 rounded-lg border border-slate-200 bg-white font-bold text-xs"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          <div className="flex items-center space-x-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-100"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-bold text-slate-700">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-100"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive Table */}
      <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-900 text-white uppercase text-[10px] font-black sticky top-0 z-10">
            <tr>
              <th className="py-3 px-3 text-center w-12">
                <input
                  type="checkbox"
                  checked={isAllPageSelected}
                  onChange={(e) => {
                    pageRows.forEach((r) => {
                      const origIdx = r.row_number - 1;
                      if (e.target.checked && r.is_valid) {
                        if (!selectedIndices.has(origIdx)) onToggleSelect(origIdx);
                      } else if (!e.target.checked) {
                        if (selectedIndices.has(origIdx)) onToggleSelect(origIdx);
                      }
                    });
                  }}
                  className="rounded"
                />
              </th>
              <th className="py-3 px-3 w-14">#</th>
              <th className="py-3 px-4 min-w-[260px]">Question</th>
              <th className="py-3 px-2 w-16">Answer</th>
              {subjectChoices.length > 0 && <th className="py-3 px-3 min-w-[170px]">Subject and topic</th>}
              <th className="py-3 px-2 min-w-[100px]">Difficulty</th>
              <th className="py-3 px-3 min-w-[140px]">Option A</th>
              <th className="py-3 px-3 min-w-[140px]">Option B</th>
              <th className="py-3 px-3 min-w-[140px]">Option C</th>
              <th className="py-3 px-3 min-w-[140px]">Option D</th>
              <th className="py-3 px-4 min-w-[200px]">Solution</th>
              <th className="py-3 px-3 text-right w-20">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {pageRows.map((row) => {
              const originalIdx = row.row_number - 1;
              const isSelected = selectedIndices.has(originalIdx);

              return (
                <tr
                  key={row.row_number}
                  className={`hover:bg-slate-50/90 transition-colors ${
                    !row.is_valid
                      ? 'bg-rose-50/40'
                      : row.is_duplicate
                      ? 'bg-amber-50/40'
                      : ''
                  }`}
                >
                  {/* Select Checkbox */}
                  <td className="py-3 px-3 text-center">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={!row.is_valid}
                      onChange={() => onToggleSelect(originalIdx)}
                      className="rounded text-brand-600"
                    />
                  </td>

                  {/* Row Number */}
                  <td className="py-3 px-3 font-mono font-bold text-slate-400">
                    #{row.row_number}
                  </td>

                  {/* Question Text with Live Edit */}
                  <td className="py-3 px-4">
                    <textarea
                      rows={2}
                      value={row.question_text}
                      onChange={(e) => onRowChange(originalIdx, 'question_text', e.target.value)}
                      className="w-full p-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-medium text-xs focus:ring-1 focus:ring-brand-500"
                    />
                    <div className="mt-1.5 space-y-1">
                    {row.is_valid ? (
                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Ready</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[10px]">
                        <AlertCircle className="w-3 h-3" />
                        <span>Error</span>
                      </span>
                    )}

                    {row.is_duplicate && (
                      <div className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-[10px] ml-1">
                        <span>Duplicate</span>
                      </div>
                    )}

                    {row.errors.map((err, eIdx) => (
                      <div key={eIdx} className="text-[10px] text-rose-600 font-semibold leading-tight">
                        • {err}
                      </div>
                    ))}

                    {row.warnings.map((warn, wIdx) => (
                      <div key={wIdx} className="text-[10px] text-amber-700 font-medium leading-tight">
                        ⚠ {warn}
                      </div>
                    ))}
                    </div>
                  </td>

                  {/* Correct Key */}
                  <td className="py-3 px-3">
                    <select
                      value={['A', 'B', 'C', 'D', 'E'].includes(row.correct_option) ? row.correct_option : ''}
                      onChange={(e) => onRowChange(originalIdx, 'correct_option', e.target.value)}
                      aria-label={`Correct answer of row ${row.row_number}`}
                      className={`w-full min-w-[56px] p-1.5 rounded-lg border font-bold text-xs ${
                        ['A', 'B', 'C', 'D', 'E'].includes(row.correct_option) ? 'border-emerald-300 bg-emerald-50 text-emerald-950' : MISSING
                      }`}
                    >
                      <option value="">?</option>
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                      {row.option_e && <option value="E">E</option>}
                    </select>
                  </td>

                  {subjectChoices.length > 0 && (
                      <td className="py-3 px-3">
                        <select
                          value={row.section_id || ''}
                          onChange={(e) => onRowChange(originalIdx, 'section_id', e.target.value || null)}
                          aria-label={`Subject of row ${row.row_number}`}
                          className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${row.section_id ? PLAIN : MISSING}`}
                        >
                          <option value="">Choose subject</option>
                          {subjectChoices.map((s) => (
                            <option key={s.id} value={s.id}>{s.label}</option>
                          ))}
                        </select>
                        <div className="h-1.5" />
                        <select
                          value={row.exam_topic_id || ''}
                          disabled={!row.section_id}
                          onChange={(e) => onRowChange(originalIdx, 'exam_topic_id', e.target.value || null)}
                          aria-label={`Topic of row ${row.row_number}`}
                          className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${row.exam_topic_id ? PLAIN : MISSING}`}
                        >
                          <option value="">Not set</option>
                          {topicChoices.filter((t) => t.section_id === row.section_id).map((t) => (
                            <option key={t.id} value={t.id}>{t.label}</option>
                          ))}
                        </select>
                        {row.ai_topic && row.exam_topic_id && <span className="text-[11px] text-slate-500">Suggested by AI</span>}
                      </td>
                  )}

                  {/* Difficulty */}
                  <td className="py-3 px-3">
                    <select
                      value={row.difficulty || ''}
                      onChange={(e) => onRowChange(originalIdx, 'difficulty', (e.target.value as any) || null)}
                      className="w-full p-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                    >
                      <option value="">Unrated</option>
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                    {row.ai_difficulty && row.difficulty && <span className="text-[11px] text-slate-500">Suggested by AI</span>}
                  </td>

                  {/* Option A */}
                  <td className="py-3 px-3">
                    <input
                      type="text"
                      value={row.option_a}
                      onChange={(e) => onRowChange(originalIdx, 'option_a', e.target.value)}
                      className={`w-full p-1.5 rounded-lg border text-xs ${row.option_a || row.option_a_image ? PLAIN : MISSING}`}
                    />
                    <Picture src={row.option_a_image} alt="Picture of option A" />
                  </td>

                  {/* Option B */}
                  <td className="py-3 px-3">
                    <input
                      type="text"
                      value={row.option_b}
                      onChange={(e) => onRowChange(originalIdx, 'option_b', e.target.value)}
                      className={`w-full p-1.5 rounded-lg border text-xs ${row.option_b || row.option_b_image ? PLAIN : MISSING}`}
                    />
                    <Picture src={row.option_b_image} alt="Picture of option B" />
                  </td>

                  {/* Option C */}
                  <td className="py-3 px-3">
                    <input
                      type="text"
                      value={row.option_c}
                      onChange={(e) => onRowChange(originalIdx, 'option_c', e.target.value)}
                      className={`w-full p-1.5 rounded-lg border text-xs ${row.option_c || row.option_c_image ? PLAIN : MISSING}`}
                    />
                    <Picture src={row.option_c_image} alt="Picture of option C" />
                  </td>

                  {/* Option D */}
                  <td className="py-3 px-3">
                    <input
                      type="text"
                      value={row.option_d}
                      onChange={(e) => onRowChange(originalIdx, 'option_d', e.target.value)}
                      className={`w-full p-1.5 rounded-lg border text-xs ${row.option_d || row.option_d_image ? PLAIN : MISSING}`}
                    />
                    <Picture src={row.option_d_image} alt="Picture of option D" />
                  </td>

                  {/* Solution */}
                  <td className="py-3 px-4">
                    <textarea
                      rows={2}
                      value={row.explanation}
                      onChange={(e) => onRowChange(originalIdx, 'explanation', e.target.value)}
                      className="w-full p-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs"
                    />
                  </td>

                  {/* Action Icons */}
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end space-x-1">
                      <button
                        type="button"
                        onClick={() => setPreviewModalRow(row)}
                        className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                        title="Render KaTeX Math Preview"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRow(originalIdx)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Remove Row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* KaTeX Single Question Live Render Modal */}
      {previewModalRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-brand-600" />
                <h4 className="text-base font-black text-slate-900">
                  Live KaTeX Preview (Row #{previewModalRow.row_number})
                </h4>
              </div>
              <button onClick={() => setPreviewModalRow(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="font-extrabold uppercase text-slate-400 block mb-1">Question Statement (English):</span>
                <MathRenderer content={previewModalRow.question_text} />
                <Picture src={previewModalRow.question_image} alt="Picture of the question" large />
              </div>

              {previewModalRow.question_text_hi && (
                <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-200">
                  <span className="font-extrabold uppercase text-teal-700 block mb-1">Hindi Statement (हिंदी):</span>
                  <MathRenderer content={previewModalRow.question_text_hi} />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {['A', 'B', 'C', 'D'].map((key) => {
                  const optText = key === 'A' ? previewModalRow.option_a : key === 'B' ? previewModalRow.option_b : key === 'C' ? previewModalRow.option_c : previewModalRow.option_d;
                  const optTextHi = key === 'A' ? previewModalRow.option_a_hi : key === 'B' ? previewModalRow.option_b_hi : key === 'C' ? previewModalRow.option_c_hi : previewModalRow.option_d_hi;
                  const isCorrect = previewModalRow.correct_option === key;
                  return (
                    <div
                      key={key}
                      className={`p-3 rounded-xl border flex flex-col space-y-1 ${
                        isCorrect ? 'bg-emerald-50 border-emerald-300 font-bold text-emerald-950' : 'bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-start space-x-2">
                        <span className="font-black text-xs">{key}:</span>
                        <div className="flex-1">
                          <MathRenderer content={optText} />
                          <Picture src={previewModalRow[`option_${key.toLowerCase()}_image` as 'option_a_image']} alt={`Picture of option ${key}`} large />
                        </div>
                      </div>
                      {optTextHi && (
                        <div className="text-[11px] text-teal-800 font-medium pl-4">
                          <MathRenderer content={optTextHi} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="font-extrabold uppercase text-slate-400 block mb-1">Solution / Explanation (English):</span>
                <MathRenderer content={previewModalRow.explanation} />
                <Picture src={previewModalRow.explanation_image} alt="Picture of the solution" large />
              </div>

              {previewModalRow.explanation_hi && (
                <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-200">
                  <span className="font-extrabold uppercase text-teal-700 block mb-1">Hindi Solution (हिंदी हल):</span>
                  <MathRenderer content={previewModalRow.explanation_hi} />
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t">
              <button
                type="button"
                onClick={() => setPreviewModalRow(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold text-xs"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default QuestionPreviewTable;
