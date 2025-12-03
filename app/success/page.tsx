
'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Download, CheckCircle, Home, Loader2 } from 'lucide-react';

function SuccessContent() {
  const searchParams = useSearchParams();
  const userId = searchParams.get('userId');
  const router = useRouter();
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!userId) {
      // If no userId, redirect home after a delay
      setTimeout(() => router.push('/'), 3000);
    }
  }, [userId, router]);

  const handleDownload = async () => {
    if (!userId) return;
    setDownloading(true);
    
    try {
      const response = await fetch(`/api/download?userId=${userId}`);
      
      if (!response.ok) {
        throw new Error('Payment not confirmed or file missing');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Professional_Resume.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert("Download failed. If you paid, please contact support with your Session ID.");
    } finally {
      setDownloading(false);
    }
  };

  if (!userId) {
    return <div className="min-h-screen flex items-center justify-center">Redirecting...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full rounded-2xl shadow-xl p-8 text-center border border-green-100">
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
           <CheckCircle size={40} />
        </div>
        
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
        <p className="text-gray-500 mb-8">Thank you for your purchase. Your unwatermarked resume is ready.</p>
        
        <button 
          onClick={handleDownload}
          disabled={downloading}
          className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold text-lg hover:bg-black shadow-lg hover:shadow-xl transition-all flex justify-center items-center gap-3 disabled:opacity-70"
        >
          {downloading ? <Loader2 className="animate-spin" /> : <Download />}
          Download Final PDF
        </button>
        
        <button 
          onClick={() => router.push('/')}
          className="mt-4 text-gray-500 hover:text-gray-800 text-sm font-medium flex items-center justify-center gap-1"
        >
          <Home size={14} /> Return to Editor
        </button>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
