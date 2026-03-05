import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ResumeContent } from '../types';
import { getTemplate, TEMPLATES } from './index';

/**
 * Render a template to a static HTML string using React SSR.
 * The returned HTML is ready to be injected into the Lambda PDF pipeline's
 * `#resume-root` container (which wraps it with Tailwind CDN + Font Awesome).
 *
 * This module is intentionally separated from `templates/index.ts` so that
 * `react-dom/server` is never pulled into client bundles.  Only server-side
 * code (API routes, tests) should import from here.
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
