import React, { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { ProfileData, Education, Certification, Course } from '../../types';
import { Trash2, Plus, Upload, Award } from 'lucide-react';
import { resizeImageToDataUrl } from '../../lib/image';

interface EducationStepProps {
  visible: boolean;
  data: ProfileData;
  onFieldChange: (field: keyof ProfileData, value: any) => void;
}

const EducationStep: React.FC<EducationStepProps> = ({ visible, data, onFieldChange }) => {
  const { t } = useLanguage();
  const [processingBadgeIndex, setProcessingBadgeIndex] = useState<number | null>(null);

  // --- Education CRUD ---
  const handleEducationChange = (index: number, field: keyof Education, value: string) => {
    const newEdu = [...data.education];
    newEdu[index] = { ...newEdu[index], [field]: value };
    onFieldChange('education', newEdu);
  };
  const addEducation = () => onFieldChange('education', [...data.education, { school: '', degree: '', year: '' }]);
  const removeEducation = (index: number) => {
    const next = [...data.education]; next.splice(index, 1); onFieldChange('education', next);
  };

  // --- Certifications CRUD ---
  const handleCertificationChange = (index: number, field: keyof Certification, value: string) => {
    const next = [...data.certifications];
    next[index] = { ...next[index], [field]: value };
    onFieldChange('certifications', next);
  };
  const addCertification = () => onFieldChange('certifications', [...data.certifications, { name: '', issuer: '', year: '' }]);
  const removeCertification = (index: number) => {
    const next = [...data.certifications]; next.splice(index, 1); onFieldChange('certifications', next);
  };

  const handleBadgeFileUpload = async (index: number, file?: File) => {
    if (!file) return;
    try {
      setProcessingBadgeIndex(index);
      const dataUrl = await resizeImageToDataUrl(file, 128, 'image/png', 0.9);
      handleCertificationChange(index, 'badgeUrl', dataUrl);
    } catch (err) {
      console.error('Badge upload error', err);
    } finally {
      setProcessingBadgeIndex(null);
    }
  };

  // --- Courses CRUD ---
  const handleCourseChange = (index: number, field: keyof Course, value: string) => {
    const next = [...data.courses];
    next[index] = { ...next[index], [field]: value };
    onFieldChange('courses', next);
  };
  const addCourse = () => onFieldChange('courses', [...data.courses, { name: '', institution: '', year: '' }]);
  const removeCourse = (index: number) => {
    const next = [...data.courses]; next.splice(index, 1); onFieldChange('courses', next);
  };

  const classes = !visible ? 'hidden' : '';

  return (
    <>
      {/* Education */}
      <div className={`${classes} space-y-4`}>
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
      <div className={`${classes} space-y-4`}>
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.certifications')}</h3>
          <button onClick={addCertification} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        {data.certifications.map((cert, idx) => (
          <div key={idx} className="p-4 pr-10 border rounded-lg bg-white relative shadow-sm">
            <button onClick={() => removeCertification(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="flex flex-wrap items-start gap-4">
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
              </div>
            </div>
          </div>
        ))}
        {data.certifications.length === 0 && (
          <p className="text-sm text-gray-500 italic">{t('profileEditor.noCertsAdded')}</p>
        )}
      </div>

      {/* Courses */}
      <div className={`${classes} space-y-4`}>
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.courses')}</h3>
          <button onClick={addCourse} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        {data.courses.map((course, idx) => (
          <div key={idx} className="p-4 border rounded-lg bg-white relative shadow-sm">
            <button onClick={() => removeCourse(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="grid grid-cols-1 gap-2">
              <input placeholder={t('profileEditor.courseNamePlaceholder')} value={course.name} onChange={(e) => handleCourseChange(idx, 'name', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              <div className="grid grid-cols-2 gap-2">
                <input placeholder={t('profileEditor.institutionPlaceholder')} value={course.institution} onChange={(e) => handleCourseChange(idx, 'institution', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                <input placeholder={t('profileEditor.yearPlaceholder')} value={course.year} onChange={(e) => handleCourseChange(idx, 'year', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              </div>
            </div>
          </div>
        ))}
        {data.courses.length === 0 && (
          <p className="text-sm text-gray-500 italic">{t('profileEditor.noCoursesAdded')}</p>
        )}
      </div>
    </>
  );
};

export default EducationStep;
