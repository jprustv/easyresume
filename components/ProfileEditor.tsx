import React, { useRef, useState } from 'react';
import { ProfileData, Experience, Education, Certification } from '../types';
import { Trash2, Plus, Upload, User, Search, Award } from 'lucide-react';

interface ProfileEditorProps {
  data: ProfileData;
  onChange: (data: ProfileData) => void;
}

const ProfileEditor: React.FC<ProfileEditorProps> = ({ data, onChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [badgeLoading, setBadgeLoading] = useState<number | null>(null);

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
  const fetchBadge = async (index: number) => {
    const cert = data.certifications[index];
    if (!cert.name) return;
    
    setBadgeLoading(index);
    try {
      const response = await fetch('/api/find-badge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: cert.name, issuer: cert.issuer }),
      });

      if (!response.ok) {
        throw new Error('Failed to lookup badge');
      }

      const { url } = await response.json();

      if (url) {
        handleCertificationChange(index, 'badgeUrl', url);
      } else {
        alert("Could not find a badge automatically. You can enter one manually.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setBadgeLoading(null);
    }
  };

  // --- Photo Upload ---
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        handleChange('avatarUrl', reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-bold text-gray-800 border-b pb-2">Edit Profile Details</h2>
      
      {/* Basic Info */}
      <div className="grid grid-cols-1 gap-6">
        
        {/* Photo Upload Section */}
        <div className="flex items-center gap-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
           <div className="shrink-0">
             {data.avatarUrl ? (
               // eslint-disable-next-line @next/next/no-img-element
               <img src={data.avatarUrl} alt="Profile" className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm" />
             ) : (
               <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center text-gray-400">
                 <User size={32} />
               </div>
             )}
           </div>
           <div>
             <label className="block text-sm font-medium text-gray-700 mb-1">Profile Photo</label>
             <button 
               onClick={() => fileInputRef.current?.click()}
               className="text-sm flex items-center gap-2 bg-white px-3 py-2 border rounded hover:bg-gray-50 text-gray-700 font-medium shadow-sm transition-colors"
             >
               <Upload size={14} /> Upload Photo
             </button>
             <input 
               ref={fileInputRef} 
               type="file" 
               accept="image/*" 
               className="hidden" 
               onChange={handlePhotoUpload} 
             />
             <p className="text-xs text-gray-500 mt-1">Recommended: Square JPG or PNG</p>
           </div>
        </div>

        <div>
           <label className="block text-sm font-medium text-gray-700">Full Name</label>
           <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
             value={data.fullName} onChange={(e) => handleChange('fullName', e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input type="email" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.email} onChange={(e) => handleChange('email', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone</label>
            <input type="tel" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.phone} onChange={(e) => handleChange('phone', e.target.value)} />
          </div>
        </div>
        <div>
           <label className="block text-sm font-medium text-gray-700">Location</label>
           <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
             value={data.location} onChange={(e) => handleChange('location', e.target.value)} placeholder="City, Country" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">LinkedIn URL</label>
            <input type="url" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.linkedinUrl || ''} onChange={(e) => handleChange('linkedinUrl', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Portfolio URL</label>
            <input type="url" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.portfolioUrl || ''} onChange={(e) => handleChange('portfolioUrl', e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Current Role</label>
            <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.role} onChange={(e) => handleChange('role', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Headline</label>
            <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.headline} onChange={(e) => handleChange('headline', e.target.value)} />
          </div>
        </div>
        <div>
           <label className="block text-sm font-medium text-gray-700">About Me</label>
           <textarea rows={4} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
             value={data.about} onChange={(e) => handleChange('about', e.target.value)} />
        </div>
      </div>

      {/* Experience */}
      <div className="space-y-4">
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">Experience</h3>
          <button onClick={addExperience} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> Add</button>
        </div>
        {data.experience.map((exp, idx) => (
          <div key={idx} className="p-4 border rounded-lg bg-white relative shadow-sm hover:shadow-md transition-shadow">
            <button onClick={() => removeExperience(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <input placeholder="Title" value={exp.title} onChange={(e) => handleExperienceChange(idx, 'title', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              <input placeholder="Company" value={exp.company} onChange={(e) => handleExperienceChange(idx, 'company', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
            </div>
            <input placeholder="Duration (e.g. 2020 - Present)" value={exp.duration} onChange={(e) => handleExperienceChange(idx, 'duration', e.target.value)} className="border p-2 rounded w-full mb-2 focus:ring-1 focus:ring-linkedin outline-none" />
            <textarea placeholder="Description" value={exp.description} onChange={(e) => handleExperienceChange(idx, 'description', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" rows={2} />
          </div>
        ))}
      </div>

      {/* Education */}
      <div className="space-y-4">
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">Education</h3>
          <button onClick={addEducation} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> Add</button>
        </div>
        {data.education.map((edu, idx) => (
          <div key={idx} className="p-4 border rounded-lg bg-white relative shadow-sm">
            <button onClick={() => removeEducation(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="grid grid-cols-1 gap-2">
              <input placeholder="School/University" value={edu.school} onChange={(e) => handleEducationChange(idx, 'school', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              <div className="grid grid-cols-2 gap-2">
                 <input placeholder="Degree" value={edu.degree} onChange={(e) => handleEducationChange(idx, 'degree', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                 <input placeholder="Year" value={edu.year} onChange={(e) => handleEducationChange(idx, 'year', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Certifications */}
      <div className="space-y-4">
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">Certifications</h3>
          <button onClick={addCertification} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> Add</button>
        </div>
        {data.certifications.map((cert, idx) => (
          <div key={idx} className="p-4 border rounded-lg bg-white relative shadow-sm">
            <button onClick={() => removeCertification(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="flex items-start gap-4">
               {/* Badge Icon Display */}
               <div className="shrink-0">
                  {cert.badgeUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cert.badgeUrl} alt="Badge" className="w-12 h-12 object-contain border rounded p-1" />
                  ) : (
                    <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center border border-dashed border-gray-300">
                      <Award size={20} className="text-gray-400" />
                    </div>
                  )}
               </div>
               
               <div className="flex-1 space-y-2">
                  <div className="flex gap-2">
                    <input placeholder="Certification Name" value={cert.name} onChange={(e) => handleCertificationChange(idx, 'name', e.target.value)} className="flex-1 border p-2 rounded focus:ring-1 focus:ring-linkedin outline-none" />
                    <button 
                      onClick={() => fetchBadge(idx)}
                      disabled={badgeLoading === idx} 
                      className="bg-slate-100 border text-slate-700 px-3 py-2 rounded hover:bg-slate-200 transition-colors flex items-center gap-1 text-sm whitespace-nowrap"
                      title="Find badge online"
                    >
                      {badgeLoading === idx ? <span className="animate-spin h-4 w-4 border-2 border-slate-500 border-t-transparent rounded-full"></span> : <Search size={14} />} 
                      <span className="hidden sm:inline">Badge</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input placeholder="Issuer (e.g. AWS, Google)" value={cert.issuer} onChange={(e) => handleCertificationChange(idx, 'issuer', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                    <input placeholder="Year" value={cert.year} onChange={(e) => handleCertificationChange(idx, 'year', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                  </div>
                  {/* Manual URL entry if needed */}
                  <input placeholder="Badge URL (Optional)" value={cert.badgeUrl || ''} onChange={(e) => handleCertificationChange(idx, 'badgeUrl', e.target.value)} className="border p-2 rounded w-full text-xs text-gray-500 focus:ring-1 focus:ring-linkedin outline-none" />
               </div>
            </div>
          </div>
        ))}
        {data.certifications.length === 0 && (
          <p className="text-sm text-gray-500 italic">No certifications added.</p>
        )}
      </div>

      {/* Skills */}
      <div>
        <div className="flex justify-between items-center mb-2 border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">Skills</h3>
          <button onClick={() => addItem('skills')} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> Add</button>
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
          <h3 className="text-lg font-semibold text-gray-700">Languages</h3>
          <button onClick={() => addItem('languages')} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> Add</button>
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
