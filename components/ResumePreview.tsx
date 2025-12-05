import React, { useState, useRef, useEffect } from 'react';
import { Download, Loader2, Lock, CheckCircle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useLanguage } from '../contexts/LanguageContext';

interface ResumePreviewProps {
  htmlContent: string;
  hideHeader?: boolean;
}

const ResumePreview: React.FC<ResumePreviewProps> = ({ htmlContent, hideHeader = false }) => {
  const { language } = useLanguage();
  const [isDownloading, setIsDownloading] = useState(false);
  const [userId, setUserId] = useState<string>('');
  const [isMobile, setIsMobile] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  // Pricing logic
  const isBrazilian = language === 'pt';
  const [priceDisplay, setPriceDisplay] = useState<string>(isBrazilian ? 'R$ 24,99' : '$4.99');

  useEffect(() => {
    // Fetch dynamic prices
    const fetchPrices = async () => {
      try {
        const res = await fetch('/api/prices');
        if (res.ok) {
          const data = await res.json();
          if (isBrazilian && data.brl?.display) {
            setPriceDisplay(data.brl.display);
          } else if (!isBrazilian && data.usd?.display) {
            setPriceDisplay(data.usd.display);
          }
        }
      } catch (error) {
        console.error('Failed to fetch prices:', error);
      }
    };
    fetchPrices();
  }, [isBrazilian]);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    // Generate or retrieve a session user ID
    let storedId = localStorage.getItem('resumegen_uid');
    if (!storedId) {
      storedId = uuidv4();
      localStorage.setItem('resumegen_uid', storedId);
    }
    setUserId(storedId);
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
  };

  // 1. FREE PREVIEW (Watermarked)
  const handleDownloadPreview = async () => {
    if (!printRef.current) return;
    setIsDownloading(true);

    try {
      // Temporarily show watermark
      const watermarkEl = printRef.current.querySelector('#watermark-layer');
      if (watermarkEl) watermarkEl.classList.remove('hidden');

      const pdfBlob = await generateServerPdfBlob(
        printRef.current.innerHTML,
        'resume_preview_watermarked.pdf',
      );

      // Hide watermark again
      if (watermarkEl) watermarkEl.classList.add('hidden');

      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'resume_preview_watermarked.pdf';
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert("Error generating preview.");
    } finally {
      setIsDownloading(false);
    }
  };

  // TEMPORARY: Bypass checkout and directly download the clean PDF
  const bypassAndDownloadDirectly = async () => {
    if (!printRef.current) return;

    // Ensure watermark is hidden (server route generates a clean PDF)
    const watermarkEl = printRef.current.querySelector('#watermark-layer');
    if (watermarkEl) watermarkEl.classList.add('hidden');

    const finalPdfBlob = await generateServerPdfBlob(
      printRef.current.innerHTML,
      'resume_final.pdf',
    );

    const url = URL.createObjectURL(finalPdfBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'resume_final.pdf';
    link.click();
    URL.revokeObjectURL(url);
  };

  // 2. PAID DOWNLOAD (No Watermark)
  const handleCheckout = async () => {
    if (!printRef.current || !userId) return;
    setIsDownloading(true);

    try {
      // A. Generate Clean PDF (No Watermark)
      // Ensure watermark is hidden
      const watermarkEl = printRef.current.querySelector('#watermark-layer');
      if (watermarkEl) watermarkEl.classList.add('hidden');
      const finalPdfBlob = await generateServerPdfBlob(
        printRef.current.innerHTML,
        'resume_final.pdf',
      );
      if (!finalPdfBlob) throw new Error("PDF generation failed");

      // B. Upload Clean PDF to Supabase (via API)
      const formData = new FormData();
      formData.append('file', finalPdfBlob);
      formData.append('userId', userId);
      formData.append('type', 'final');

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!uploadRes.ok) throw new Error("Failed to upload resume for processing");

      const uploadJson = await uploadRes.json();
      const resumeId = uploadJson.resumeId as string | undefined;
      if (!resumeId) throw new Error("Missing resumeId from upload response");

      // C. Initiate Stripe Checkout
      // Save HTML content to recover state after redirect
      localStorage.setItem('resumegen_html', htmlContent);

      const checkoutRes = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, resumeId, language }),
      });

      const { url } = await checkoutRes.json();
      if (url) {
        window.location.href = url;
      } else {
        throw new Error("Could not create checkout session");
      }

    } catch (e) {
      console.error(e);
      alert("Checkout failed. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="h-full flex flex-col relative">
      {!hideHeader && (
        <div className="flex justify-between items-center mb-4 gap-4">
          <h2 className="text-xl font-bold text-gray-800">Preview</h2>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={handleDownloadPreview}
              disabled={isDownloading}
              className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded hover:bg-gray-50 transition-colors text-sm disabled:opacity-70"
            >
              <Download size={14} /> Preview (Watermarked)
            </button>
            <button 
              onClick={handleCheckout}
              disabled={isDownloading}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-primary to-primary-dark text-white rounded font-medium hover:from-primary-dark hover:to-primary-dark shadow transition-all disabled:opacity-70"
            >
              {isDownloading ? <Loader2 size={16} className="animate-spin" /> : <Lock size={14} />} 
              Remove Watermark ({priceDisplay})
            </button>
          </div>
        </div>
      )}

      {hideHeader && (
          <div className={isMobile 
            ? "fixed left-1/2 -translate-x-1/2 z-50 sm:absolute sm:top-0 sm:right-4 sm:bottom-auto sm:left-auto sm:translate-x-0 sm:pt-4 sm:z-20 flex gap-3" 
            : "sticky top-4 z-50 flex justify-end px-4 w-full h-full overflow-visible pointer-events-none"
          } style={isMobile ? {bottom: "6rem"} : {}}>
             <button 
               onClick={handleCheckout}
               disabled={isDownloading}
               className={`flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white rounded-full hover:shadow-lg transition-all shadow-md text-sm font-medium ring-1 ring-white/20 disabled:opacity-70 ${!isMobile ? 'pointer-events-auto' : ''}`}
             >
               {isDownloading ? <Loader2 size={16} className="animate-spin" /> : <Lock size={14} />}
               Download Final ({priceDisplay})
             </button>
          </div>
      )}
      
      {/* Visible Preview Area */}
      <div className={`flex-1 overflow-auto rounded-lg scrollbar-thin ${hideHeader ? 'bg-transparent' : 'bg-gray-200 shadow-inner border border-gray-300'}`}>
        <div className="relative min-h-full">
           <div className="transform origin-top-left lg:origin-top scale-[0.55] sm:scale-[0.65] md:scale-[0.75] lg:scale-100 w-[190%] sm:w-[160%] md:w-[140%] lg:w-full lg:mx-auto transition-transform">
              <div dangerouslySetInnerHTML={{ __html: htmlContent }} className="bg-white shadow-2xl min-h-[297mm] w-[210mm] inline-block" />
              
              {/* Visual Overlay Watermark for UI Preview */}
              <div className="absolute top-0 left-0 z-10 pointer-events-none flex items-center justify-center opacity-[0.08] -rotate-45 overflow-hidden w-[210mm] h-[297mm]">
                  <div className="text-6xl font-black text-slate-900 whitespace-nowrap select-none">
                     PREVIEW MODE • PREVIEW MODE • PREVIEW MODE
                  </div>
              </div>
           </div>
        </div>
      </div>

      {/* 
        Hidden Print Container 
        Used for generating both the Preview and Final PDF blobs.
        We toggle the watermark div via DOM manipulation before capturing.
      */}
      <div 
        style={{ position: 'fixed', top: 0, left: '-10000px', width: '210mm' }}
        className="z-[-50] pointer-events-none"
      >
         <div ref={printRef} className="bg-white text-slate-900 p-8 relative">
            {/* Watermark Layer (Hidden by default, toggled by JS) */}
            <div id="watermark-layer" className="absolute inset-0 z-[9999] pointer-events-none flex flex-wrap items-center justify-center content-center opacity-[0.15] -rotate-45 hidden">
                 {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className="text-4xl font-bold text-slate-900 m-12 whitespace-nowrap">
                       Generated with EasyResume.app
                    </div>
                 ))}
            </div>
            
            <div dangerouslySetInnerHTML={{ __html: htmlContent }} />
         </div>
      </div>

    </div>
  );
};

export default ResumePreview;
