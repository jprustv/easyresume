import { getTopReadinessSuggestion } from '../../lib/readiness';
import { INITIAL_PROFILE_DATA } from '../../types';
import { FULL_PROFILE } from '../helpers/fixtures';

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

test('suggests courses when courses array is empty (BUG-001 regression)', () => {
  // This test ensures the BUG-001 fix: previously `profile.courses.length` (truthy
  // when courses exist) caused the function to skip suggesting courses.
  const p = {
    ...FULL_PROFILE,
    courses: [], // Empty courses should trigger 'courses' suggestion
  };
  const s = getTopReadinessSuggestion(p);
  expect(s.key).toBe('courses');
});

test('returns none when all fields are populated', () => {
  const s = getTopReadinessSuggestion(FULL_PROFILE);
  expect(s.key).toBe('none');
});
