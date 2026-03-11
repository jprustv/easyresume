import React from 'react';
import type { CoverLetterContent } from '../types';
import { getTemplate, TEMPLATES } from './index';

/**
 * Render a cover-letter template to a static HTML string using React SSR.
 * Falls back to the "modern" template when the requested template has no
 * `coverLetterComponent` registered.
 *
 * @throws Error if the template ID is not found and the modern fallback
 *         also has no cover-letter component.
 */
export function renderCoverLetterToHtml(templateId: string, content: CoverLetterContent): string {
  let template = getTemplate(templateId);
  if (!template) {
    throw new Error(`Unknown template: "${templateId}". Available: ${TEMPLATES.map((t) => t.id).join(', ')}`);
  }

  // Fall back to modern if the requested template has no cover letter component
  if (!template.coverLetterComponent) {
    const modern = getTemplate('modern');
    if (!modern?.coverLetterComponent) {
      throw new Error(`Template "${templateId}" has no cover letter component and the modern fallback is also missing.`);
    }
    template = modern;
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { renderToStaticMarkup } = require('react-dom/server') as typeof import('react-dom/server');

  const element = React.createElement(template.coverLetterComponent!, { content });
  return renderToStaticMarkup(element);
}
