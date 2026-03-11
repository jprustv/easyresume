import type { TemplateMetadata } from '../types';
import ModernTemplate from './modern/ModernTemplate';
import ModernCoverLetter from './modern/CoverLetter';
import ClassicTemplate from './classic/ClassicTemplate';
import CreativeTemplate from './creative/CreativeTemplate';
import MinimalTemplate from './minimal/MinimalTemplate';
import ExecutiveTemplate from './executive/ExecutiveTemplate';
import ProfessionalTemplate from './professional/ProfessionalTemplate';
import ElegantTemplate from './elegant/ElegantTemplate';
import BoldTemplate from './bold/BoldTemplate';
import CompactTemplate from './compact/CompactTemplate';
import CoralTemplate from './coral/CoralTemplate';
import CorporateTemplate from './corporate/CorporateTemplate';
import FreshgradTemplate from './freshgrad/FreshgradTemplate';
import HorizonTemplate from './horizon/HorizonTemplate';
import InfographicTemplate from './infographic/InfographicTemplate';
import MidnightTemplate from './midnight/MidnightTemplate';
import MonochromeTemplate from './monochrome/MonochromeTemplate';
import NatureTemplate from './nature/NatureTemplate';
import LuxeTemplate from './luxe/LuxeTemplate';
import NordicTemplate from './nordic/NordicTemplate';
import TechTemplate from './tech/TechTemplate';
import LinkedinTemplate from './linkedin/LinkedinTemplate';
import SlateTemplate from './slate/SlateTemplate';

// Re-export for convenience
export { ModernTemplate, ClassicTemplate, CreativeTemplate, MinimalTemplate };
export { ExecutiveTemplate, ProfessionalTemplate, ElegantTemplate, BoldTemplate };
export { CompactTemplate, CoralTemplate, CorporateTemplate, FreshgradTemplate };
export { HorizonTemplate, InfographicTemplate, MidnightTemplate, MonochromeTemplate };
export { NatureTemplate, LuxeTemplate, NordicTemplate, TechTemplate };
export { LinkedinTemplate, SlateTemplate };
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
    coverLetterComponent: ModernCoverLetter,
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
  {
    id: 'compact',
    name: 'Compact',
    description: 'Dense information-rich layout with a slim left rail, ideal for experienced professionals.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: CompactTemplate,
  },
  {
    id: 'coral',
    name: 'Coral',
    description: 'Warm rose accent, centered header, and rounded card sections for a friendly feel.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: CoralTemplate,
  },
  {
    id: 'corporate',
    name: 'Corporate',
    description: 'Navy and gold conservative design with serif fonts, perfect for banking and legal.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: CorporateTemplate,
  },
  {
    id: 'freshgrad',
    name: 'Fresh Grad',
    description: 'Education-first layout with teal accents and skill highlight bars for new graduates.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: FreshgradTemplate,
  },
  {
    id: 'horizon',
    name: 'Horizon',
    description: 'Indigo-to-violet gradient header with timeline dots for experience entries.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: HorizonTemplate,
  },
  {
    id: 'infographic',
    name: 'Infographic',
    description: 'Data-viz inspired with a cyan sidebar, percentage bars, and visual skill indicators.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: InfographicTemplate,
  },
  {
    id: 'midnight',
    name: 'Midnight',
    description: 'Dark mode resume with a near-black background and electric blue accents.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: MidnightTemplate,
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    description: 'Strictly black, white, and gray — zero color, maximum ATS compatibility.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: MonochromeTemplate,
  },
  {
    id: 'nature',
    name: 'Nature',
    description: 'Emerald sidebar with organic rounded shapes and a natural, earthy aesthetic.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: NatureTemplate,
  },
  {
    id: 'luxe',
    name: 'Luxe',
    description: 'Matte black header with gold accents and serif typography for a luxury executive look.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: LuxeTemplate,
  },
  {
    id: 'nordic',
    name: 'Nordic',
    description: 'Ice-blue accents with generous whitespace and light typography, Scandinavian minimalism.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: NordicTemplate,
  },
  {
    id: 'tech',
    name: 'Tech',
    description: 'Terminal-inspired header with monospace accents, built for developers and engineers.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: TechTemplate,
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    description: 'Professional blue tones inspired by LinkedIn, rounded avatar, and grouped skill badges.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: LinkedinTemplate,
  },
  {
    id: 'slate',
    name: 'Slate',
    description: 'Gray-toned creative layout with diagonal header, card sections, and grouped skill clouds.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: SlateTemplate,
  },
];

/** Look up a template by ID. Returns undefined for unknown IDs. */
export function getTemplate(id: string): TemplateMetadata | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
