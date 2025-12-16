/** @jest-environment jsdom */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ProfileEditor from '../../components/ProfileEditor';
import { ProfileData } from '../../types';
import { LanguageProvider } from '../../contexts/LanguageContext';

test('Extra information textarea appears on last step and updates profile data', () => {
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
    experience: [],
    education: [],
    certifications: [],
    courses: [],
    languages: [],
    avatarUrl: '',
    extraInformation: ''
  } as unknown as ProfileData;

  let last: ProfileData | undefined;
  function onChange(data: ProfileData) { last = data; }

  render(<LanguageProvider><ProfileEditor data={base} onChange={onChange} initialStep={4} /></LanguageProvider>);

  const textarea = screen.getByLabelText(/Extra information/i);
  expect(textarea).toBeTruthy();

  fireEvent.change(textarea, { target: { value: 'Some extra details about freelancing and open-source contributions.' } });
  expect(last).toBeTruthy();
  expect(last?.extraInformation).toContain('freelancing');
});