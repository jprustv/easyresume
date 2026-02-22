import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { ProfileData, Experience } from '../../types';
import { Trash2, Plus, Wand, Loader2 } from 'lucide-react';
import BulletInput from './BulletInput';

interface ExperienceStepProps {
  visible: boolean;
  data: ProfileData;
  onFieldChange: (field: keyof ProfileData, value: any) => void;
  suggestionsByIndex: Record<number, string[] | null | undefined>;
  suggestionsErrorByIndex: Record<number, boolean>;
  generatingExperience: number | null;
  isAiWandBlocked: boolean;
  blockedTooltip: string;
  onHelpMe: (idx: number) => Promise<void>;
  onTryAgain: (idx: number) => Promise<void>;
  onSuggestionUsed: (idx: number, text: string) => void;
}

const ExperienceStep: React.FC<ExperienceStepProps> = ({
  visible, data, onFieldChange,
  suggestionsByIndex, suggestionsErrorByIndex, generatingExperience,
  isAiWandBlocked, blockedTooltip,
  onHelpMe, onTryAgain, onSuggestionUsed,
}) => {
  const { t } = useLanguage();

  const handleExperienceChange = (index: number, field: keyof Experience, value: any) => {
    const newExp = [...data.experience];
    newExp[index] = { ...newExp[index], [field]: value };
    onFieldChange('experience', newExp);
  };

  const addExperience = () => {
    onFieldChange('experience', [{ title: '', company: '', duration: '', bullets: [] }, ...data.experience]);
  };

  const removeExperience = (index: number) => {
    const newExp = [...data.experience];
    newExp.splice(index, 1);
    onFieldChange('experience', newExp);
  };

  return (
    <div className={`${!visible ? 'hidden' : ''} space-y-4`}>
      <p className="text-sm text-gray-500">{t('profileEditor.revamp.why.experience')}</p>
      <div className="text-sm text-gray-600 italic mb-1">{t('profileEditor.revamp.dumpBanner')}</div>
      <div className="flex justify-between items-center border-b pb-1">
        <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.experience')}</h3>
        <button onClick={addExperience} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
      </div>

      {data.experience.map((exp, idx) => {
        const titleKey = (data.targetJobTitle || data.role || '').toLowerCase().trim();
        const suggestionsVal = suggestionsByIndex[idx];
        const isLoadingSuggestions = (!!titleKey && suggestionsVal === null);
        const examplesForExp = Array.isArray(suggestionsByIndex[idx]) ? (suggestionsByIndex[idx] as string[]).slice(0, 2) : undefined;

        return (
          <div key={idx} className="p-4 border rounded-lg bg-white relative shadow-sm hover:shadow-md transition-shadow">
            <button onClick={() => removeExperience(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <input placeholder={t('profileEditor.titlePlaceholder')} value={exp.title} onChange={(e) => handleExperienceChange(idx, 'title', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              <input placeholder={t('profileEditor.companyPlaceholder')} value={exp.company} onChange={(e) => handleExperienceChange(idx, 'company', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
            </div>
            <input placeholder={t('profileEditor.durationPlaceholder')} value={exp.duration} onChange={(e) => handleExperienceChange(idx, 'duration', e.target.value)} className="border p-2 rounded w-full mb-2 focus:ring-1 focus:ring-linkedin outline-none" />

            <div className="relative">
              {isLoadingSuggestions ? (
                <div className="mb-3">
                  <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                    <Loader2 className="animate-spin" />
                    <span>Loading suggestions…</span>
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-200 rounded w-3/4 animate-pulse" />
                    <div className="h-3 bg-gray-200 rounded w-2/3 animate-pulse" />
                    <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse" />
                  </div>
                </div>
              ) : (
                <>
                  <BulletInput
                    value={exp.bullets || []}
                    onChange={(items) => handleExperienceChange(idx, 'bullets', items)}
                    placeholder={t('profileEditor.revamp.experienceBulletsPlaceholder')}
                    examples={examplesForExp}
                    onSuggestionClick={(text: string) => onSuggestionUsed(idx, text)}
                  />

                  <div className="mt-2 flex gap-2 items-center">
                    {/* Hide the Help me button when this experience already has at least one bullet */}
                    {((exp.bullets || []).length === 0) && (
                      <button
                        title={isAiWandBlocked ? blockedTooltip : t('profileEditor.revamp.helpMeButton')}
                        onClick={() => onHelpMe(idx)}
                        disabled={generatingExperience === idx || isAiWandBlocked}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded ${(generatingExperience === idx || isAiWandBlocked) ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'hover:bg-gray-100'}`}>
                        <Wand size={14} />
                        <span className="text-sm">{t('profileEditor.revamp.helpMeButton')}</span>
                      </button>
                    )}

                    {/* Only show Try Again when we previously encountered an error */}
                    {(suggestionsErrorByIndex[idx]) && (
                      <button
                        onClick={() => onTryAgain(idx)}
                        disabled={generatingExperience === idx || isAiWandBlocked}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-sm border ${ (generatingExperience === idx || isAiWandBlocked) ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'hover:bg-gray-50' }`}>
                        {t('profileEditor.revamp.tryAgain')}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ExperienceStep;
