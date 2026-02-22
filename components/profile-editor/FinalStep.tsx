import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { ProfileData } from '../../types';
import { Trash2, Plus } from 'lucide-react';

interface FinalStepProps {
  visible: boolean;
  data: ProfileData;
  onFieldChange: (field: keyof ProfileData, value: any) => void;
  isLastStep: boolean;
}

const FinalStep: React.FC<FinalStepProps> = ({ visible, data, onFieldChange, isLastStep }) => {
  const { t } = useLanguage();

  const handleArrayChange = (index: number, value: string) => {
    const newArray = [...data.languages];
    newArray[index] = value;
    onFieldChange('languages', newArray);
  };

  const addLanguage = () => onFieldChange('languages', [...data.languages, '']);
  const removeLanguage = (index: number) => {
    const newArray = [...data.languages]; newArray.splice(index, 1); onFieldChange('languages', newArray);
  };

  return (
    <>
      {/* Languages */}
      <div className={`${!visible ? 'hidden' : ''}`}>
        <div className="flex justify-between items-center mb-2 border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.languages')}</h3>
          <button onClick={addLanguage} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.languages.map((lang, idx) => (
            <div key={idx} className="flex items-center bg-gray-50 rounded-md px-3 py-1 border shadow-sm group">
              <input
                value={lang}
                onChange={(e) => handleArrayChange(idx, e.target.value)}
                className="bg-transparent border-none focus:ring-0 text-sm w-32 outline-none"
              />
              <button onClick={() => removeLanguage(idx)} className="ml-1 text-gray-400 group-hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </div>

      {/* Extra information — free text area on the final step */}
      <div className={`${!isLastStep ? 'hidden' : ''} mt-4`}>
        <label htmlFor="revamp-extra-info" className="block text-sm font-medium text-gray-700 mb-1">{t('profileEditor.revamp.extraInformationLabel')}</label>
        <textarea
          id="revamp-extra-info"
          value={data.extraInformation || ''}
          onChange={(e) => onFieldChange('extraInformation', e.target.value)}
          placeholder={t('profileEditor.revamp.extraInformationPlaceholder') as string}
          className="w-full min-h-[120px] rounded-md border-gray-300 shadow-sm border p-3 focus:ring-linkedin focus:border-linkedin"
        />
      </div>
    </>
  );
};

export default FinalStep;
