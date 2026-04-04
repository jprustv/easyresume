"use client";

import React from 'react';
import { FileText, Download, Sparkles, CheckCircle, Loader2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import DOMPurify from 'isomorphic-dompurify';

interface SuccessViewProps {
  generatedHtml: string;
  isFetchingPreview: boolean;
  isDownloadingFinal: boolean;
  onDownload: () => void;
  onStartOver: () => void;
}

/**
 * Post-payment success view with preview, download, and "create new" CTA.
 */
const SuccessView: React.FC<SuccessViewProps> = ({
  generatedHtml,
  isFetchingPreview,
  isDownloadingFinal,
  onDownload,
  onStartOver,
}) => {
  const { t } = useLanguage();

  return (
    <div id="payment-success" className="max-w-4xl mx-auto mt-8 animate-fade-in px-1 sm:px-0">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-green-100 flex flex-col lg:flex-row">
        {/* Left: celebration */}
        <div className="w-full lg:w-1/2 bg-green-50 p-6 sm:p-8 text-center border-b lg:border-b-0 lg:border-r border-green-100 flex flex-col justify-center items-center gap-4">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
            <CheckCircle size={40} />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">{t('success.title')}</h2>
          <p className="text-gray-600 text-base sm:text-lg max-w-md mx-auto">
            {t('success.subtitle')}
          </p>
        </div>

        {/* Right: preview + actions */}
        <div className="w-full lg:w-1/2 p-4 sm:p-6 lg:p-8 flex flex-col gap-4">
          {/* Preview Area */}
          <div className="flex-1 bg-gray-100 rounded-xl p-3 sm:p-4 border shadow-inner min-h-[260px] sm:min-h-[320px] flex items-center justify-center overflow-hidden relative">
            {generatedHtml ? (
              <div className="w-full h-full overflow-y-auto max-h-[360px] sm:max-h-[480px] scrollbar-thin">
                <div className="transform origin-top-left scale-[0.55] sm:scale-[0.6] w-[190%] sm:w-[200%]">
                  <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(generatedHtml) }} className="bg-white shadow-lg min-h-[297mm] w-[210mm]" />
                </div>
              </div>
            ) : isFetchingPreview ? (
              <div className="text-gray-400 flex flex-col items-center">
                <Loader2 className="animate-spin mb-2" />
                <p>{t('preview.downloading')}</p>
              </div>
            ) : (
              <div className="text-gray-400 flex flex-col items-center">
                <FileText size={48} className="mb-2" />
                <p>{t('success.previewNotAvailable')}</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="w-full flex flex-col gap-3 justify-center mt-4">
            <button
              id="download-final-app"
              data-source="app-success"
              onClick={onDownload}
              disabled={isDownloadingFinal || isFetchingPreview}
              aria-busy={isDownloadingFinal || isFetchingPreview}
              className="w-full bg-primary text-white py-3 sm:py-4 px-4 sm:px-6 rounded-xl font-bold text-base sm:text-lg hover:bg-primary-dark shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all flex items-center justify-center gap-2 sm:gap-3 disabled:opacity-70"
            >
              {isDownloadingFinal ? (
                <>
                  <Loader2 className="animate-spin" />
                  <span>{t('success.downloadingPdf')}</span>
                </>
              ) : (
                <>
                  <Download size={22} className="sm:h-6 sm:w-6" /> {t('success.downloadPdf')}
                </>
              )}
            </button>

            <button
              onClick={onStartOver}
              className="w-full bg-white text-gray-700 border border-gray-300 py-3 px-4 sm:px-6 rounded-xl font-medium hover:bg-gray-50 hover:text-gray-900 transition-colors flex items-center justify-center gap-2"
            >
              <Sparkles size={18} /> {t('success.createNew')}
            </button>
            <p className="text-[11px] sm:text-xs text-center text-gray-400 mt-1">
              {t('success.resetWarning')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuccessView;
