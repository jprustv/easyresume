import React, { useState, useRef } from 'react';
import { Download, Loader2 } from 'lucide-react';

interface ResumePreviewProps {
  htmlContent: string;
  hideHeader?: boolean;
}

const ResumePreview: React.FC<ResumePreviewProps> = ({ htmlContent, hideHeader = false }) => {
  const [isDownloading, setIsDownloading] = useState(false);
  
  // This ref points to the hidden "print" version of the resume
  const printRef = useRef<HTMLDivElement>(null);

  const handleDownloadPdf = async () => {
    if (!printRef.current) return;
    setIsDownloading(true);

    try {
      // @ts-ignore
      const html2canvas = window.html2canvas;
      // @ts-ignore
      const { jsPDF } = window.jspdf;

      if (!html2canvas || !jsPDF) {
        alert("PDF libraries not loaded. Please refresh.");
        return;
      }

      const element = printRef.current;
      
      // 1. Wait for images to load
      const images = Array.from(element.getElementsByTagName('img'));
      await Promise.all(
        images.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve; 
          });
        })
      );
      
      // 2. Capture the element using html2canvas
      // scale: 2 ensures high resolution (Retina-like quality)
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      // 3. Calculate PDF dimensions
      // We want the PDF page to exactly match the content's aspect ratio
      // COMPRESSION: Use 0.8 (80%) quality to significantly reduce file size (usually >40% reduction)
      // while maintaining excellent visual quality for text.
      const imgData = canvas.toDataURL('image/jpeg', 0.8);
      
      const contentWidthPx = canvas.width;
      const contentHeightPx = canvas.height;
      
      // A4 width in pts is 595.28.
      const pdfWidth = 595.28; 
      const pdfHeight = (contentHeightPx * pdfWidth) / contentWidthPx;

      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'pt',
        format: [pdfWidth, pdfHeight] // Single page with exact height
      });

      // 4. Add image to PDF
      // Use 'FAST' compression to ensure optimized handling of the image data
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      
      // 5. Save
      pdf.save('resume.pdf');

    } catch (error) {
      console.error("PDF generation error:", error);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="h-full flex flex-col relative">
      {!hideHeader && (
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">Preview</h2>
          <button 
            onClick={handleDownloadPdf}
            disabled={isDownloading}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded hover:bg-slate-900 transition-colors disabled:opacity-70 disabled:cursor-wait"
          >
            {isDownloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} 
            {isDownloading ? "Generating..." : "Save as PDF"}
          </button>
        </div>
      )}

      {hideHeader && (
          <div className="absolute top-0 right-4 z-20 pt-4">
             <button 
               onClick={handleDownloadPdf}
               disabled={isDownloading}
               className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-full hover:bg-black transition-all shadow-xl hover:scale-105 text-sm font-medium ring-1 ring-white/20 disabled:opacity-70 disabled:cursor-wait"
             >
               {isDownloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
               {isDownloading ? "Saving..." : "Save PDF"}
             </button>
          </div>
      )}
      
      {/* Visible Preview Area (Scaled) */}
      <div className={`flex-1 overflow-y-auto p-4 sm:p-8 rounded-lg scrollbar-thin ${hideHeader ? 'bg-transparent' : 'bg-gray-200 shadow-inner border border-gray-300'}`}>
        <div className="max-w-[210mm] min-h-[297mm] mx-auto bg-white shadow-2xl origin-top transform scale-[0.55] sm:scale-[0.65] md:scale-[0.75] lg:scale-100 transition-transform">
            <div dangerouslySetInnerHTML={{ __html: htmlContent }} />
        </div>
      </div>

      {/* 
        Hidden Print Container 
        - Position: fixed and far off-screen to ensure the browser renders it fully 
          (opacity:0 sometimes causes blank screenshots).
        - Width set to A4 standard (210mm) to ensure reflow matches the preview.
        - 'bg-white' is crucial for the screenshot background.
      */}
      <div 
        style={{ position: 'fixed', top: 0, left: '-10000px', width: '210mm' }}
        className="z-[-50] pointer-events-none"
      >
         <div ref={printRef} className="bg-white text-slate-900 p-8" dangerouslySetInnerHTML={{ __html: htmlContent }} />
      </div>

    </div>
  );
};

export default ResumePreview;