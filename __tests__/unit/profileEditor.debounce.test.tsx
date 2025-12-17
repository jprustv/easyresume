/** @jest-environment jsdom */

import React from 'react';
import { render, act } from '@testing-library/react';
import ProfileEditor from '../../components/ProfileEditor';
import { ProfileData } from '../../types';
import { LanguageProvider } from '../../contexts/LanguageContext';

// Use real timers for this test to avoid fake timer interactions with React

test('generate-field is debounced and only called once after typing stops', async () => {
  const base: ProfileData = {
    fullName: 'Alice',
    email: '',
    phone: '',
    location: '',
    age: undefined,
    linkedinUrl: '',
    portfolioUrl: '',
    role: '',
    targetJobTitle: '',
    aboutBullets: [],
    skills: [],
    experience: [{ title: '', company: '', duration: '', bullets: [] }],
    education: [],
    certifications: [],
    courses: [],
    languages: [],
    avatarUrl: '',
    extraInformation: ''
  } as unknown as ProfileData;

  // Also polyfill fetch in case the client uses it in this environment
  (global as any).fetch = jest.fn().mockResolvedValueOnce({ json: async () => ({ bullets: ['B1','B2','B3'] }) } as any);

  // Controller allows us to update props on demand
  function Controller() {
    const [data, setData] = React.useState<ProfileData>(base);
    // Expose setter on window for test to call
    // @ts-ignore
    (global as any).__setProfileData = setData;
    return <ProfileEditor data={data} onChange={(d) => setData(d)} suggestionDebounceMs={10} />;
  }

  render(<LanguageProvider><Controller /></LanguageProvider>);

  await act(async () => {
    // Rapid updates to targetJobTitle
    const changes = ['A', 'As', 'Ass', 'Asso', 'Assoc', 'Associate of Quantum Marketing'];
    for (const val of changes) {
      // @ts-ignore
      (global as any).__setProfileData((prev: ProfileData) => ({ ...prev, targetJobTitle: val }));
      // Let the render settle between rapid updates
      await Promise.resolve();
    }

    // Wait past the small debounce interval to trigger allocation
    await new Promise((r) => setTimeout(r, 40));
  });

  // Ensure we only performed one network call after debounced typing
  expect((global as any).fetch).toHaveBeenCalledTimes(1);

  // Restore polyfills
  delete (global as any).fetch;
});

