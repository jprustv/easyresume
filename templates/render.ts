import React from 'react';
import type { ResumeContent } from '../types';
import { getTemplate, TEMPLATES } from './index';

/**
 * Render a template to a static HTML string using React SSR.
 * The returned HTML is ready to be injected into the Lambda PDF pipeline's
 * `#resume-root` container (which wraps it with Tailwind CDN + Font Awesome).
 *
 * `react-dom/server` is loaded via dynamic require() so that Turbopack's
 * static analyzer does not flag this as a client-side import of a server
 * module.  This file is only ever called from API routes (server-side).
 *
 * @throws Error if the template ID is not found in the registry.
 */
export function renderTemplateToHtml(templateId: string, content: ResumeContent): string {
  const template = getTemplate(templateId);
  if (!template) {
    throw new Error(`Unknown template: "${templateId}". Available: ${TEMPLATES.map((t) => t.id).join(', ')}`);
  }

  // Dynamic require bypasses Turbopack's static import analysis
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { renderToStaticMarkup } = require('react-dom/server') as typeof import('react-dom/server');

  const element = React.createElement(template.component, { content });
  return renderToStaticMarkup(element);
}
