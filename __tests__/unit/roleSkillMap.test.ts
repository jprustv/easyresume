/** @jest-environment jsdom */

import { suggestSkillsForTitle, suggestSkillsForTitleAsync } from '../../lib/roleSkillMap';

test('suggestSkillsForTitle matches English keys even when language param is pt', () => {
  const res = suggestSkillsForTitle('Software Engineer', 'pt');
  expect(res.length).toBeGreaterThan(0);
  expect(res).toContain('JavaScript');
});

test('suggestSkillsForTitleAsync calls backend generate-field when no curated match', async () => {
  // Ensure fetch exists in this environment and mock it
  (global as any).fetch = jest.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ skills: ['Estética', 'Beleza', 'Atendimento ao Cliente'] }) } as any);

  const res = await suggestSkillsForTitleAsync('Esteticista', 'pt');
  expect(res).toEqual(expect.arrayContaining(['Estética', 'Beleza']));

  (global as any).fetch.mockRestore?.();
});
