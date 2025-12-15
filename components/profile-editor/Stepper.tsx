import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';

interface StepperProps {
  steps: string[];
  active: number;
  onChange: (index: number) => void;
}

const Stepper: React.FC<StepperProps> = ({ steps, active, onChange }) => {
  const { t } = useLanguage();
  return (
    <div className="w-full overflow-x-auto">
      <div className="flex gap-3 items-center px-1 py-2">
        {steps.map((s, i) => (
          <button key={s} onClick={() => onChange(i)} className={`flex items-center gap-2 px-3 py-2 rounded ${i === active ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700'}`}>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${i === active ? 'bg-white text-primary' : 'bg-transparent text-gray-500'}`}>{i+1}</div>
            <div className="text-sm font-medium whitespace-nowrap">{s}</div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default Stepper;
