import React from 'react';
import { TEMPLATES } from '../templates';
import { useLanguage } from '../contexts/LanguageContext';
import TemplateCard from './TemplateCard';

interface TemplateGalleryProps {
  onSelectTemplate: (id: string) => void;
  selectedTemplateId?: string;
}

/**
 * Grid gallery of available resume templates.
 * 2 columns on mobile, 4 on desktop.
 */
const TemplateGallery: React.FC<TemplateGalleryProps> = ({
  onSelectTemplate,
  selectedTemplateId,
}) => {
  const { t } = useLanguage();

  return (
    <section className="w-full max-w-5xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-slate-900">
          {t('templateGallery.title') !== 'templateGallery.title'
            ? t('templateGallery.title')
            : 'Choose Your Template'}
        </h2>
        <p className="text-slate-500 mt-2 text-sm">
          {t('templateGallery.subtitle') !== 'templateGallery.subtitle'
            ? t('templateGallery.subtitle')
            : 'Pick a design, and our AI will craft your resume to match.'}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {TEMPLATES.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            onSelect={onSelectTemplate}
            selected={selectedTemplateId === template.id}
          />
        ))}
      </div>
    </section>
  );
};

export default TemplateGallery;
