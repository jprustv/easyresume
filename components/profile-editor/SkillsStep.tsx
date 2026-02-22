import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { ProfileData } from '../../types';
import { Trash2, Plus } from 'lucide-react';

interface SkillsStepProps {
  visible: boolean;
  data: ProfileData;
  onFieldChange: (field: keyof ProfileData, value: any) => void;
  skillSuggestions: string[];
  skillSuggestionsLoading: boolean;
  removedSkillSuggestions: string[];
  onSkillSuggestionUsed: (skill: string) => void;
}

const SkillsStep: React.FC<SkillsStepProps> = ({
  visible, data, onFieldChange,
  skillSuggestions, skillSuggestionsLoading, removedSkillSuggestions,
  onSkillSuggestionUsed,
}) => {
  const { t } = useLanguage();

  const handleArrayChange = (index: number, value: string) => {
    const newArray = [...data.skills];
    newArray[index] = value;
    onFieldChange('skills', newArray);
  };

  const addSkill = () => onFieldChange('skills', [...data.skills, '']);
  const removeSkill = (index: number) => {
    const newArray = [...data.skills]; newArray.splice(index, 1); onFieldChange('skills', newArray);
  };

  return (
    <div className={`${!visible ? 'hidden' : ''}`}>
      {/* Why microcopy for Skills */}
      <p className="text-sm text-gray-500">{t('profileEditor.revamp.why.skills')}</p>
      <div className="flex justify-between items-center mb-2 border-b pb-1">
        <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.skills')}</h3>
        <button onClick={addSkill} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
      </div>

      {/* Suggested skills based on target job title */}
      {data.targetJobTitle && (
        <div className="mb-3">
          <p className="text-sm text-gray-600 mb-2">{t('profileEditor.revamp.skillsSuggestedTitle')} <strong>{data.targetJobTitle}</strong></p>
          <div className="flex flex-wrap gap-2">
            {skillSuggestionsLoading ? (
              <div className="text-sm text-gray-500">Loading skills…</div>
            ) : (
              skillSuggestions
                .filter(s => !data.skills.includes(s) && !removedSkillSuggestions.includes(s))
                .map((s) => (
                  <button key={s} onClick={() => {
                    if (!data.skills.includes(s)) onFieldChange('skills', [...data.skills, s]);
                    onSkillSuggestionUsed(s);
                  }} className="px-3 py-1 bg-gray-100 rounded-md text-sm hover:bg-gray-200">{s}</button>
                ))
            )}
          </div>
        </div>
      )}

      {data.skills.length === 0 && (
        <div className="mt-2 p-3 bg-yellow-50 border border-yellow-100 rounded text-sm text-yellow-800">
          {t('profileEditor.revamp.skillsWarning')}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {data.skills.map((skill, idx) => (
          <div key={idx} className="flex items-center bg-gray-50 rounded-md px-3 py-1 border shadow-sm group">
            <input
              value={skill}
              onChange={(e) => handleArrayChange(idx, e.target.value)}
              className="bg-transparent border-none focus:ring-0 text-sm w-32 outline-none"
            />
            <button onClick={() => removeSkill(idx)} className="ml-1 text-gray-400 group-hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SkillsStep;
