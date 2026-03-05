import type { TemplateMetadata } from '../types';
import ModernTemplate from './modern/ModernTemplate';
import ClassicTemplate from './classic/ClassicTemplate';
import CreativeTemplate from './creative/CreativeTemplate';
import MinimalTemplate from './minimal/MinimalTemplate';
import ExecutiveTemplate from './executive/ExecutiveTemplate';
import ProfessionalTemplate from './professional/ProfessionalTemplate';
import ElegantTemplate from './elegant/ElegantTemplate';
import BoldTemplate from './bold/BoldTemplate';

// Re-export for convenience
export { ModernTemplate, ClassicTemplate, CreativeTemplate, MinimalTemplate };
export { ExecutiveTemplate, ProfessionalTemplate, ElegantTemplate, BoldTemplate };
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
  {
    id: 'executive',
    name: 'Executive',
    description: 'Dark header with crimson accents. Two-column body ideal for senior professionals.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: ExecutiveTemplate,
  },
  {
    id: 'professional',
    name: 'Professional',
    description: 'Structured sidebar with photo, skill bars, and timeline-style experience layout.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'free',
    component: ProfessionalTemplate,
  },
  {
    id: 'elegant',
    name: 'Elegant',
    description: 'Emerald banner header with refined two-column layout and decorative dividers.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: ElegantTemplate,
  },
  {
    id: 'bold',
    name: 'Bold',
    description: 'High-contrast dark sidebar with amber accents, progress bars, and strong typography.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: BoldTemplate,
  },
];

/** Look up a template by ID. Returns undefined for unknown IDs. */
export function getTemplate(id: string): TemplateMetadata | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
