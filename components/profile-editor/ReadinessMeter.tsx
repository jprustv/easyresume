import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';

interface ReadinessMeterProps {
  score: number; // 0..100
}

const ReadinessMeter: React.FC<ReadinessMeterProps> = ({ score }) => {
  const { t } = useLanguage();
  const pct = Math.max(0, Math.min(100, Math.round(score)));
  let stateText = t('profileEditor.revamp.readiness.empty');
  if (pct >= 70) stateText = t('profileEditor.revamp.readiness.full');
  else if (pct >= 20) stateText = t('profileEditor.revamp.readiness.basic');

  return (
    <div className="w-full bg-gray-100 rounded p-3 flex items-center gap-4" role="region" aria-label="AI readiness meter">
      <div className="flex-1" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Profile strength">
        <div className="h-2 bg-white rounded overflow-hidden border">
          <div className="h-full bg-gradient-to-r from-primary to-blue-500" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 text-xs text-gray-600 flex justify-between">
          <span aria-live="polite">{stateText}</span>
          <span className="font-medium">{pct}%</span>
        </div>
      </div>
    </div>
  );
};

export default ReadinessMeter;
