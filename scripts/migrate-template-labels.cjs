/**
 * One-time migration script: replace hardcoded English section headings in all
 * resume templates with calls to getSectionLabels(detectedLanguage).
 *
 * Run: node scripts/migrate-template-labels.cjs
 */
const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, '..', 'templates');

const templates = [
  'modern/ModernTemplate.tsx',
  'classic/ClassicTemplate.tsx',
  'creative/CreativeTemplate.tsx',
  'minimal/MinimalTemplate.tsx',
  'executive/ExecutiveTemplate.tsx',
  'professional/ProfessionalTemplate.tsx',
  'elegant/ElegantTemplate.tsx',
  'bold/BoldTemplate.tsx',
  'compact/CompactTemplate.tsx',
  'coral/CoralTemplate.tsx',
  'corporate/CorporateTemplate.tsx',
  'freshgrad/FreshgradTemplate.tsx',
  'horizon/HorizonTemplate.tsx',
  'infographic/InfographicTemplate.tsx',
  'midnight/MidnightTemplate.tsx',
  'monochrome/MonochromeTemplate.tsx',
  'nature/NatureTemplate.tsx',
  'luxe/LuxeTemplate.tsx',
  'nordic/NordicTemplate.tsx',
  'tech/TechTemplate.tsx',
  'linkedin/LinkedinTemplate.tsx',
  'slate/SlateTemplate.tsx',
];

// Sorted longest-first to prevent partial matches (e.g. "Experience" matching
// inside "Professional Experience" or "Work Experience").
const headingReplacements = [
  ['Professional Summary', 'labels.summary'],
  ['Professional Experience', 'labels.professionalExperience'],
  ['Additional Information', 'labels.additionalInfo'],
  ['Courses & Training', 'labels.coursesTraining'],
  ['Work Experience', 'labels.workExperience'],
  ['Certifications', 'labels.certifications'],
  ['Experience', 'labels.experience'],
  ['Education', 'labels.education'],
  ['Expertise', 'labels.expertise'],
  ['Languages', 'labels.languages'],
  ['Additional', 'labels.additional'],
  ['About Me', 'labels.aboutMe'],
  ['About', 'labels.about'],
  ['Contact', 'labels.contact'],
  ['Profile', 'labels.profile'],
  ['Summary', 'labels.summary'],
  ['Skills', 'labels.skills'],
  ['Courses', 'labels.courses'],
];

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

let updatedCount = 0;

for (const tpl of templates) {
  const fp = path.join(baseDir, tpl);
  let src = fs.readFileSync(fp, 'utf8');
  let changes = 0;

  // ── Step 1: Add import ──────────────────────────────────────────
  if (!src.includes('getSectionLabels')) {
    const old = "import { ensureHttps } from '../urlHelper';";
    const replacement = old + "\nimport { getSectionLabels } from '../sectionLabels';";
    src = src.replace(old, replacement);
    changes++;
  }

  // ── Step 2: Add detectedLanguage + const labels ─────────────────
  if (!src.includes('detectedLanguage')) {
    // Match the closing "} = content;" line, preserving indentation
    src = src.replace(
      /^(\s*)} = content;/m,
      '$1  detectedLanguage,\n$1} = content;\n\n$1const labels = getSectionLabels(detectedLanguage);'
    );
    changes++;
  }

  // ── Step 3: Replace heading strings (longest first) ─────────────
  for (const [text, label] of headingReplacements) {
    const escaped = escapeRegex(text);

    // 3a — Tech template comment-style: {'/* Text */'}
    const techRe = new RegExp("\\{'\\\/\\*\\s*" + escaped + "\\s*\\*\\/'}", 'g');
    const techMatches = src.match(techRe);
    if (techMatches) {
      src = src.replace(techRe, '{`/* ${' + label + '} */`}');
      changes += techMatches.length;
    }

    // 3b — Standard JSX text nodes:  >  Text  </
    //       Handles inline (>Text</) and multiline (>\n  Text\n</)
    const jsxRe = new RegExp('(>)\\s*' + escaped + '\\s*(<\\/)', 'g');
    const jsxMatches = src.match(jsxRe);
    if (jsxMatches) {
      src = src.replace(jsxRe, '$1{' + label + '}$2');
      changes += jsxMatches.length;
    }
  }

  fs.writeFileSync(fp, src, 'utf8');
  console.log(`${tpl}: ${changes} changes`);
  updatedCount++;
}

console.log(`\nDone. Updated ${updatedCount} template files.`);
