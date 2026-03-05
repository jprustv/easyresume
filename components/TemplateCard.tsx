import React from 'react';
import type { TemplateMetadata } from '../types';

interface TemplateCardProps {
  template: TemplateMetadata;
  onSelect: (id: string) => void;
  selected?: boolean;
}

/**
 * A single template preview card with thumbnail, name, tier badge,
 * and "Use this template" CTA on hover.
 */
const TemplateCard: React.FC<TemplateCardProps> = ({ template, onSelect, selected }) => {
  return (
    <button
      type="button"
      onClick={() => onSelect(template.id)}
      aria-label={`Select ${template.name} template`}
      className={`group relative flex flex-col rounded-xl overflow-hidden border-2 transition-all duration-200 cursor-pointer text-left
        ${selected
          ? 'border-blue-500 ring-2 ring-blue-200 shadow-lg'
          : 'border-slate-200 hover:border-blue-300 hover:shadow-md'
        }`}
    >
      {/* Thumbnail */}
      <div className="aspect-[3/4] bg-slate-100 relative overflow-hidden">
        <img
          src={template.thumbnail}
          alt={`${template.name} template preview`}
          className="w-full h-full object-cover object-top"
        />

        {/* Pro badge */}
        {template.tier === 'pro' && (
          <span className="absolute top-2 right-2 px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-400 text-amber-900 rounded-full shadow-sm">
            Pro
          </span>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-blue-600/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <span className="text-white text-sm font-semibold px-4 py-2 rounded-lg bg-blue-700">
            Use this template
          </span>
        </div>
      </div>

      {/* Name */}
      <div className="px-3 py-2.5 bg-white">
        <p className="text-sm font-medium text-slate-800">{template.name}</p>
        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{template.description}</p>
      </div>
    </button>
  );
};

export default TemplateCard;
