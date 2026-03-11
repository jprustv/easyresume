import type { TemplateMetadata } from '../types';
import ModernTemplate from './modern/ModernTemplate';
import ModernCoverLetter from './modern/CoverLetter';
import ClassicTemplate from './classic/ClassicTemplate';
import ClassicCoverLetter from './classic/CoverLetter';
import CreativeTemplate from './creative/CreativeTemplate';
import CreativeCoverLetter from './creative/CoverLetter';
import MinimalTemplate from './minimal/MinimalTemplate';
import MinimalCoverLetter from './minimal/CoverLetter';
import ExecutiveTemplate from './executive/ExecutiveTemplate';
import ExecutiveCoverLetter from './executive/CoverLetter';
import ProfessionalTemplate from './professional/ProfessionalTemplate';
import ProfessionalCoverLetter from './professional/CoverLetter';
import ElegantTemplate from './elegant/ElegantTemplate';
import ElegantCoverLetter from './elegant/CoverLetter';
import BoldTemplate from './bold/BoldTemplate';
import BoldCoverLetter from './bold/CoverLetter';
import CompactTemplate from './compact/CompactTemplate';
import CompactCoverLetter from './compact/CoverLetter';
import CoralTemplate from './coral/CoralTemplate';
import CoralCoverLetter from './coral/CoverLetter';
import CorporateTemplate from './corporate/CorporateTemplate';
import CorporateCoverLetter from './corporate/CoverLetter';
import FreshgradTemplate from './freshgrad/FreshgradTemplate';
import FreshgradCoverLetter from './freshgrad/CoverLetter';
import HorizonTemplate from './horizon/HorizonTemplate';
import HorizonCoverLetter from './horizon/CoverLetter';
import InfographicTemplate from './infographic/InfographicTemplate';
import InfographicCoverLetter from './infographic/CoverLetter';
import MidnightTemplate from './midnight/MidnightTemplate';
import MidnightCoverLetter from './midnight/CoverLetter';
import MonochromeTemplate from './monochrome/MonochromeTemplate';
import MonochromeCoverLetter from './monochrome/CoverLetter';
import NatureTemplate from './nature/NatureTemplate';
import NatureCoverLetter from './nature/CoverLetter';
import LuxeTemplate from './luxe/LuxeTemplate';
import LuxeCoverLetter from './luxe/CoverLetter';
import NordicTemplate from './nordic/NordicTemplate';
import NordicCoverLetter from './nordic/CoverLetter';
import TechTemplate from './tech/TechTemplate';
import TechCoverLetter from './tech/CoverLetter';
import LinkedinTemplate from './linkedin/LinkedinTemplate';
import LinkedinCoverLetter from './linkedin/CoverLetter';
import SlateTemplate from './slate/SlateTemplate';
import SlateCoverLetter from './slate/CoverLetter';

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
    coverLetterComponent: ClassicCoverLetter,
  },
  {
    id: 'creative',
    name: 'Creative',
    description: 'Two-column layout with a colored sidebar, skill tags, and modern accent colors.',
    thumbnail: '/images/templates/creative.svg',
    tier: 'pro',
    component: CreativeTemplate,
    coverLetterComponent: CreativeCoverLetter,
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Maximum whitespace and typography-driven design. Grayscale, no decorations.',
    thumbnail: '/images/templates/minimal.svg',
    tier: 'pro',
    component: MinimalTemplate,
    coverLetterComponent: MinimalCoverLetter,
  },
  {
    id: 'executive',
    name: 'Executive',
    description: 'Dark header with crimson accents. Two-column body ideal for senior professionals.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: ExecutiveTemplate,
    coverLetterComponent: ExecutiveCoverLetter,
  },
  {
    id: 'professional',
    name: 'Professional',
    description: 'Structured sidebar with photo, skill bars, and timeline-style experience layout.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'free',
    component: ProfessionalTemplate,
    coverLetterComponent: ProfessionalCoverLetter,
  },
  {
    id: 'elegant',
    name: 'Elegant',
    description: 'Emerald banner header with refined two-column layout and decorative dividers.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: ElegantTemplate,
    coverLetterComponent: ElegantCoverLetter,
  },
  {
    id: 'bold',
    name: 'Bold',
    description: 'High-contrast dark sidebar with amber accents, progress bars, and strong typography.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: BoldTemplate,
    coverLetterComponent: BoldCoverLetter,
  },
  {
    id: 'compact',
    name: 'Compact',
    description: 'Dense information-rich layout with a slim left rail, ideal for experienced professionals.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: CompactTemplate,
    coverLetterComponent: CompactCoverLetter,
  },
  {
    id: 'coral',
    name: 'Coral',
    description: 'Warm rose accent, centered header, and rounded card sections for a friendly feel.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: CoralTemplate,
    coverLetterComponent: CoralCoverLetter,
  },
  {
    id: 'corporate',
    name: 'Corporate',
    description: 'Navy and gold conservative design with serif fonts, perfect for banking and legal.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: CorporateTemplate,
    coverLetterComponent: CorporateCoverLetter,
  },
  {
    id: 'freshgrad',
    name: 'Fresh Grad',
    description: 'Education-first layout with teal accents and skill highlight bars for new graduates.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: FreshgradTemplate,
    coverLetterComponent: FreshgradCoverLetter,
  },
  {
    id: 'horizon',
    name: 'Horizon',
    description: 'Indigo-to-violet gradient header with timeline dots for experience entries.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: HorizonTemplate,
    coverLetterComponent: HorizonCoverLetter,
  },
  {
    id: 'infographic',
    name: 'Infographic',
    description: 'Data-viz inspired with a cyan sidebar, percentage bars, and visual skill indicators.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: InfographicTemplate,
    coverLetterComponent: InfographicCoverLetter,
  },
  {
    id: 'midnight',
    name: 'Midnight',
    description: 'Dark mode resume with a near-black background and electric blue accents.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: MidnightTemplate,
    coverLetterComponent: MidnightCoverLetter,
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    description: 'Strictly black, white, and gray — zero color, maximum ATS compatibility.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: MonochromeTemplate,
    coverLetterComponent: MonochromeCoverLetter,
  },
  {
    id: 'nature',
    name: 'Nature',
    description: 'Emerald sidebar with organic rounded shapes and a natural, earthy aesthetic.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: NatureTemplate,
    coverLetterComponent: NatureCoverLetter,
  },
  {
    id: 'luxe',
    name: 'Luxe',
    description: 'Matte black header with gold accents and serif typography for a luxury executive look.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: LuxeTemplate,
    coverLetterComponent: LuxeCoverLetter,
  },
  {
    id: 'nordic',
    name: 'Nordic',
    description: 'Ice-blue accents with generous whitespace and light typography, Scandinavian minimalism.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: NordicTemplate,
    coverLetterComponent: NordicCoverLetter,
  },
  {
    id: 'tech',
    name: 'Tech',
    description: 'Terminal-inspired header with monospace accents, built for developers and engineers.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: TechTemplate,
    coverLetterComponent: TechCoverLetter,
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    description: 'Professional blue tones inspired by LinkedIn, rounded avatar, and grouped skill badges.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: LinkedinTemplate,
    coverLetterComponent: LinkedinCoverLetter,
  },
  {
    id: 'slate',
    name: 'Slate',
    description: 'Gray-toned creative layout with diagonal header, card sections, and grouped skill clouds.',
    thumbnail: '/images/templates/modern.svg',
    tier: 'pro',
    component: SlateTemplate,
    coverLetterComponent: SlateCoverLetter,
  },
];

/** Look up a template by ID. Returns undefined for unknown IDs. */
export function getTemplate(id: string): TemplateMetadata | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
