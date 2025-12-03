import React, { useState, useRef } from 'react';
import { Linkedin, FileText, Send, Sparkles, AlertCircle, UploadCloud, FileType, X, Maximize2, CheckCircle, MessageSquare, Download } from 'lucide-react';
import { parseResume } from './services/resumeService';
import { generateResumeHtml } from './services/geminiService';
import { ProfileData, INITIAL_PROFILE_DATA } from './types';
import ProfileEditor from './components/ProfileEditor';
import ResumePreview from './components/ResumePreview';

const App: React.FC = () => {
  const [profileData, setProfileData] = useState<ProfileData>(INITIAL_PROFILE_DATA);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // UI States
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [hasData, setHasData] = useState<boolean>(false);
  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [successUserId, setSuccessUserId] = useState<string | null>(null);
  
  // Generation States
  const [generatedHtml, setGeneratedHtml] = useState<string>('');
  const [refinementPrompt, setRefinementPrompt] = useState<string>('');
  const [seed, setSeed] = useState<number>(42);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentSuccess = params.get('payment_success');
    const userId = params.get('userId');

    if (paymentSuccess === 'true' && userId) {
      // Clear the URL parameters
      window.history.replaceState({}, '', window.location.pathname);
      
      // Restore HTML from localStorage
      const savedHtml = localStorage.getItem('resumegen_html');
      if (savedHtml) {
        setGeneratedHtml(savedHtml);
      }

      setIsSuccess(true);
      setSuccessUserId(userId);
    }
  }, []);

  const handleStartOver = () => {
    setIsSuccess(false);
    setSuccessUserId(null);
    setGeneratedHtml('');
    setProfileData(INITIAL_PROFILE_DATA);
    setHasData(false);
    localStorage.removeItem('resumegen_html');
    localStorage.removeItem('resumegen_uid');
  };

  const handleDownloadFinal = () => {
    if (!successUserId) return;
    const downloadLink = document.createElement('a');
    downloadLink.href = `/api/download?userId=${successUserId}`;
    downloadLink.download = 'Resume_Final.pdf';
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) await processFile(file);
  };

  const processFile = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    try {
      const data = await parseResume(file);
      setProfileData(data);
      setHasData(true);
    } catch (err: any) {
      console.error(err);
      setParseError(err.message || "Failed to parse resume.");
      setHasData(true); 
    } finally {
      setIsParsing(false);
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const html = await generateResumeHtml(profileData, refinementPrompt, seed);
      setGeneratedHtml(html);
      setRefinementPrompt(''); 
      setShowPreviewModal(true);
    } catch (err) {
      alert("Failed to generate resume. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefine = async () => {
    if (!refinementPrompt.trim()) return;
    setIsGenerating(true);
    try {
      const html = await generateResumeHtml(profileData, refinementPrompt, seed);
      setGeneratedHtml(html);
      setRefinementPrompt('');
      // Keep modal open
    } catch (err) {
      alert("Failed to refine resume.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-linkedin text-white p-1.5 rounded">
              <FileText size={24} />
            </div>
            <h1 className="text-xl font-bold text-gray-900">ResumeGen <span className="text-gray-500 font-normal">for LinkedIn</span></h1>
          </div>
          <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="text-linkedin hover:text-linkedin-dark">
             <Linkedin size={24} />
          </a>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Success View */}
        {isSuccess ? (
          <div className="max-w-4xl mx-auto mt-8 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-green-100">
              <div className="bg-green-50 p-8 text-center border-b border-green-100">
                <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                  <CheckCircle size={40} />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">Payment Successful!</h2>
                <p className="text-gray-600 text-lg max-w-lg mx-auto">
                  Your professional resume is ready. You can download the final PDF below without any watermarks.
                </p>
              </div>
              
              <div className="p-8 flex flex-col md:flex-row gap-8">
                {/* Preview Area */}
                <div className="flex-1 bg-gray-100 rounded-xl p-4 border shadow-inner min-h-[400px] flex items-center justify-center overflow-hidden relative">
                   {generatedHtml ? (
                     <div className="w-full h-full overflow-y-auto max-h-[600px] scrollbar-thin">
                        <div className="transform scale-[0.6] origin-top-left w-[200%] h-[200%]">
                           <div dangerouslySetInnerHTML={{ __html: generatedHtml }} className="bg-white shadow-lg min-h-[297mm] w-[210mm]" />
                        </div>
                     </div>
                   ) : (
                     <div className="text-gray-400 flex flex-col items-center">
                       <FileText size={48} className="mb-2" />
                       <p>Preview not available</p>
                     </div>
                   )}
                </div>

                {/* Actions */}
                <div className="w-full md:w-80 flex flex-col gap-4 justify-center">
                   <button 
                     onClick={handleDownloadFinal}
                     className="w-full bg-linkedin text-white py-4 px-6 rounded-xl font-bold text-lg hover:bg-linkedin-dark shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all flex items-center justify-center gap-3"
                   >
                     <Download size={24} /> Download PDF
                   </button>
                   
                   <div className="h-px bg-gray-200 my-4"></div>
                   
                   <button 
                     onClick={handleStartOver}
                     className="w-full bg-white text-gray-700 border border-gray-300 py-3 px-6 rounded-xl font-medium hover:bg-gray-50 hover:text-gray-900 transition-colors flex items-center justify-center gap-2"
                   >
                     <Sparkles size={18} /> Create New Resume
                   </button>
                   <p className="text-xs text-center text-gray-400 mt-2">
                     Starting over will reset your current progress.
                   </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
        {/* Step 1: Upload */}
        {!hasData && (
          <div className="max-w-2xl mx-auto mt-16 text-center">
            <h2 className="text-3xl font-extrabold text-gray-900 mb-4">Transform your Existing Resume</h2>
            <p className="text-gray-600 mb-10 text-lg">Upload your current resume (PDF) and we'll extract your details to build a stunning new professional profile.</p>
            
            <div 
              className={`border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${isParsing ? 'bg-gray-50 border-linkedin opacity-50 cursor-wait' : 'border-gray-300 hover:border-linkedin hover:bg-white bg-gray-50/50'}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={!isParsing ? handleDrop : undefined}
              onClick={() => !isParsing && fileInputRef.current?.click()}
            >
               {isParsing ? (
                 <div className="animate-pulse flex flex-col items-center">
                    <Sparkles size={48} className="text-linkedin mb-4" />
                    <h3 className="text-xl font-semibold text-gray-800">Analyzing Resume...</h3>
                    <p className="text-gray-500">Gemini is extracting your profile details</p>
                 </div>
               ) : (
                 <>
                    <UploadCloud size={64} className="text-gray-400 mb-6" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">Upload your Resume</h3>
                    <p className="text-gray-500 mb-8 max-w-sm mx-auto">Drag & drop your PDF file here, or click to browse your computer.</p>
                    <button className="bg-linkedin text-white px-8 py-3 rounded-full font-medium hover:bg-linkedin-dark transition-colors shadow-sm text-lg">
                      Select PDF File
                    </button>
                 </>
               )}
               <input ref={fileInputRef} type="file" className="hidden" accept=".pdf" onChange={handleFileSelect} disabled={isParsing} />
            </div>
            
            {parseError && (
               <div className="mt-6 p-4 bg-red-50 text-red-700 rounded-lg text-sm text-left flex gap-3 items-start border border-red-100">
                  <AlertCircle size={20} className="shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Parsing Issue</p>
                    <p>{parseError}</p>
                    <p className="mt-1 opacity-80">You can proceed to fill in your details manually.</p>
                  </div>
               </div>
            )}
            
            <div className="mt-8 text-sm text-gray-400 flex justify-center gap-8">
               <span className="flex items-center gap-2"><FileType size={16}/> Supports PDF</span>
               <span className="flex items-center gap-2"><Sparkles size={16}/> Powered by Gemini 2.5</span>
            </div>
          </div>
        )}

        {/* Step 2 & 3: Editor and View */}
        {hasData && !isSuccess && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[calc(100vh-140px)]">
            
            {/* Left Column: Editor */}
            <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
                <ProfileEditor data={profileData} onChange={setProfileData} />
              </div>
              <div className="p-4 border-t bg-gray-50 z-10">
                <button 
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="w-full bg-slate-900 text-white py-3 rounded-lg font-bold text-lg hover:bg-slate-800 shadow-lg transform hover:-translate-y-0.5 transition-all flex justify-center items-center gap-2 disabled:opacity-70 disabled:cursor-wait"
                >
                  {isGenerating ? 'Generating Resume...' : <><Sparkles size={20}/> {generatedHtml ? 'Regenerate Resume' : 'Generate Resume'}</>}
                </button>
              </div>
            </div>

            {/* Right Column: Placeholder / Status */}
            <div className="flex flex-col h-full">
               {generatedHtml ? (
                 <div className="flex-1 bg-white rounded-xl border shadow-sm p-8 flex flex-col items-center justify-center text-center animate-fade-in">
                    <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6 shadow-sm">
                        <CheckCircle size={40} />
                    </div>
                    <h3 className="text-3xl font-bold text-gray-900 mb-3">Resume Ready!</h3>
                    <p className="text-gray-500 mb-10 max-w-xs text-lg">Your professional resume has been successfully generated.</p>
                    
                    <button 
                        onClick={() => setShowPreviewModal(true)}
                        className="flex items-center gap-2 bg-linkedin text-white px-8 py-4 rounded-full text-xl font-medium hover:bg-linkedin-dark transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-1 hover:scale-105"
                    >
                        <Maximize2 size={24} /> Preview & Edit
                    </button>
                    
                    <p className="mt-8 text-sm text-gray-400">Click to view, refine, and download PDF</p>
                 </div>
               ) : (
                 <div className="flex-1 flex flex-col items-center justify-center text-gray-300 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/30">
                    <FileText size={80} className="mb-4 opacity-10" />
                    <p className="text-xl font-medium text-gray-400">Preview Area</p>
                    <p className="text-sm text-gray-400 mt-2">Complete your profile and click Generate</p>
                 </div>
               )}
            </div>

          </div>
        )}
        </>
        )}
      </main>

      {/* Full Screen Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6 transition-opacity duration-300 animate-fade-in">
           <div className="bg-white rounded-2xl shadow-2xl w-[90vw] h-[90vh] flex flex-col overflow-hidden relative ring-1 ring-white/10">
              
              {/* Modal Header */}
              <div className="flex justify-between items-center px-6 py-4 border-b bg-white z-20">
                 <div className="flex items-center gap-3">
                   <div className="bg-linkedin text-white p-1.5 rounded-md shadow-sm">
                      <FileText size={20} />
                   </div>
                   <h2 className="text-xl font-bold text-gray-800">Preview Mode</h2>
                 </div>
                 <button 
                   onClick={() => setShowPreviewModal(false)}
                   className="text-gray-400 hover:text-gray-800 hover:bg-gray-100 p-2 rounded-full transition-colors"
                 >
                   <X size={28} />
                 </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
                 
                 {/* Preview Pane */}
                 <div className="flex-1 bg-slate-100 overflow-y-auto p-4 lg:p-10 flex justify-center items-start relative">
                     {/* Using the ResumePreview component without its internal header */}
                     <div className="w-full flex flex-col">
                        <ResumePreview htmlContent={generatedHtml} hideHeader={true} />
                     </div>
                 </div>
                 
                 {/* Sidebar Refinement */}
                 <div className="w-full lg:w-96 bg-white border-l flex flex-col shadow-[0_0_20px_rgba(0,0,0,0.05)] z-10 shrink-0">
                    <div className="p-6 border-b bg-gray-50/50">
                       <h3 className="font-bold text-gray-800 flex items-center gap-2 text-lg">
                          <Sparkles size={20} className="text-amber-500 fill-amber-500" /> 
                          AI Refinement
                       </h3>
                       <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                         Ask Gemini to adjust the layout, fonts, or move sections around.
                       </p>
                    </div>
                    
                    <div className="flex-1 p-6 flex flex-col gap-4 overflow-y-auto bg-gray-50/30">
                        {/* Chat History / Suggestions could go here */}
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-sm text-blue-800">
                           <strong>Tip:</strong> Try saying <em>"Move the Skills section to the top"</em> or <em>"Make the name larger and centered"</em>.
                        </div>
                    </div>

                    <div className="p-4 border-t bg-white">
                       <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Refinement Prompt</label>
                       <div className="relative">
                         <textarea 
                            value={refinementPrompt}
                            onChange={(e) => setRefinementPrompt(e.target.value)}
                            placeholder="Describe changes (e.g., 'Add a blue border to headers')..."
                            className="w-full border-gray-300 rounded-xl p-4 pr-12 text-sm focus:ring-2 focus:ring-linkedin focus:border-linkedin shadow-sm resize-none h-32 border outline-none transition-all"
                            onKeyDown={(e) => {
                               if(e.key === 'Enter' && !e.shiftKey) {
                                 e.preventDefault();
                                 handleRefine();
                               }
                            }}
                         />
                         <button 
                            onClick={handleRefine}
                            disabled={isGenerating || !refinementPrompt}
                            className="absolute bottom-3 right-3 bg-linkedin text-white p-2 rounded-lg hover:bg-linkedin-dark disabled:opacity-50 transition-colors shadow-sm"
                         >
                            {isGenerating ? <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"/> : <Send size={18} />}
                         </button>
                       </div>
                       <div className="text-center mt-3">
                          <span className="text-xs text-gray-400 font-mono">Seed: {seed}</span>
                       </div>
                    </div>
                 </div>
              </div>

           </div>
        </div>
      )}

      <style>{`
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out forwards;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.98); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
};

export default App;