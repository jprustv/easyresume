import React, { useRef, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { ProfileData, Experience, Education, Certification } from '../types';
import { Trash2, Plus, Upload, User, Award, Wand } from 'lucide-react';

interface ProfileEditorProps {
  data: ProfileData;
  onChange: (data: ProfileData) => void;
}

const ProfileEditor: React.FC<ProfileEditorProps> = ({ data, onChange }) => {
  const { language, t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  // We will have a per-cert file input; we'll use a dynamic handler rather than a global loading state


  const handleChange = (field: keyof ProfileData, value: any) => {
    onChange({ ...data, [field]: value });
  };

  const handleArrayChange = (field: 'skills' | 'languages', index: number, value: string) => {
    const newArray = [...data[field]];
    newArray[index] = value;
    handleChange(field, newArray);
  };

  const addItem = (field: 'skills' | 'languages') => {
    handleChange(field, [...data[field], '']);
  };

  const removeItem = (field: 'skills' | 'languages', index: number) => {
    const newArray = [...data[field]];
    newArray.splice(index, 1);
    handleChange(field, newArray);
  };

  // --- Experience Helpers ---
  const handleExperienceChange = (index: number, field: keyof Experience, value: string) => {
    const newExp = [...data.experience];
    newExp[index] = { ...newExp[index], [field]: value };
    handleChange('experience', newExp);
  };
  const addExperience = () => {
    handleChange('experience', [...data.experience, { title: '', company: '', duration: '', description: '' }]);
  };
  const removeExperience = (index: number) => {
    const newExp = [...data.experience];
    newExp.splice(index, 1);
    handleChange('experience', newExp);
  };

  // --- Education Helpers ---
  const handleEducationChange = (index: number, field: keyof Education, value: string) => {
    const newEdu = [...data.education];
    newEdu[index] = { ...newEdu[index], [field]: value };
    handleChange('education', newEdu);
  };
  const addEducation = () => {
    handleChange('education', [...data.education, { school: '', degree: '', year: '' }]);
  };
  const removeEducation = (index: number) => {
    const newEdu = [...data.education];
    newEdu.splice(index, 1);
    handleChange('education', newEdu);
  };

  // --- Certification Helpers ---
  const handleCertificationChange = (index: number, field: keyof Certification, value: string) => {
    const newCerts = [...data.certifications];
    newCerts[index] = { ...newCerts[index], [field]: value };
    handleChange('certifications', newCerts);
  };
  const addCertification = () => {
    handleChange('certifications', [...data.certifications, { name: '', issuer: '', year: '', badgeUrl: '' }]);
  };
  const removeCertification = (index: number) => {
    const newCerts = [...data.certifications];
    newCerts.splice(index, 1);
    handleChange('certifications', newCerts);
  };
  // Read the uploaded file client-side and set `badgeUrl` to a Data URL. This
  // mirrors how avatar uploads work and avoids server-side storage for badges.
  const [processingBadgeIndex, setProcessingBadgeIndex] = useState<number | null>(null);
  const resizeImageToDataUrl = (file: File, maxDim = 32, mime: string = 'image/webp', quality = 0.8): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const reader = new FileReader();
      reader.onload = () => {
        img.onload = () => {
          try {
            // Calculate scaled dimensions while preserving aspect ratio
            const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
            const width = Math.max(1, Math.round(img.width * ratio));
            const height = Math.max(1, Math.round(img.height * ratio));
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Failed to get canvas context');
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            // Attempt to use WebP for smaller sizes; fallback automatically if unsupported
            const dataUrl = canvas.toDataURL(mime, quality);
            resolve(dataUrl);
          } catch (err) {
            reject(err);
          }
        };
        img.onerror = (e) => reject(new Error('Failed to load image for resizing'));
        img.src = reader.result as string;
      };
      reader.onerror = (e) => reject(new Error('Failed to read file for resizing'));
      reader.readAsDataURL(file);
    });
  };

  const handleBadgeFileUpload = async (index: number, file?: File) => {
    if (!file) return;
    try {
      setProcessingBadgeIndex(index);
      // Resize/compress the image to a small Data URL (no server upload)
      const dataUrl = await resizeImageToDataUrl(file, 256, 'image/webp', 0.8);
      handleCertificationChange(index, 'badgeUrl', dataUrl);
    } catch (err) {
      console.error('[ProfileEditor] handleBadgeFileUpload resize error:', err);
      // fallback to raw data URL if resize fails
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        handleCertificationChange(index, 'badgeUrl', dataUrl);
      };
      reader.readAsDataURL(file);
    } finally {
      setProcessingBadgeIndex(null);
    }
  };

  // --- Photo Upload ---
  const [processingAvatar, setProcessingAvatar] = useState(false);
  const [generatingHeadline, setGeneratingHeadline] = useState(false);
  const [generatingAbout, setGeneratingAbout] = useState(false);
  const [generatingExperience, setGeneratingExperience] = useState<number | null>(null);
  // AI wand usage tracking (in-memory per session/page load). This is intentionally
  // not persisted, so refreshing the page resets the counter as desired.
  const [aiWandUses, setAiWandUses] = useState(0);
  const AI_WAND_LIMIT = 15;
  const isAiWandBlocked = aiWandUses >= AI_WAND_LIMIT;
  const blockedTooltip = t('profileEditor.blockedTooltip');
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setProcessingAvatar(true);
      const dataUrl = await resizeImageToDataUrl(file, 256, 'image/webp', 0.8);
      handleChange('avatarUrl', dataUrl);
    } catch (err) {
      console.error('[ProfileEditor] handlePhotoUpload resize error:', err);
      // fallback: set raw data URL
      const reader = new FileReader();
      reader.onloadend = () => {
        handleChange('avatarUrl', reader.result as string);
      };
      reader.readAsDataURL(file);
    } finally {
      setProcessingAvatar(false);
    }
  };

  // Analytics
  // Import lazily (avoid SSR import) — we will import inline where needed

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-bold text-gray-800 border-b pb-2">{t('profileEditor.title')}</h2>
      
      {/* Basic Info */}
      <div className="grid grid-cols-1 gap-6">
        
        {/* Photo Upload Section */}
        <div className="flex items-center gap-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
           <div className="shrink-0">
               {data.avatarUrl ? (
               // eslint-disable-next-line @next/next/no-img-element
               <img src={data.avatarUrl} alt={t('profileEditorAlt.profileImageAlt')} className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm" />
             ) : (
               <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center text-gray-400">
                 <User size={32} />
               </div>
             )}
           </div>
           <div>
             <label className="block text-sm font-medium text-gray-700 mb-1">{t('profileEditor.profilePhoto')}</label>
             <button 
               onClick={() => fileInputRef.current?.click()}
               disabled={processingAvatar}
               className={`text-sm flex items-center gap-2 bg-white px-3 py-2 border rounded hover:bg-gray-50 text-gray-700 font-medium shadow-sm transition-colors ${processingAvatar ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}`}
             >
               <Upload size={14} />
               <span>{processingAvatar ? t('profileEditor.processing') : t('profileEditor.uploadPhoto')}</span>
             </button>
             <input 
               ref={fileInputRef} 
               type="file" 
               accept="image/*" 
               className="hidden" 
               onChange={handlePhotoUpload} 
             />
             <p className="text-xs text-gray-500 mt-1">{t('profileEditor.recommendedAvatarText')}</p>
           </div>
        </div>

        <div>
           <label className="block text-sm font-medium text-gray-700">{t('profileEditor.fullName')}</label>
           <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
             value={data.fullName} onChange={(e) => handleChange('fullName', e.target.value)} />
        </div>

          <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('profileEditor.email')}</label>
            <input type="email" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.email} onChange={(e) => handleChange('email', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('profileEditor.phone')}</label>
            <input type="tel" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.phone} onChange={(e) => handleChange('phone', e.target.value)} />
          </div>
        </div>
        <div>
           <label className="block text-sm font-medium text-gray-700">{t('profileEditor.location')}</label>
           <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
             value={data.location} onChange={(e) => handleChange('location', e.target.value)} placeholder={t('profileEditor.locationPlaceholder')} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('profileEditor.linkedinUrl')}</label>
            <input type="url" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.linkedinUrl || ''} onChange={(e) => handleChange('linkedinUrl', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('profileEditor.portfolioUrl')}</label>
            <input type="url" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.portfolioUrl || ''} onChange={(e) => handleChange('portfolioUrl', e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('profileEditor.currentRole')}</label>
            <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.role} onChange={(e) => handleChange('role', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('profileEditor.headline')}</label>
            <div className="flex items-center gap-2">
              <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
                value={data.headline} onChange={(e) => handleChange('headline', e.target.value)} />
              <button
                title={isAiWandBlocked ? blockedTooltip : t('profileEditor.generateHeadlineTitle')}
                onClick={async () => {
                  if (isAiWandBlocked) return;
                  // Count usage even if the request fails — we only allow AI_WAND_LIMIT attempts per session.
                  setAiWandUses((v) => v + 1);
                  try {
                    const analytics = await import('../lib/analytics');
                    analytics.default.trackEvent('ai_generate_field_start', { field: 'headline' });
                  } catch (err) {
                    // ignore
                  }
                  try { setGeneratingHeadline(true);
                    const res = await fetch('/api/generate-field', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ field: 'headline', profile: data, language: language }) });
                    const json = await res.json();
                    if (json?.text) handleChange('headline', json.text.trim());
                    try {
                      const analytics = await import('../lib/analytics');
                      analytics.default.trackEvent('ai_generate_field_complete', { field: 'headline', success: true, length: json?.text?.length || 0 });
                    } catch (err) {
                      // ignore
                    }
                  } catch (e) { console.error('AI headline error', e); }
                  finally { setGeneratingHeadline(false); }
                }}
                disabled={generatingHeadline || isAiWandBlocked}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded ${(generatingHeadline || isAiWandBlocked) ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'hover:bg-gray-100'}`}>
                <Wand size={14} />
                <span className="text-sm">AI</span>
              </button>
            </div>
          </div>
        </div>
        <div>
             <label className="block text-sm font-medium text-gray-700">{t('profileEditor.aboutMe')}</label>
           <div className="relative">
             <textarea rows={4} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
               value={data.about} onChange={(e) => handleChange('about', e.target.value)} />
             <button
               title={isAiWandBlocked ? blockedTooltip : t('profileEditor.generateAboutTitle')}
               onClick={async () => {
                 if (isAiWandBlocked) return;
                 setAiWandUses((v) => v + 1);
                 try { setGeneratingAbout(true);
                   const res = await fetch('/api/generate-field', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ field: 'about', profile: data, language: language }) });
                   const json = await res.json();
                   if (json?.text) handleChange('about', json.text.trim());
                  try {
                    const analytics = await import('../lib/analytics');
                    analytics.default.trackEvent('ai_generate_field_complete', { field: 'about', success: true, length: json?.text?.length || 0 });
                  } catch (err) {}
                 } catch (e) { console.error('AI about error', e); }
                 finally { setGeneratingAbout(false); }
               }}
               disabled={generatingAbout || isAiWandBlocked}
               className={`absolute right-2 bottom-2 inline-flex items-center gap-1 px-2 py-1 rounded ${(generatingAbout || isAiWandBlocked) ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'hover:bg-gray-100'}`}>
               <Wand size={14} />
               <span className="text-sm">AI</span>
             </button>
           </div>
        </div>
      </div>

      {/* Experience */}
      <div className="space-y-4">
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.experience')}</h3>
          <button onClick={addExperience} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        {data.experience.map((exp, idx) => (
          <div key={idx} className="p-4 border rounded-lg bg-white relative shadow-sm hover:shadow-md transition-shadow">
            <button onClick={() => removeExperience(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <input placeholder={t('profileEditor.titlePlaceholder')} value={exp.title} onChange={(e) => handleExperienceChange(idx, 'title', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              <input placeholder={t('profileEditor.companyPlaceholder')} value={exp.company} onChange={(e) => handleExperienceChange(idx, 'company', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
            </div>
            <input placeholder={t('profileEditor.durationPlaceholder')} value={exp.duration} onChange={(e) => handleExperienceChange(idx, 'duration', e.target.value)} className="border p-2 rounded w-full mb-2 focus:ring-1 focus:ring-linkedin outline-none" />
            <div className="relative">
              <textarea placeholder={t('profileEditor.descriptionPlaceholder')} value={exp.description} onChange={(e) => handleExperienceChange(idx, 'description', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" rows={2} />
              <button
                title={isAiWandBlocked ? blockedTooltip : t('profileEditor.generateExperienceTitle')}
                onClick={async () => {
                  if (isAiWandBlocked) return;
                  setAiWandUses((v) => v + 1);
                  try {
                    const analytics = await import('../lib/analytics');
                    analytics.default.trackEvent('ai_generate_field_start', { field: 'experience_description', index: idx });
                  } catch (err) {}
                  try {
                    setGeneratingExperience(idx);
                    const res = await fetch('/api/generate-field', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ field: 'experience_description', profile: data, experienceIndex: idx, language: language }) });
                    const json = await res.json();
                    if (json?.text) handleExperienceChange(idx, 'description', json.text.trim());
                    try {
                      const analytics2 = await import('../lib/analytics');
                      analytics2.default.trackEvent('ai_generate_field_complete', { field: 'experience_description', index: idx, success: true, length: json?.text?.length || 0 });
                    } catch (err) {}
                  } catch (e) { console.error('AI experience description error', e); }
                  finally { setGeneratingExperience(null); }
                }}
                disabled={generatingExperience === idx || isAiWandBlocked}
                className={`absolute right-2 bottom-2 inline-flex items-center gap-1 px-2 py-1 rounded ${(generatingExperience === idx || isAiWandBlocked) ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'hover:bg-gray-100'}`}>
                <Wand size={14} />
                <span className="text-sm">AI</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Education */}
      <div className="space-y-4">
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.education')}</h3>
          <button onClick={addEducation} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        {data.education.map((edu, idx) => (
          <div key={idx} className="p-4 border rounded-lg bg-white relative shadow-sm">
            <button onClick={() => removeEducation(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="grid grid-cols-1 gap-2">
              <input placeholder={t('profileEditor.schoolPlaceholder')} value={edu.school} onChange={(e) => handleEducationChange(idx, 'school', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              <div className="grid grid-cols-2 gap-2">
                 <input placeholder={t('profileEditor.degreePlaceholder')} value={edu.degree} onChange={(e) => handleEducationChange(idx, 'degree', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                 <input placeholder={t('profileEditor.yearPlaceholder')} value={edu.year} onChange={(e) => handleEducationChange(idx, 'year', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Certifications */}
      <div className="space-y-4">
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.certifications')}</h3>
          <button onClick={addCertification} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        {data.certifications.map((cert, idx) => (
          <div key={idx} className="p-4 pr-10 border rounded-lg bg-white relative shadow-sm">
            <button onClick={() => removeCertification(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="flex flex-wrap items-start gap-4">
               {/* Badge Icon Display */}
               <div className="shrink-0">
                    {cert.badgeUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cert.badgeUrl} alt={t('profileEditorAlt.badgeImageAlt')} className="w-12 h-12 object-contain border rounded p-1" />
                  ) : (
                    <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center border border-dashed border-gray-300">
                      <Award size={20} className="text-gray-400" />
                    </div>
                  )}
               </div>
               
               <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex gap-2">
                    <input placeholder={t('profileEditor.certificationNamePlaceholder')} value={cert.name} onChange={(e) => handleCertificationChange(idx, 'name', e.target.value)} className="flex-1 min-w-0 border p-2 rounded focus:ring-1 focus:ring-linkedin outline-none" />
                    <div>
                        <label
                          htmlFor={`badge-upload-${idx}`}
                          className={`bg-slate-100 border text-slate-700 px-3 py-2 rounded hover:bg-slate-200 transition-colors flex items-center gap-1 text-sm whitespace-nowrap cursor-pointer ${processingBadgeIndex === idx ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}`}
                        >
                          <Upload size={14} />
                          <span className="hidden sm:inline">{processingBadgeIndex === idx ? t('profileEditor.processing') : t('profileEditor.upload')}</span>
                        </label>
                      <input id={`badge-upload-${idx}`} type="file" accept="image/*" className="hidden" onChange={(e) => handleBadgeFileUpload(idx, e.target.files?.[0])} disabled={processingBadgeIndex === idx} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input placeholder={t('profileEditor.issuerPlaceholder')} value={cert.issuer} onChange={(e) => handleCertificationChange(idx, 'issuer', e.target.value)} className="min-w-0 border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                    <input placeholder={t('profileEditor.yearPlaceholder')} value={cert.year} onChange={(e) => handleCertificationChange(idx, 'year', e.target.value)} className="min-w-0 border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                  </div>
                  {/* Upload badge (Optional): replaces the old Badge URL input */}
                  {/* Show filename or a small preview is already covered by the badge image above */}
               </div>
            </div>
          </div>
        ))}
        {data.certifications.length === 0 && (
          <p className="text-sm text-gray-500 italic">{t('profileEditor.noCertsAdded')}</p>
        )}
      </div>

      {/* Skills */}
      <div>
        <div className="flex justify-between items-center mb-2 border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.skills')}</h3>
          <button onClick={() => addItem('skills')} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.skills.map((skill, idx) => (
            <div key={idx} className="flex items-center bg-gray-50 rounded-md px-3 py-1 border shadow-sm group">
              <input 
                value={skill} 
                onChange={(e) => handleArrayChange('skills', idx, e.target.value)}
                className="bg-transparent border-none focus:ring-0 text-sm w-32 outline-none"
              />
              <button onClick={() => removeItem('skills', idx)} className="ml-1 text-gray-400 group-hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </div>

      {/* Languages */}
      <div>
        <div className="flex justify-between items-center mb-2 border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.languages')}</h3>
          <button onClick={() => addItem('languages')} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.languages.map((lang, idx) => (
            <div key={idx} className="flex items-center bg-gray-50 rounded-md px-3 py-1 border shadow-sm group">
              <input 
                value={lang} 
                onChange={(e) => handleArrayChange('languages', idx, e.target.value)}
                className="bg-transparent border-none focus:ring-0 text-sm w-32 outline-none"
              />
              <button onClick={() => removeItem('languages', idx)} className="ml-1 text-gray-400 group-hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </div>
      
    </div>
  );
};

export default ProfileEditor;
