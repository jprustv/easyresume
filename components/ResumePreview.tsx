import React, { useState, useRef, useEffect } from 'react';
import analytics from '../lib/analytics';
import { Loader2, Download } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useAuth } from '../contexts/AuthContext';
import AuthModal from './AuthModal';
import downloadFromApi from '../lib/download';
import DOMPurify from 'isomorphic-dompurify';

interface ResumePreviewProps {
  htmlContent: string;
  hideHeader?: boolean;
  isPreviewLoading?: boolean;
  savedResumeId?: string | null;
  templateId?: string;
  /** Called after a successful PDF download completes, with the resumeId */
  onDownloadComplete?: (resumeId: string) => void;
}

const ResumePreview: React.FC<ResumePreviewProps> = ({ htmlContent, hideHeader = false, isPreviewLoading = false, savedResumeId, templateId, onDownloadComplete }) => {
  const { language, t } = useLanguage();
  const { showError } = useNotification();
  const { user } = useAuth();
  const isLoading = isPreviewLoading;
  const [isDownloading, setIsDownloading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  // ── Auth gate state ─────────────────────
  const [showAuthGate, setShowAuthGate] = useState(false);
  const [pendingDownload, setPendingDownload] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 767);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // PDF helper wired to AWS Lambda via API Gateway `resume-pdf` route.
  // Use the public env var injected at build time. This must be set in local
  // development and production (NEXT_PUBLIC_* variables are inlined by Next.js).
  const RESUME_PDF_ENDPOINT =
    (typeof process !== 'undefined' && (process.env.NEXT_PUBLIC_RESUME_PDF_ENDPOINT as string)) || '';

  if (!RESUME_PDF_ENDPOINT) {
    // Fail fast for debugging: if the environment variable isn't set, throw
    // an explicit error rather than silently hitting a hardcoded value.
    throw new Error('NEXT_PUBLIC_RESUME_PDF_ENDPOINT is not set. Please add it to your .env or environment config.');
  }

  const base64ToBlob = (base64: string, mime = 'application/pdf') => {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  };

  const csvNumbersToBlob = (csv: string, mime = 'application/pdf') => {
    const numbers = csv.split(',').map(s => Number(s.trim()));
    const uint8 = new Uint8Array(numbers);
    return new Blob([uint8], { type: mime });
  };

  const generateServerPdfBlob = async (html: string, fileName: string): Promise<Blob> => {
    const res = await fetch(RESUME_PDF_ENDPOINT,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ html, fileName }),
      },
    );

    if (!res.ok) {
      throw new Error('Failed to generate PDF via resume-pdf API');
    }

    const contentType = res.headers.get('content-type') || '';
    const mediaType = contentType.split(';')[0].trim().toLowerCase();

    // JSON fallback (pdfBase64)
    if (mediaType === 'application/json') {
      const json = await res.json();
      const pdfBase64OrNumbers = json?.pdfBase64;
      if (!pdfBase64OrNumbers) {
        throw new Error('PDF response missing `pdfBase64` property');
      }

      // Detect if the returned property is a CSV of numbers
      if (typeof pdfBase64OrNumbers === 'string' && /^[0-9,\s]+$/.test(pdfBase64OrNumbers.slice(0, 50))) {
        return csvNumbersToBlob(pdfBase64OrNumbers);
      }

      // Otherwise assume it's a base64-encoded string
      return base64ToBlob(pdfBase64OrNumbers as string);
    }

    // PDF binary
    if (contentType.includes('application/pdf') || mediaType === 'application/pdf') {
      return await res.blob();
    }

    // Other error responses
    const bodyText = await res.text();
    try {
      const json = JSON.parse(bodyText);
      if (json && json.error) throw new Error(json.error);
    } catch (e) {
      // If parsing fails, throw the raw text for easier debugging
      throw new Error(bodyText || 'Unknown error from PDF generation endpoint');
    }
    // Unreachable but satisfies TS strict return type
    throw new Error('Unexpected response format from PDF generation endpoint');
  };

  // PAID DOWNLOAD (No Watermark)
  // ── Download PDF: generate via Lambda, upload to Supabase, then download ──
  const handleDownload = async () => {
    if (!printRef.current || !user?.id) return;
    setIsDownloading(true);

    try {
      analytics.trackEvent('download_started', { userId: user.id, language });

      // 1. Generate PDF via Lambda
      const finalPdfBlob = await generateServerPdfBlob(
        printRef.current.innerHTML,
        'resume_final.pdf',
      );
      if (!finalPdfBlob) throw new Error('PDF generation failed');

      // 2. Upload PDF to Supabase
      const formData = new FormData();
      formData.append('file', finalPdfBlob);
      formData.append('userId', user.id);
      formData.append('type', 'final');
      formData.append('html', htmlContent);
      if (savedResumeId) formData.append('existingResumeId', savedResumeId);
      if (templateId) formData.append('templateId', templateId);

      const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!uploadRes.ok) throw new Error('Failed to upload resume');

      const { resumeId } = await uploadRes.json();
      if (!resumeId) throw new Error('Missing resumeId from upload');

      // 3. Download via API (ownership-checked)
      await downloadFromApi(`/api/download?resumeId=${resumeId}`, 'Resume_Final.pdf');
      analytics.trackEvent('download_completed', { resumeId });
      onDownloadComplete?.(resumeId);
    } catch (e) {
      console.error(e);
      showError(t('errors.downloadFailed'));
      analytics.trackEvent('download_failed', { userId: user.id, error: (e as Error)?.message || 'unknown' });
    } finally {
      setIsDownloading(false);
    }
  };

  // ── Auth-gate: when user clicks Download, suggest login first ──
  const handleDownloadClick = () => {
    if (user) {
      handleDownload();
    } else {
      setShowAuthGate(true);
    }
  };

  // After sign-in via auth gate, proceed with download
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (pendingDownload && user?.id) {
      setPendingDownload(false);
      handleDownload();
    }
  }, [pendingDownload, user]);

  return (
    <div className="h-full flex flex-col relative">
      {hideHeader && (
          <div className={isMobile 
            ? "fixed left-1/2 -translate-x-1/2 z-50 sm:absolute sm:top-0 sm:right-4 sm:bottom-auto sm:left-auto sm:translate-x-0 sm:pt-4 sm:z-20 flex gap-3" 
            : "sticky top-4 z-50 flex justify-end px-4 w-full overflow-visible pointer-events-none"
          } style={isMobile ? {bottom: "6rem"} : {}}>
             <button 
               onClick={handleDownloadClick}
               disabled={isDownloading || isLoading || !htmlContent}
               className={`flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white rounded-full hover:shadow-lg transition-all shadow-md text-sm font-medium ring-1 ring-white/20 disabled:opacity-70 ${!isMobile ? 'pointer-events-auto' : ''}`}
             >
               {isDownloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={14} />}
               {t('success.downloadPdf')}
            </button>
          </div>
      )}
      
    {/* Visible Preview Area */}
  <div className={`flex-1 overflow-auto rounded-lg scrollbar-thin ${hideHeader ? 'bg-transparent' : 'bg-gray-200 shadow-inner border border-gray-300'}`}>
       <div className="relative min-h-full">
       <div className="transform origin-top-left lg:origin-top scale-[0.55] sm:scale-[0.65] md:scale-[0.75] lg:scale-100 w-[190%] sm:w-[160%] md:w-[140%] lg:w-full lg:mx-auto transition-transform">
              <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(htmlContent) }} className="bg-white shadow-2xl min-h-[297mm] w-[210mm] inline-block" />
        </div>
        </div>
      </div>

      {/* Hidden Print Container — used for generating PDF blobs */}
      <div 
        style={{ position: 'fixed', top: 0, left: '-10000px', width: '210mm' }}
        className="z-[-50] pointer-events-none"
      >
         <div ref={printRef} className="bg-white text-slate-900 p-8 relative">
            <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(htmlContent) }} />
         </div>
      </div>

      {/* Auth gate modal — suggests login before download */}
      <AuthModal
        open={showAuthGate}
        onClose={() => setShowAuthGate(false)}
        gatePrompt={t('auth.gatePrompt')}
        onAuthenticated={() => {
          setShowAuthGate(false);
          setPendingDownload(true);
        }}
      />

    </div>
  );
};

export default ResumePreview;
