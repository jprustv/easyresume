/** @jest-environment jsdom */

import React from 'react';
import { render, screen } from '@testing-library/react';
import ProfileEditor from '../../components/ProfileEditor';
import { ProfileData } from '../../types';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { AuthProvider } from '../../contexts/AuthContext';

test('Next button is disabled on last step', () => {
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
  } as unknown as ProfileData;

  render(
    <LanguageProvider>
      <AuthProvider>
        <ProfileEditor
          data={base}
          onChange={jest.fn()}
          initialStep={5}
          selectedTemplateId="modern"
          onSelectTemplate={jest.fn()}
        />
      </AuthProvider>
    </LanguageProvider>
  );

  const nextButton = screen.getByRole('button', { name: /^next$/i });
  expect(nextButton).toBeTruthy();
  expect(nextButton.getAttribute('disabled')).not.toBeNull();
});