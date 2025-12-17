/** @jest-environment jsdom */

import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import ProfileEditor from '../../components/ProfileEditor';
import { ProfileData } from '../../types';
import { LanguageProvider } from '../../contexts/LanguageContext';

test('clicking Add in Experience prepends a new blank experience to the top', () => {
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
    experience: [
      { title: 'Old1', company: 'C1', duration: 'D1', bullets: [] },
      { title: 'Old2', company: 'C2', duration: 'D2', bullets: [] }
    ],
    education: [],
    certifications: [],
    courses: [],
    languages: [],
    avatarUrl: '',
    extraInformation: ''
  } as unknown as ProfileData;

  function Controller() {
    const [data, setData] = React.useState<ProfileData>(base);
    // expose setter for debugging if needed
    // @ts-ignore
    (global as any).__setProfileData = setData;
    return <ProfileEditor data={data} onChange={(d) => setData(d)} />;
  }

  const { container } = render(<LanguageProvider><Controller /></LanguageProvider>);

  // Locate the Experience section and its Add button
  const expHeading = container.querySelector('h3') as HTMLElement;
  expect(expHeading).toBeTruthy();
  expect(expHeading.textContent).toMatch(/Experience/);

  const expSection = expHeading.parentElement as HTMLElement;
  const addButton = expSection.querySelector('button') as HTMLElement;
  expect(addButton).toBeTruthy();

  // Click Add and verify DOM order of title inputs
  fireEvent.click(addButton);

  // Title inputs should reflect the new blank experience at index 0
  const titleInputs = container.querySelectorAll('input[placeholder="Title"]') as NodeListOf<HTMLInputElement>;
  expect(titleInputs.length).toBeGreaterThanOrEqual(3);
  expect(titleInputs[0].value).toBe(''); // new blank
  expect(titleInputs[1].value).toBe('Old1');
  expect(titleInputs[2].value).toBe('Old2');
});
