import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { ProfileData } from '../types';
import Stepper from './profile-editor/Stepper';
import BasicsStep from './profile-editor/BasicsStep';
import ExperienceStep from './profile-editor/ExperienceStep';
import EducationStep from './profile-editor/EducationStep';
import SkillsStep from './profile-editor/SkillsStep';
import FinalStep from './profile-editor/FinalStep';
import TemplateStep from './profile-editor/TemplateStep';
import { useProfileSuggestions } from '../hooks/useProfileSuggestions';

interface ProfileEditorProps {
  data: ProfileData;
  onChange: (data: ProfileData) => void;
  initialStep?: number | null;
  onInitialStepConsumed?: () => void;
  suggestionDebounceMs?: number;
  selectedTemplateId: string;
  onSelectTemplate: (id: string) => void;
  onUpgrade?: () => void;
}

const ProfileEditor: React.FC<ProfileEditorProps> = ({ data, onChange, initialStep, onInitialStepConsumed, suggestionDebounceMs, selectedTemplateId, onSelectTemplate, onUpgrade }) => {
  const { t } = useLanguage();

  // --- Guarded field change (prevents no-op re-renders) ---
  const handleChange = (field: keyof ProfileData, value: any) => {
    try {
      const prevField = (data as any)[field];
      const prevStr = JSON.stringify(prevField === undefined ? null : prevField);
      const nextStr = JSON.stringify(value === undefined ? null : value);
      if (prevStr === nextStr) return;
    } catch (_e) {
      // If serialization fails, fall through to setting state normally
    }
    onChange({ ...data, [field]: value });
  };

  // --- Stepper ---
  const steps = (t('profileEditor.revamp.stepper') as unknown) as string[];
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (initialStep !== undefined && initialStep !== null) {
      setActiveStep(initialStep);
      if (onInitialStepConsumed) onInitialStepConsumed();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialStep]);

  const handleSetActiveStep = (i: number) => {
    setActiveStep(i);
    (async () => { try { const analytics = await import('../lib/analytics'); analytics.default.trackEvent('profile_editor.step_changed', { step: i, name: steps?.[i] || '' }); } catch (_e) {} })();
  };

  // --- Suggestions hook ---
  const suggestions = useProfileSuggestions({ data, suggestionDebounceMs });

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-bold text-gray-800 border-b pb-2">{t('profileEditor.title')}</h2>

      <BasicsStep visible={activeStep === 0} data={data} onFieldChange={handleChange} />

      <ExperienceStep
        visible={activeStep === 1}
        data={data}
        onFieldChange={handleChange}
        suggestionsByIndex={suggestions.suggestionsByIndex}
        suggestionsErrorByIndex={suggestions.suggestionsErrorByIndex}
        generatingExperience={suggestions.generatingExperience}
        isAiWandBlocked={suggestions.isAiWandBlocked}
        blockedTooltip={suggestions.blockedTooltip}
        onHelpMe={suggestions.handleHelpMe}
        onTryAgain={suggestions.handleTryAgain}
        onSuggestionUsed={suggestions.handleSuggestionUsed}
      />

      <EducationStep visible={activeStep === 2} data={data} onFieldChange={handleChange} />

      <SkillsStep
        visible={activeStep === 3}
        data={data}
        onFieldChange={handleChange}
        skillSuggestions={suggestions.skillSuggestions}
        skillSuggestionsLoading={suggestions.skillSuggestionsLoading}
        removedSkillSuggestions={suggestions.removedSkillSuggestions}
        onSkillSuggestionUsed={suggestions.handleSkillSuggestionUsed}
      />

      <FinalStep
        visible={activeStep === 4}
        data={data}
        onFieldChange={handleChange}
        isLastStep={false}
      />

      <TemplateStep
        visible={activeStep === 5}
        selectedTemplateId={selectedTemplateId}
        onSelectTemplate={onSelectTemplate}
        onUpgrade={onUpgrade}
      />

      {/* Stepper (mobile-first) */}
      <div className="my-4">
        <Stepper steps={steps} active={activeStep} onChange={handleSetActiveStep} />
      </div>

      {/* Stepper footer controls */}
      <div className="flex items-center justify-between mt-4">
        <button onClick={() => setActiveStep(Math.max(0, activeStep - 1))} className="px-3 py-2 rounded border text-sm">Back</button>
        <div className="flex gap-2 items-center">
          <span className="text-sm text-gray-500">Step {activeStep+1} of {steps.length}</span>
          <button
            onClick={() => setActiveStep(Math.min(steps.length - 1, activeStep + 1))}
            disabled={activeStep === steps.length - 1}
            className={`px-3 py-2 rounded bg-primary text-white ${(activeStep === steps.length - 1) ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}`}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileEditor;
