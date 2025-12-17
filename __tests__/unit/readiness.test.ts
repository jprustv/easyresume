import { getTopReadinessSuggestion } from '../../lib/readiness';
import { INITIAL_PROFILE_DATA } from '../../types';

test('suggests target job title when missing', () => {
  const p = { ...INITIAL_PROFILE_DATA, targetJobTitle: '' } as any;
  const s = getTopReadinessSuggestion(p);
  expect(s.key).toBe('targetJobTitle');
});

test('suggests experience bullets when none present', () => {
  const p = { ...INITIAL_PROFILE_DATA, targetJobTitle: 'Engineer', experience: [{ title: 'X', company: 'Y', duration: 'Z', bullets: [] }] } as any;
  const s = getTopReadinessSuggestion(p);
  expect(s.key).toBe('experienceBullets');
});

test('suggests skills when few skills', () => {
  const p = { ...INITIAL_PROFILE_DATA, targetJobTitle: 'Engineer', experience: [{ title: 'X', company: 'Y', duration: 'Z', bullets: ['b1'] }], skills: ['JS'] } as any;
  const s = getTopReadinessSuggestion(p);
  expect(s.key).toBe('skills');
});
