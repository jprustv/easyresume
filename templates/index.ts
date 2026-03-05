import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ResumeContent, TemplateMetadata } from '../types';
import ModernTemplate from './modern/ModernTemplate';
import ClassicTemplate from './classic/ClassicTemplate';
import CreativeTemplate from './creative/CreativeTemplate';
import MinimalTemplate from './minimal/MinimalTemplate';

// Re-export for convenience
export { ModernTemplate, ClassicTemplate, CreativeTemplate, MinimalTemplate };
export { SAMPLE_RESUME_CONTENT } from './sampleData';

/**
 * Template registry — all available resume templates.
 * Adding a new template:
 *   1. Create `templates/<id>/<Name>Template.tsx` (React.FC<{ content: ResumeContent }>)
 *   2. Add an entry to the TEMPLATES array below
 *   3. Import and re-export above
 */
export const TEMPLATES: TemplateMetadata[] = [
  {
    id: 'modern',
    name: 'Modern',
    description: 'Clean single-column layout with subtle accent colors and a professional feel.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'free',
    component: ModernTemplate,
  },
  {
    id: 'classic',
    name: 'Classic',
    description: 'Traditional resume style with serif headings, horizontal dividers, and conservative colors.',
    thumbnail: '/images/templates/classic.svg',
    tier: 'free',
    component: ClassicTemplate,
  },
  {
    id: 'creative',
    name: 'Creative',
    description: 'Two-column layout with a colored sidebar, skill tags, and modern accent colors.',
    thumbnail: '/images/templates/creative.svg',
    tier: 'pro',
    component: CreativeTemplate,
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Maximum whitespace and typography-driven design. Grayscale, no decorations.',
    thumbnail: '/images/templates/minimal.svg',
    tier: 'pro',
    component: MinimalTemplate,
  },
];

/** Look up a template by ID. Returns undefined for unknown IDs. */
export function getTemplate(id: string): TemplateMetadata | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

/**
 * Render a template to a static HTML string using React SSR.
 * The returned HTML is ready to be injected into the Lambda PDF pipeline's
 * `#resume-root` container (which wraps it with Tailwind CDN + Font Awesome).
 *
 * @throws Error if the template ID is not found in the registry.
 */
export function renderTemplateToHtml(templateId: string, content: ResumeContent): string {
  const template = getTemplate(templateId);
  if (!template) {
    throw new Error(`Unknown template: "${templateId}". Available: ${TEMPLATES.map((t) => t.id).join(', ')}`);
  }

  const element = React.createElement(template.component, { content });
  return renderToStaticMarkup(element);
}
