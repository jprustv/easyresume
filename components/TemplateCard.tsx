import React from 'react';
import type { TemplateMetadata } from '../types';
import { SAMPLE_RESUME_CONTENT } from '../templates';

interface TemplateCardProps {
  template: TemplateMetadata;
  onSelect: (id: string) => void;
  onZoom?: (id: string) => void;
  selected?: boolean;
}

/**
 * A single template preview card with a live mini-preview of the actual
 * template rendered with sample data, name, tier badge, zoom icon, and hover CTA.
 *
 * The template is rendered at 850px width (matching the Lambda PDF pipeline)
 * and CSS-scaled down to fit the card thumbnail area.
 */
const TemplateCard: React.FC<TemplateCardProps> = ({ template, onSelect, onZoom, selected }) => {
  const Component = template.component;

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={() => onSelect(template.id)}
        aria-label={`Select ${template.name} template`}
        className={`relative flex flex-col rounded-xl overflow-hidden border-2 transition-all duration-200 cursor-pointer text-left w-full
          ${selected
            ? 'border-blue-500 ring-2 ring-blue-200 shadow-lg'
            : 'border-slate-200 hover:border-blue-300 hover:shadow-md'
          }`}
      >
        {/* Live template preview (scaled down) */}
        <div className="aspect-[3/4] bg-white relative overflow-hidden">
          <div
            className="absolute top-0 left-0 origin-top-left pointer-events-none select-none"
            style={{ width: '850px', transform: 'scale(0.28)' }}
          >
            <Component content={SAMPLE_RESUME_CONTENT} />
          </div>

          {/* Pro badge */}
          {template.tier === 'pro' && (
            <span className="absolute top-2 right-2 px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-400 text-amber-900 rounded-full shadow-sm z-10">
              Pro
            </span>
          )}

          {/* Hover overlay */}
          <div className="absolute inset-0 bg-blue-600/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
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

      {/* Zoom button (top-left corner, visible on hover) */}
      {onZoom && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onZoom(template.id);
          }}
          aria-label={`Preview ${template.name} template`}
          className="absolute top-2 left-2 z-20 w-8 h-8 rounded-full bg-white/90 shadow-md border border-slate-200 flex items-center justify-center
            opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-white cursor-pointer"
        >
          <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default TemplateCard;
