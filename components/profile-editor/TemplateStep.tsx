import React from 'react';
import TemplateGallery from '../TemplateGallery';

interface TemplateStepProps {
  visible: boolean;
  selectedTemplateId: string;
  onSelectTemplate: (id: string) => void;
  onUpgrade?: () => void;
}

const TemplateStep: React.FC<TemplateStepProps> = ({
  visible,
  selectedTemplateId,
  onSelectTemplate,
  onUpgrade,
}) => {
  if (!visible) return null;

  return (
    <div>
      <TemplateGallery
        onSelectTemplate={onSelectTemplate}
        selectedTemplateId={selectedTemplateId}
        onUpgrade={onUpgrade}
      />
    </div>
  );
};

export default TemplateStep;
