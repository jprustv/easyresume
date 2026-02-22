"use client";

import React, { useRef } from 'react';
import { UploadCloud, FileType, Sparkles, AlertCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface UploadStepProps {
  isParsing: boolean;
  parseError: string | null;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDrop: (e: React.DragEvent) => void;
  onStartScratch: () => void;
}

/**
 * Step 1 — upload a resume PDF or start from scratch.
 */
const UploadStep: React.FC<UploadStepProps> = ({ isParsing, parseError, onFileSelect, onDrop, onStartScratch }) => {
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div id="analyzing-section" className="max-w-2xl mx-auto mt-16 text-center">
      <h2 className="text-3xl font-extrabold text-gray-900 mb-4">{t('upload.title')}</h2>
      <p className="text-gray-600 mb-10 text-lg">{t('upload.subtitle')}</p>

      <div
        className={`border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${isParsing ? 'bg-gray-50 border-primary opacity-50 cursor-wait' : 'border-gray-300 hover:border-primary hover:bg-white bg-gray-50/50'}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={!isParsing ? onDrop : undefined}
        onClick={() => !isParsing && fileInputRef.current?.click()}
      >
        {isParsing ? (
          <div className="animate-pulse flex flex-col items-center">
            <Sparkles size={48} className="text-primary mb-4" />
            <h3 className="text-xl font-semibold text-gray-800">{t('upload.analyzingTitle')}</h3>
            <p className="text-gray-500">{t('upload.analyzingSubtitle')}</p>
          </div>
        ) : (
          <>
            <UploadCloud size={64} className="text-gray-400 mb-6" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">{t('upload.uploadTitle')}</h3>
            <p className="text-gray-500 mb-8 max-w-sm mx-auto">{t('upload.uploadSubtitle')}</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="bg-primary text-white px-8 py-3 rounded-full font-medium hover:bg-primary-dark transition-colors shadow-sm text-lg">
                {t('upload.selectPdf')}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onStartScratch();
                }}
                className="px-8 py-3 rounded-full font-medium border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm text-lg"
              >
                {t('upload.startScratch')}
              </button>
            </div>
          </>
        )}
        <input id="resume-upload" data-testid="resume-upload-input" ref={fileInputRef} type="file" className="hidden" accept=".pdf" onChange={onFileSelect} disabled={isParsing} />
      </div>

      {parseError && (
        <div className="mt-6 p-4 bg-red-50 text-red-700 rounded-lg text-sm text-left flex gap-3 items-start border border-red-100">
          <AlertCircle size={20} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">{t('upload.parsingIssue')}</p>
            <p>{parseError}</p>
            <p className="mt-1 opacity-80">{t('upload.parsingIssueSubtitle')}</p>
          </div>
        </div>
      )}

      <div className="mt-8 text-sm text-gray-400 flex justify-center gap-8">
        <span className="flex items-center gap-2"><FileType size={16} /> {t('upload.supportsPdf')}</span>
        <span className="flex items-center gap-2"><Sparkles size={16} /> {t('upload.poweredBy')}</span>
      </div>
    </div>
  );
};

export default UploadStep;
