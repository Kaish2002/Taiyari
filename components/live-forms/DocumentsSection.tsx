'use client';

import React, { useState } from 'react';
import { FileText, Download } from 'lucide-react';
import { LiveForm, LiveFormDocument } from '@/lib/types';
import { DocumentItem } from './DocumentItem';
import { DocumentPreviewModal } from './DocumentPreviewModal';

interface DocumentsSectionProps {
  form: LiveForm;
}

export const DocumentsSection: React.FC<DocumentsSectionProps> = ({ form }) => {
  const [previewDoc, setPreviewDoc] = useState<LiveFormDocument | null>(null);

  // Normalize documents list
  let docList: LiveFormDocument[] = [];

  if (Array.isArray(form.documents) && form.documents.length > 0) {
    docList = form.documents;
  } else if (form.notification_file || form.notification_url) {
    // Fallback: If no explicit documents array exists, include official notification PDF
    docList = [
      {
        id: `doc-notif-${form.id}`,
        title: `${form.title} Official Notification`,
        description: `Official detailed recruitment notification published by ${form.organization}.`,
        type: 'Official Notification',
        url: form.notification_file || form.notification_url || '#',
        download_url: form.notification_file || form.notification_url || '#',
        is_verified: form.is_verified ?? true,
      },
    ];
  }

  // Gracefully hide if no documents exist
  if (docList.length === 0) {
    return null;
  }

  return (
    <>
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                Official Documents & Downloads
              </h2>
              <p className="text-xs text-slate-500">
                Verified official recruitment PDFs, detailed syllabus, and official commission gazettes.
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-slate-100 text-slate-700">
            {docList.length} {docList.length === 1 ? 'Document' : 'Documents'} Available
          </span>
        </div>

        {/* Documents Stack */}
        <div className="space-y-3">
          {docList.map((doc, idx) => (
            <DocumentItem
              key={doc.id || `doc-${idx}`}
              document={doc}
              onPreview={(d) => setPreviewDoc(d)}
            />
          ))}
        </div>
      </div>

      {/* Document Preview Modal */}
      {previewDoc && (
        <DocumentPreviewModal
          document={previewDoc}
          isOpen={Boolean(previewDoc)}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </>
  );
};

export default DocumentsSection;
